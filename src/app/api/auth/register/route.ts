import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { generateOpaqueToken, hashPassword, hashToken } from "@/modules/auth/crypto";
import { attachSessionCookie, createSession, jsonError, writeAuditLog } from "@/modules/auth/session";
import { checkRateLimit, getClientIpHash, verifyRequestOrigin } from "@/modules/security/rate-limit";
import { env } from "@/lib/env";
import { sendEmail } from "@/integrations/email/mailer";

const RegisterSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(8).max(128),
  fullName: z.string().min(2).max(100),
  organizationName: z.string().min(2).max(120).optional(),
  locale: z.enum(["en", "vi"]).default("en"),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid request origin.", reqId);

  const ipHash = getClientIpHash(req);
  const rl = checkRateLimit(`auth:register:${ipHash}`, env.rateLimitAuthMax);
  if (!rl.allowed) return jsonError(429, "RATE_LIMITED", "Too many registration attempts.", reqId);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Request body must be valid JSON.", reqId);
  }

  const parsed = RegisterSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid registration details.", reqId, parsed.error.flatten());
  }

  const email = parsed.data.email.toLowerCase().trim();
  const existing = await queryOne<{ id: string }>("SELECT id FROM users WHERE email = ?", [email]);
  if (existing) {
    return jsonError(409, "EMAIL_EXISTS", "An account with this email already exists.", reqId);
  }

  const ts = nowIso();
  const userId = newId("usr");
  const orgId = newId("org");
  const orgName = parsed.data.organizationName?.trim() || `${parsed.data.fullName.split(" ")[0]}'s Hotel`;
  const orgSlug = `${orgName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 32)}-${orgId.slice(-6)}`;
  const alias = `${parsed.data.fullName.split(" ")[0]} ${(parsed.data.fullName.split(" ")[1] ?? "").slice(0, 1)}${parsed.data.fullName.includes(" ") ? "." : ""}`.trim();

  await executeSql(
    `INSERT INTO organizations (id, slug, name, industry, default_locale, plan_tier, data_retention_days, allow_external_ai, is_demo, created_at, updated_at)
     VALUES (?, ?, ?, 'hospitality', ?, 'pilot', 90, 0, 0, ?, ?)`,
    [orgId, orgSlug, orgName, parsed.data.locale, ts, ts]
  );
  await executeSql(
    `INSERT INTO users (id, email, password_hash, full_name, display_alias, locale, is_platform_admin, mfa_enabled, is_demo, status, onboarding_completed, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 'active', 0, ?, ?)`,
    [userId, email, hashPassword(parsed.data.password), parsed.data.fullName.trim(), alias, parsed.data.locale, ts, ts]
  );
  await executeSql(
    `INSERT INTO memberships (id, org_id, user_id, role, department, status, created_at)
     VALUES (?, ?, ?, 'owner', 'Management', 'active', ?)`,
    [newId("mem"), orgId, userId, ts]
  );
  await executeSql(
    `INSERT INTO subscriptions (id, org_id, plan_tier, status, seat_limit, session_limit, monthly_price_usd, current_period_end, sandbox_mode, updated_at)
     VALUES (?, ?, 'pilot', 'trialing', 10, 100, 0, ?, 1, ?)`,
    [newId("sub"), orgId, new Date(Date.now() + 14 * 86400_000).toISOString(), ts]
  );

  // Create email verification token (sends via Resend if configured, else logs to local email_outbox)
  const rawVerify = generateOpaqueToken(24);
  const verifyPath = `/verify-email?token=${encodeURIComponent(rawVerify)}`;
  await executeSql(
    `INSERT INTO auth_tokens (id, user_id, purpose, token_hash, expires_at, created_at)
     VALUES (?, ?, 'email_verify', ?, ?, ?)`,
    [newId("tok"), userId, hashToken(rawVerify), new Date(Date.now() + 24 * 3600_000).toISOString(), ts]
  );
  const emailResult = await sendEmail({
    to: email,
    subject: "Verify your ShiftRelay AI account",
    text: "Confirm your ShiftRelay AI email address using the verification link below (expires in 24 hours).",
    actionUrl: `${env.appUrl}${verifyPath}`,
  });

  const session = await createSession({
    userId,
    orgId,
    ipHash,
    userAgent: req.headers.get("user-agent") ?? "",
  });

  await writeAuditLog({
    orgId,
    actorUserId: userId,
    actorRole: "owner",
    action: "auth.register",
    targetType: "user",
    targetId: userId,
    requestId: reqId,
  });

  const res = NextResponse.json(
    {
      ok: true,
      user: { id: userId, email, fullName: parsed.data.fullName, displayAlias: alias, locale: parsed.data.locale },
      organization: { id: orgId, slug: orgSlug, name: orgName, role: "owner" },
      emailDeliveryMode: emailResult.mode,
      emailVerificationNote:
        emailResult.mode === "resend_api"
          ? "Verification email dispatched via Resend."
          : "Verification email queued in local outbox (no external email key configured).",
    },
    { status: 201 }
  );
  attachSessionCookie(res, session.rawToken, session.expiresAt);
  return res;
}
