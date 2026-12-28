import { NextResponse } from "next/server";
import { queryAll } from "@/lib/db";
import { getCurrentSession, jsonError } from "@/modules/auth/session";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return jsonError(401, "UNAUTHORIZED", "Authentication required.");

  const sessions = await queryAll(
    "SELECT id, scenario_id, variant_key, locale, status, started_at, completed_at FROM simulation_sessions WHERE user_id = ? ORDER BY started_at DESC",
    [session.userId]
  );
  const attempts = await queryAll(
    "SELECT id, session_id, take_number, outcome_code, total_score, max_score, review_required, started_at, completed_at FROM attempts WHERE user_id = ? ORDER BY started_at DESC",
    [session.userId]
  );
  const consents = await queryAll(
    "SELECT consent_type, granted, policy_version, recorded_at FROM consent_records WHERE user_id = ?",
    [session.userId]
  );

  return new NextResponse(
    JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile: {
          email: session.email,
          fullName: session.fullName,
          displayAlias: session.displayAlias,
          locale: session.locale,
          memberships: session.memberships,
        },
        sessions,
        attempts,
        consents,
        notice: "Raw audio is never stored by default.",
      },
      null,
      2
    ),
    {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": 'attachment; filename="shiftrelay-personal-export.json"',
      },
    }
  );
}
