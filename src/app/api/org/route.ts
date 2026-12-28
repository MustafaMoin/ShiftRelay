import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryAll, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { generateOpaqueToken, hashToken } from "@/modules/auth/crypto";
import { getCurrentSession, hasRole, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";
import { env } from "@/lib/env";
import { sendEmail } from "@/integrations/email/mailer";
import { createPlanCheckout, type CheckoutGrant } from "@/integrations/billing/stripe";

export async function GET() {
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId) return jsonError(401, "UNAUTHORIZED", "Authentication required.");

  const org = await queryOne("SELECT * FROM organizations WHERE id = ?", [auth.activeOrgId]);
  const locations = await queryAll("SELECT * FROM locations WHERE org_id = ?", [auth.activeOrgId]);
  const subscription = await queryOne("SELECT * FROM subscriptions WHERE org_id = ?", [auth.activeOrgId]);

  const members = await queryAll(
    `SELECT m.id, m.user_id, m.role, m.department, m.status, u.full_name, u.display_alias, u.email, m.created_at
     FROM memberships m JOIN users u ON u.id = m.user_id
     WHERE m.org_id = ? ORDER BY m.created_at ASC`,
    [auth.activeOrgId]
  );

  const invitations = hasRole(auth, ["owner", "trainer"])
    ? await queryAll(
        "SELECT id, email, role, department, expires_at, accepted_at, revoked_at, created_at FROM invitations WHERE org_id = ? ORDER BY created_at DESC",
        [auth.activeOrgId]
      )
    : [];

  return NextResponse.json({ ok: true, organization: org, locations, subscription, members, invitations });
}

const PatchOrgSchema = z.object({
  name: z.string().min(2).max(120).optional(),
  defaultLocale: z.enum(["en", "vi"]).optional(),
  dataRetentionDays: z.number().int().min(7).max(3650).optional(),
  allowExternalAi: z.boolean().optional(),
  planTier: z.enum(["starter", "professional", "enterprise", "pilot"]).optional(),
  startCheckout: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner"])) {
    return jsonError(403, "FORBIDDEN", "Organization owner permission required.", reqId);
  }

  const parsed = PatchOrgSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid organization settings.", reqId);

  const ts = nowIso();
  await executeSql(
    `UPDATE organizations SET
      name = COALESCE(?, name),
      default_locale = COALESCE(?, default_locale),
      data_retention_days = COALESCE(?, data_retention_days),
      allow_external_ai = COALESCE(?, allow_external_ai),
      plan_tier = COALESCE(?, plan_tier),
      updated_at = ?
     WHERE id = ?`,
    [
      parsed.data.name ?? null,
      parsed.data.defaultLocale ?? null,
      parsed.data.dataRetentionDays ?? null,
      parsed.data.allowExternalAi !== undefined ? (parsed.data.allowExternalAi ? 1 : 0) : null,
      parsed.data.planTier ?? null,
      ts,
      auth.activeOrgId,
    ]
  );

  let checkout: CheckoutGrant | null = null;
  if (parsed.data.planTier) {
    const limits =
      parsed.data.planTier === "professional"
        ? { seats: 40, sessions: 400, price: 299 }
        : parsed.data.planTier === "enterprise"
          ? { seats: 500, sessions: 5000, price: 0 }
          : { seats: 10, sessions: 100, price: 99 };
    if (parsed.data.startCheckout && parsed.data.planTier !== "pilot") {
      checkout = await createPlanCheckout({
        orgId: auth.activeOrgId,
        planTier: parsed.data.planTier,
        customerEmail: auth.email,
        returnBaseUrl: env.appUrl,
      });
    }
    if (!checkout?.checkoutUrl) {
      await executeSql(
        "UPDATE subscriptions SET plan_tier = ?, seat_limit = ?, session_limit = ?, monthly_price_usd = ?, status = 'sandbox', sandbox_mode = 1, updated_at = ? WHERE org_id = ?",
        [parsed.data.planTier, limits.seats, limits.sessions, limits.price, ts, auth.activeOrgId]
      );
    }
  }

  await writeAuditLog({ orgId: auth.activeOrgId, actorUserId: auth.userId, actorRole: "owner", action: "org.update", targetType: "organization", targetId: auth.activeOrgId, requestId: reqId });
  return NextResponse.json({ ok: true, ...(checkout ? { checkout } : {}) });
}

const InviteSchema = z.object({
  email: z.string().email(),
  role: z.enum(["trainer", "trainee"]),
  department: z.string().min(2).max(60).default("Front Desk"),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner"])) {
    return jsonError(403, "FORBIDDEN", "Only organization owners can send invitations.", reqId);
  }

  const parsed = InviteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid invite fields.", reqId);

  const rawToken = generateOpaqueToken(24);
  const id = newId("inv");
  const ts = nowIso();
  const expiresAt = new Date(Date.now() + 7 * 86400_000).toISOString();

  await executeSql(
    `INSERT INTO invitations (id, org_id, email, role, department, token_hash, invited_by, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, auth.activeOrgId, parsed.data.email.toLowerCase(), parsed.data.role, parsed.data.department, hashToken(rawToken), auth.userId, expiresAt, ts]
  );
  const emailResult = await sendEmail({
    to: parsed.data.email.toLowerCase(),
    subject: `Join ${auth.activeOrgName ?? "ShiftRelay"}`,
    text: `You have been invited as ${parsed.data.role} (${parsed.data.department}).`,
    actionUrl: `${env.appUrl}/login?invite=${encodeURIComponent(rawToken)}`,
  });

  await writeAuditLog({ orgId: auth.activeOrgId, actorUserId: auth.userId, actorRole: "owner", action: "org.invite", targetType: "invitation", targetId: id, requestId: reqId });
  return NextResponse.json(
    {
      ok: true,
      invitationId: id,
      expiresAt,
      emailDeliveryMode: emailResult.mode,
      devInviteToken: rawToken, // Shown locally for testing without SMTP
      note:
        emailResult.mode === "resend_api"
          ? "Invitation email dispatched via Resend."
          : "Sandbox mode: no external email sent; copy invite token or check email_outbox.",
    },
    { status: 201 }
  );
}
