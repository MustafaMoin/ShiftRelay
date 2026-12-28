import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryOne } from "@/lib/db";
import { requestIdFrom } from "@/lib/utils";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { forkAttemptAtDecision } from "@/modules/replay/service";
import { loadSessionSnapshot } from "@/modules/simulation/service";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const ForkSchema = z.object({
  parentAttemptId: z.string().min(1),
  decisionIndex: z.number().int().min(0).max(50),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const { id } = await context.params;

  const auth = await getCurrentSession();
  const jar = await cookies();
  let orgId: string | null = null;
  let userId: string | null = null;

  const row = await queryOne<{ org_id: string; user_id: string; is_demo_session: number }>(
    "SELECT org_id, user_id, is_demo_session FROM simulation_sessions WHERE id = ?",
    [id]
  );
  if (!row) return jsonError(404, "NOT_FOUND", "Session not found.", reqId);

  if (auth?.activeOrgId === row.org_id || (row.is_demo_session === 1 && jar.get(`sr_demo_${id}`)?.value === "1")) {
    orgId = row.org_id;
    userId = auth?.userId ?? row.user_id;
  }
  if (!orgId || !userId) return jsonError(403, "FORBIDDEN", "Access denied.", reqId);

  const parsed = ForkSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid fork request.", reqId);

  try {
    const newAttempt = await forkAttemptAtDecision({
      parentAttemptId: parsed.data.parentAttemptId,
      orgId,
      userId,
      decisionIndex: parsed.data.decisionIndex,
    });
    const session = await loadSessionSnapshot(id, orgId);
    return NextResponse.json({ ok: true, attempt: newAttempt, session }, { status: 201 });
  } catch (err) {
    return jsonError(400, "FORK_ERROR", err instanceof Error ? err.message : "Failed to fork attempt.", reqId);
  }
}
