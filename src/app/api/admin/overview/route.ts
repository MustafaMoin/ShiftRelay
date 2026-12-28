import { NextResponse } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { getPublicCapabilities } from "@/lib/env";
import { getCurrentSession, jsonError } from "@/modules/auth/session";

export async function GET() {
  const auth = await getCurrentSession();
  if (!auth || !auth.isPlatformAdmin) {
    return jsonError(403, "FORBIDDEN", "Platform administrator privileges required.");
  }

  const orgs = await queryAll(
    `SELECT o.id, o.slug, o.name, o.plan_tier, o.is_demo, o.created_at,
            (SELECT COUNT(*) FROM memberships m WHERE m.org_id = o.id AND m.status = 'active') AS member_count,
            (SELECT COUNT(*) FROM simulation_sessions ss WHERE ss.org_id = o.id) AS session_count
     FROM organizations o ORDER BY o.created_at ASC`
  );
  const pilots = await queryAll("SELECT * FROM pilot_requests ORDER BY created_at DESC LIMIT 20");
  const usage = await queryOne(
    "SELECT COUNT(*) AS turns, COALESCE(SUM(estimated_cost_usd), 0) AS cost_usd FROM usage_records"
  );
  const recentAudit = await queryAll(
    "SELECT id, action, target_type, actor_role, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 25"
  );

  return NextResponse.json({
    ok: true,
    capabilities: getPublicCapabilities(),
    organizations: orgs,
    pilotRequests: pilots,
    usage,
    recentAudit,
  });
}
