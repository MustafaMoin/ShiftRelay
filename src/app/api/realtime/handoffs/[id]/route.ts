import { cookies } from "next/headers";
import { NextRequest } from "next/server";
import { queryOne } from "@/lib/db";
import { getCurrentSession, hasRole } from "@/modules/auth/session";
import { subscribeToHandoff } from "@/modules/handoff/realtime";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const row = await queryOne<{ org_id: string; session_id: string; requested_by_user_id: string; revision: number }>(
    "SELECT org_id, session_id, requested_by_user_id, revision FROM supervisor_handoffs WHERE id = ?",
    [id]
  );
  if (!row) return new Response("Not found", { status: 404 });

  const auth = await getCurrentSession();
  const jar = await cookies();
  const allowed =
    (auth && auth.activeOrgId === row.org_id && (row.requested_by_user_id === auth.userId || hasRole(auth, ["owner", "trainer"]))) ||
    jar.get(`sr_demo_${row.session_id}`)?.value === "1";

  if (!allowed) return new Response("Forbidden", { status: 403 });

  const encoder = new TextEncoder();
  let unsubscribe = () => {};
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(
        encoder.encode(`data: ${JSON.stringify({ type: "connected", handoffId: id, revision: row.revision })}\n\n`)
      );

      unsubscribe = subscribeToHandoff(id, (event) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
        } catch {
          unsubscribe();
        }
      });

      heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(`: keepalive\n\n`));
        } catch {
          if (heartbeat) clearInterval(heartbeat);
          unsubscribe();
        }
      }, 15_000);

      req.signal.addEventListener("abort", () => {
        if (heartbeat) clearInterval(heartbeat);
        unsubscribe();
        try {
          controller.close();
        } catch {
          // already closed
        }
      });
    },
    cancel() {
      if (heartbeat) clearInterval(heartbeat);
      unsubscribe();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
