import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { generateOpaqueToken, hashPassword, hashToken } from "@/modules/auth/crypto";
import { jsonError, revokeAllUserSessions } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";
import { env } from "@/lib/env";
import { sendEmail } from "@/integrations/email/mailer";

const RequestSchema = z.object({ mode: z.literal("request"), email: z.string().email() });
const ConfirmSchema = z.object({
  mode: z.literal("confirm"),
  token: z.string().min(16),
  newPassword: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);

  const raw = await req.json().catch(() => null);
  const reqParsed = RequestSchema.safeParse(raw);
  if (reqParsed.success) {
    const email = reqParsed.data.email.toLowerCase().trim();
    const user = await queryOne<{ id: string }>("SELECT id FROM users WHERE email = ? AND status = 'active'", [email]);
    if (user) {
      const token = generateOpaqueToken(24);
      const ts = nowIso();
      await executeSql(
        `INSERT INTO auth_tokens (id, user_id, purpose, token_hash, expires_at, created_at)
         VALUES (?, ?, 'password_reset', ?, ?, ?)`,
        [newId("tok"), user.id, hashToken(token), new Date(Date.now() + 3600_000).toISOString(), ts]
      );
      await sendEmail({
        to: email,
        subject: "Reset your ShiftRelay AI password",
        text: "Use this one-time link to set a new password (expires in 60 minutes).",
        actionUrl: `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`,
      });
    }
    // Always return identical success response to prevent account enumeration
    return NextResponse.json({
      ok: true,
      message: "If an account exists for that email, a reset link has been queued (check local dev email_outbox).",
    });
  }

  const confParsed = ConfirmSchema.safeParse(raw);
  if (confParsed.success) {
    const tokHash = hashToken(confParsed.data.token);
    const tok = await queryOne<{ id: string; user_id: string; expires_at: string; used_at: string | null }>(
      `SELECT id, user_id, expires_at, used_at FROM auth_tokens WHERE token_hash = ? AND purpose = 'password_reset'`,
      [tokHash]
    );
    if (!tok || tok.used_at || new Date(tok.expires_at).getTime() <= Date.now()) {
      return jsonError(400, "INVALID_TOKEN", "Password reset link is invalid or expired.", reqId);
    }
    const ts = nowIso();
    await executeSql("UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?", [
      hashPassword(confParsed.data.newPassword),
      ts,
      tok.user_id,
    ]);
    await executeSql("UPDATE auth_tokens SET used_at = ? WHERE id = ?", [ts, tok.id]);
    await revokeAllUserSessions(tok.user_id);
    return NextResponse.json({ ok: true, message: "Password updated. All previous sessions have been revoked." });
  }

  return jsonError(400, "VALIDATION_ERROR", "Invalid password reset request.", reqId);
}
