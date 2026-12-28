import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql, queryOne } from "@/lib/db";
import { nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError } from "@/modules/auth/session";
import { loadSessionSnapshot } from "@/modules/simulation/service";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

async function authorizeSessionAccess(sessionId: string): Promise<{ orgId: string; userId: string } | null> {
  const auth = await getCurrentSession();
  if (auth && auth.activeOrgId) {
    const row = await queryOne<{ org_id: string; user_id: string }>(
      "SELECT org_id, user_id FROM simulation_sessions WHERE id = ? AND org_id = ?",
      [sessionId, auth.activeOrgId]
    );
    if (!row) return null;
    if (row.user_id === auth.userId || hasRole(auth, ["owner", "trainer"])) {
      return { orgId: row.org_id, userId: auth.userId };
    }
    return null;
  }

  // Check scoped demo session cookie for anonymous guest demo
  const jar = await cookies();
  if (jar.get(`sr_demo_${sessionId}`)?.value === "1") {
    const row = await queryOne<{ org_id: string; user_id: string; is_demo_session: number }>(
      "SELECT org_id, user_id, is_demo_session FROM simulation_sessions WHERE id = ?",
      [sessionId]
    );
    if (row && row.is_demo_session === 1) {
      return { orgId: row.org_id, userId: row.user_id };
    }
  }
  return null;
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const access = await authorizeSessionAccess(id);
  if (!access) return jsonError(403, "FORBIDDEN", "Session not found or access denied.");

  const snapshot = await loadSessionSnapshot(id, access.orgId);
  if (!snapshot) return jsonError(404, "NOT_FOUND", "Session not found.");
  return NextResponse.json({ ok: true, session: snapshot });
}

const PatchSessionSchema = z.object({
  locale: z.enum(["en", "vi"]).optional(),
  status: z.enum(["active", "paused", "abandoned"]).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const { id } = await context.params;
  const access = await authorizeSessionAccess(id);
  if (!access) return jsonError(403, "FORBIDDEN", "Session not found or access denied.", reqId);

  const parsed = PatchSessionSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid update.", reqId);

  await executeSql(
    `UPDATE simulation_sessions SET
      locale = COALESCE(?, locale),
      status = COALESCE(?, status),
      last_activity_at = ?
     WHERE id = ? AND org_id = ?`,
    [parsed.data.locale ?? null, parsed.data.status ?? null, nowIso(), id, access.orgId]
  );

  const snapshot = await loadSessionSnapshot(id, access.orgId);
  return NextResponse.json({ ok: true, session: snapshot });
}
