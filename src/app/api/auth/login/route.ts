import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryOne } from "@/lib/db";
import { requestIdFrom } from "@/lib/utils";
import { decryptSecret, verifyPassword, verifyTotpCode } from "@/modules/auth/crypto";
import { attachSessionCookie, createSession, jsonError, writeAuditLog } from "@/modules/auth/session";
import { checkRateLimit, getClientIpHash, verifyRequestOrigin } from "@/modules/security/rate-limit";
import { env } from "@/lib/env";

const LoginSchema = z.object({
  email: z.string().email().max(254),
  password: z.string().min(1).max(128),
  totpCode: z.string().max(10).optional(),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid request origin.", reqId);

  const ipHash = getClientIpHash(req);
  const rl = checkRateLimit(`auth:login:${ipHash}`, env.rateLimitAuthMax);
  if (!rl.allowed) return jsonError(429, "RATE_LIMITED", "Too many login attempts. Please wait a minute.", reqId);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "INVALID_JSON", "Invalid JSON body.", reqId);
  }

  const parsed = LoginSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Please provide a valid email and password.", reqId);
  }

  const email = parsed.data.email.toLowerCase().trim();
  const user = await queryOne<{
    id: string;
    email: string;
    password_hash: string;
    full_name: string;
    display_alias: string;
    locale: string;
    is_demo: number;
    status: string;
    mfa_enabled: number;
    mfa_secret_enc: string | null;
    is_platform_admin: number;
  }>("SELECT * FROM users WHERE email = ?", [email]);

  if (!user || user.status !== "active" || !verifyPassword(parsed.data.password, user.password_hash)) {
    return jsonError(401, "INVALID_CREDENTIALS", "Incorrect email or password.", reqId);
  }

  // Strictly block shared demo accounts when ENABLE_DEMO_CREDENTIALS is false in production
  if (user.is_demo && !env.enableDemoCredentials) {
    return jsonError(403, "DEMO_DISABLED", "Demo accounts are disabled in this environment.", reqId);
  }

  if (user.mfa_enabled && user.mfa_secret_enc) {
    if (!parsed.data.totpCode) {
      return jsonError(401, "MFA_REQUIRED", "Enter the 6-digit authenticator code to complete sign-in.", reqId);
    }
    const secret = decryptSecret(user.mfa_secret_enc);
    if (!verifyTotpCode(secret, parsed.data.totpCode)) {
      return jsonError(401, "MFA_INVALID", "Invalid authenticator code.", reqId);
    }
  }

  const membership = await queryOne<{ org_id: string; role: string }>(
    "SELECT org_id, role FROM memberships WHERE user_id = ? AND status = 'active' ORDER BY created_at ASC LIMIT 1",
    [user.id]
  );

  const session = await createSession({
    userId: user.id,
    orgId: membership?.org_id ?? null,
    ipHash,
    userAgent: req.headers.get("user-agent") ?? "",
  });

  await writeAuditLog({
    orgId: membership?.org_id ?? null,
    actorUserId: user.id,
    actorRole: membership?.role ?? "user",
    action: "auth.login",
    targetType: "session",
    targetId: session.sessionId,
    requestId: reqId,
  });

  const res = NextResponse.json({
    ok: true,
    user: {
      id: user.id,
      email: user.email,
      fullName: user.full_name,
      displayAlias: user.display_alias,
      locale: user.locale,
      role: membership?.role ?? null,
      orgId: membership?.org_id ?? null,
      isPlatformAdmin: Boolean(user.is_platform_admin),
    },
  });
  attachSessionCookie(res, session.rawToken, session.expiresAt);
  return res;
}
