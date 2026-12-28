import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql } from "@/lib/db";
import { requestIdFrom } from "@/lib/utils";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const SwitchSchema = z.object({ orgId: z.string().min(1) });

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const session = await getCurrentSession();
  if (!session) return jsonError(401, "UNAUTHORIZED", "Authentication required.", reqId);

  const parsed = SwitchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Missing orgId.", reqId);

  const member = session.memberships.find((m) => m.orgId === parsed.data.orgId);
  if (!member) return jsonError(403, "FORBIDDEN", "You are not a member of that organization.", reqId);

  await executeSql("UPDATE auth_sessions SET org_id = ? WHERE id = ?", [
    member.orgId,
    session.sessionId,
  ]);
  return NextResponse.json({ ok: true, activeOrgId: member.orgId, role: member.role });
}
