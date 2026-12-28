import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryAll, queryOne } from "@/lib/db";
import { requestIdFrom } from "@/lib/utils";
import { getPublicCapabilities } from "@/lib/env";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { createSimulationSession } from "@/modules/simulation/service";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const CreateSessionSchema = z.object({
  scenarioSlug: z.string().min(1).max(80).default("missing-booking"),
  variantKey: z.string().min(1).max(60).default("standard"),
  locale: z.enum(["en", "vi"]).default("en"),
  assignmentId: z.string().optional().nullable(),
  isDemo: z.boolean().optional(),
});

export async function GET() {
  const session = await getCurrentSession();
  if (!session || !session.activeOrgId) {
    return jsonError(401, "UNAUTHORIZED", "Sign in to view saved sessions.");
  }

  const rows = await queryAll<Record<string, unknown>>(
    `SELECT ss.id, ss.scenario_id, ss.variant_key, ss.locale, ss.service_mode, ss.status,
            ss.started_at, ss.completed_at, ss.is_demo_session,
            sc.slug AS scenario_slug, sc.guest_name, sc.scene_image,
            sv.title_en, sv.title_vi,
            (SELECT COUNT(*) FROM attempts a WHERE a.session_id = ss.id) AS take_count,
            (SELECT MAX(a.total_score) FROM attempts a WHERE a.session_id = ss.id) AS best_score,
            (SELECT a.review_required FROM attempts a WHERE a.session_id = ss.id ORDER BY a.take_number DESC LIMIT 1) AS latest_review_flag
     FROM simulation_sessions ss
     JOIN scenarios sc ON sc.id = ss.scenario_id
     JOIN scenario_versions sv ON sv.id = ss.scenario_version_id
     WHERE ss.org_id = ? AND ss.user_id = ?
     ORDER BY ss.last_activity_at DESC
     LIMIT 50`,
    [session.activeOrgId, session.userId]
  );

  return NextResponse.json({ ok: true, sessions: rows });
}

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);

  const parsed = CreateSessionSchema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Invalid session parameters.", reqId, parsed.error.flatten());
  }

  const auth = await getCurrentSession();
  const caps = getPublicCapabilities();

  // Guest / isolated demo mode: uses Palm House sample org & demo trainee owner isolation flag
  // while never exposing private org data.
  const orgId = auth?.activeOrgId ?? "org_palm_house";
  const userId = auth?.userId ?? "usr_palm_trainee";
  let isDemoSession = !auth || Boolean(parsed.data.isDemo);

  if (parsed.data.assignmentId) {
    if (!auth || !auth.activeOrgId) {
      return jsonError(401, "UNAUTHORIZED", "Sign in to launch an assigned scenario.", reqId);
    }
    const asg = await queryOne<{ assigned_to_user_id: string; org_id: string }>(
      "SELECT assigned_to_user_id, org_id FROM assignments WHERE id = ? AND org_id = ?",
      [parsed.data.assignmentId, auth.activeOrgId]
    );
    if (!asg) return jsonError(404, "NOT_FOUND", "Assignment not found in your organization.", reqId);
    isDemoSession = false;
  }

  try {
    const snapshot = await createSimulationSession({
      orgId,
      userId,
      scenarioSlug: parsed.data.scenarioSlug,
      variantKey: parsed.data.variantKey,
      locale: parsed.data.locale,
      assignmentId: parsed.data.assignmentId ?? null,
      isDemoSession,
      serviceMode: caps.aiMode,
    });

    const res = NextResponse.json({ ok: true, session: snapshot }, { status: 201 });
    if (!auth) {
      // Allow anonymous demo owner to access this specific demo session via short-lived scoped cookie
      res.cookies.set(`sr_demo_${snapshot.sessionId}`, "1", {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 3600 * 6,
      });
    }
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not start simulation.";
    return jsonError(400, "SIMULATION_ERROR", msg, reqId);
  }
}
