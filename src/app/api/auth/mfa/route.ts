import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { nowIso, requestIdFrom } from "@/lib/utils";
import { decryptSecret, encryptSecret, generateTotpSecret, verifyTotpCode } from "@/modules/auth/crypto";
import { getCurrentSession, jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const MfaSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("setup") }),
  z.object({ action: z.literal("enable"), code: z.string().length(6) }),
  z.object({ action: z.literal("disable"), code: z.string().length(6) }),
]);

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const session = await getCurrentSession();
  if (!session) return jsonError(401, "UNAUTHORIZED", "Authentication required.", reqId);

  const parsed = MfaSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid MFA request.", reqId);

  if (parsed.data.action === "setup") {
    const secret = generateTotpSecret();
    await executeSql("UPDATE users SET mfa_secret_enc = ? WHERE id = ?", [
      encryptSecret(secret),
      session.userId,
    ]);
    const otpauthUrl = `otpauth://totp/ShiftRelayAI:${encodeURIComponent(session.email)}?secret=${secret}&issuer=ShiftRelayAI`;
    return NextResponse.json({ ok: true, secret, otpauthUrl });
  }

  const user = await queryOne<{ mfa_secret_enc: string | null }>(
    "SELECT mfa_secret_enc FROM users WHERE id = ?",
    [session.userId]
  );
  if (!user?.mfa_secret_enc) {
    return jsonError(400, "MFA_NOT_INITIALIZED", "Run MFA setup first.", reqId);
  }
  const secret = decryptSecret(user.mfa_secret_enc);
  if (!verifyTotpCode(secret, parsed.data.code)) {
    return jsonError(400, "MFA_INVALID", "Authenticator code does not match.", reqId);
  }

  if (parsed.data.action === "enable") {
    await executeSql("UPDATE users SET mfa_enabled = 1, updated_at = ? WHERE id = ?", [
      nowIso(),
      session.userId,
    ]);
    await writeAuditLog({ orgId: session.activeOrgId, actorUserId: session.userId, action: "auth.mfa_enable", targetType: "user", targetId: session.userId, requestId: reqId });
    return NextResponse.json({ ok: true, mfaEnabled: true });
  }

  await executeSql("UPDATE users SET mfa_enabled = 0, mfa_secret_enc = NULL, updated_at = ? WHERE id = ?", [
    nowIso(),
    session.userId,
  ]);
  await writeAuditLog({ orgId: session.activeOrgId, actorUserId: session.userId, action: "auth.mfa_disable", targetType: "user", targetId: session.userId, requestId: reqId });
  return NextResponse.json({ ok: true, mfaEnabled: false });
}
