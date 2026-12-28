import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { nowIso, requestIdFrom } from "@/lib/utils";
import { hashToken } from "@/modules/auth/crypto";
import { jsonError, writeAuditLog } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const VerifySchema = z.object({ token: z.string().min(12).max(256) });

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);

  const parsed = VerifySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Verification token is required.", reqId);

  const tokHash = hashToken(parsed.data.token.trim());
  const tok = await queryOne<{
    id: string;
    user_id: string;
    expires_at: string;
    used_at: string | null;
  }>(
    "SELECT id, user_id, expires_at, used_at FROM auth_tokens WHERE token_hash = ? AND purpose = 'email_verify'",
    [tokHash]
  );

  if (!tok || tok.used_at || new Date(tok.expires_at).getTime() <= Date.now()) {
    return jsonError(400, "INVALID_TOKEN", "Verification link is invalid, already used, or expired.", reqId);
  }

  const ts = nowIso();
  await executeSql("UPDATE users SET email_verified_at = ?, updated_at = ? WHERE id = ?", [
    ts,
    ts,
    tok.user_id,
  ]);
  await executeSql("UPDATE auth_tokens SET used_at = ? WHERE id = ?", [ts, tok.id]);

  await writeAuditLog({
    actorUserId: tok.user_id,
    action: "auth.email_verified",
    targetType: "user",
    targetId: tok.user_id,
    requestId: reqId,
  });

  return NextResponse.json({
    ok: true,
    verifiedAt: ts,
    message: "Email verified successfully. You may now sign in or continue to your workspace.",
  });
}
