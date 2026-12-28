import { NextRequest, NextResponse } from "next/server";
import { queryAll, queryOne } from "@/lib/db";
import { toCsv } from "@/lib/utils";
import { getCurrentSession, hasRole, jsonError } from "@/modules/auth/session";

export async function GET(req: NextRequest) {
  const auth = await getCurrentSession();
  if (!auth || !auth.activeOrgId || !hasRole(auth, ["owner", "trainer"])) {
    return jsonError(403, "FORBIDDEN", "Manager permission required to access analytics.");
  }

  const orgId = auth.activeOrgId;
  const scenarioFilter = req.nextUrl.searchParams.get("scenario");
  const excludeSynthetic = req.nextUrl.searchParams.get("excludeSynthetic") === "1";

  const whereParts = ["a.org_id = ?", "a.status = 'completed'"];
  const args: (string | number)[] = [orgId];
  if (scenarioFilter) {
    whereParts.push("sc.slug = ?");
    args.push(scenarioFilter);
  }
  if (excludeSynthetic) {
    whereParts.push("ss.is_demo_session = 0");
  }
  const where = whereParts.join(" AND ");

  const attempts = await queryAll<{
    id: string;
    session_id: string;
    user_id: string;
    trainee_alias: string;
    scenario_slug: string;
    title_en: string;
    take_number: number;
    parent_attempt_id: string | null;
    total_score: number;
    max_score: number;
    review_required: number;
    duration_ms: number;
    outcome_code: string | null;
    completed_at: string;
    is_demo_session: number;
    policy_version_id: string | null;
    version_number: number | null;
  }>(
    `SELECT a.id, a.session_id, a.user_id, u.display_alias AS trainee_alias,
            sc.slug AS scenario_slug, sv.title_en, a.take_number, a.parent_attempt_id,
            a.total_score, a.max_score, a.review_required, a.duration_ms,
            a.outcome_code, a.completed_at, ss.is_demo_session, a.policy_version_id,
            pv.version_number
     FROM attempts a
     JOIN simulation_sessions ss ON ss.id = a.session_id
     JOIN scenarios sc ON sc.id = ss.scenario_id
     JOIN scenario_versions sv ON sv.id = a.scenario_version_id
     JOIN users u ON u.id = a.user_id
     LEFT JOIN policy_versions pv ON pv.id = a.policy_version_id
     WHERE ${where}
     ORDER BY a.completed_at DESC`,
    args
  );

  if (req.nextUrl.searchParams.get("format") === "csv") {
    const headers = [
      "Attempt ID",
      "Trainee",
      "Scenario",
      "Take #",
      "Score",
      "Max Score",
      "Review Flag",
      "Outcome",
      "Policy Ver",
      "Synthetic",
      "Duration (s)",
      "Completed At",
    ];
    const csv = toCsv(
      headers,
      attempts.map((a) => [
        a.id,
        a.trainee_alias,
        a.title_en,
        a.take_number,
        a.total_score,
        a.max_score,
        a.review_required ? "YES" : "NO",
        a.outcome_code ?? "",
        a.version_number ? `v${a.version_number}` : "unlinked",
        a.is_demo_session ? "synthetic" : "real",
        Math.round(a.duration_ms / 1000),
        a.completed_at,
      ])
    );
    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="shiftrelay-analytics.csv"',
      },
    });
  }

  const assignmentCounts = await queryOne<{ total: number; completed: number }>(
    `SELECT COUNT(*) AS total, SUM(CASE WHEN status='completed' THEN 1 ELSE 0 END) AS completed FROM assignments WHERE org_id = ?`,
    [orgId]
  );

  const usageCost = await queryOne<{ total_cost: number; total_turns: number }>(
    `SELECT COALESCE(SUM(estimated_cost_usd), 0) AS total_cost, COUNT(*) AS total_turns FROM usage_records WHERE org_id = ?`,
    [orgId]
  );

  const skillBreakdownRows = await queryAll<{
    category_key: string;
    label_en: string;
    label_vi: string;
    avg_earned: number;
    avg_max: number;
    samples: number;
    flagged_count: number;
  }>(
    `SELECT ec.category_key,
            ec.label_en,
            ec.label_vi,
            AVG(ec.earned_points) AS avg_earned,
            AVG(ec.max_points) AS avg_max,
            COUNT(*) AS samples,
            SUM(CASE WHEN ec.status = 'flagged' THEN 1 ELSE 0 END) AS flagged_count
     FROM evaluation_categories ec
     JOIN evaluations ev ON ev.id = ec.evaluation_id
     JOIN attempts a ON a.id = ev.attempt_id
     JOIN simulation_sessions ss ON ss.id = a.session_id
     JOIN scenarios sc ON sc.id = ss.scenario_id
     WHERE ${where}
     GROUP BY ec.category_key, ec.label_en, ec.label_vi
     ORDER BY MIN(ec.order_index) ASC`,
    args
  );

  const skillBreakdown = skillBreakdownRows.map((s) => ({
    categoryKey: s.category_key,
    labelEn: s.label_en,
    labelVi: s.label_vi,
    avgEarned: Number(Number(s.avg_earned).toFixed(1)),
    avgMax: Number(Number(s.avg_max).toFixed(1)),
    pct: s.avg_max > 0 ? Math.round((Number(s.avg_earned) / Number(s.avg_max)) * 100) : 0,
    samples: Number(s.samples),
    flaggedCount: Number(s.flagged_count ?? 0),
  }));

  const firstTakes = attempts.filter((a) => a.take_number === 1);
  const retries = attempts.filter((a) => a.take_number > 1);
  const uniqueTrainees = new Set(attempts.map((a) => a.user_id)).size;

  const avgScore = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + a.total_score, 0) / attempts.length)
    : null;
  const firstAvg = firstTakes.length
    ? Math.round(firstTakes.reduce((s, a) => s + a.total_score, 0) / firstTakes.length)
    : null;
  const retryAvg = retries.length
    ? Math.round(retries.reduce((s, a) => s + a.total_score, 0) / retries.length)
    : null;
  const violationRate = firstTakes.length
    ? Math.round((firstTakes.filter((a) => a.review_required === 1).length / firstTakes.length) * 100)
    : null;
  const avgDurationSec = attempts.length
    ? Math.round(attempts.reduce((s, a) => s + a.duration_ms, 0) / attempts.length / 1000)
    : null;

  return NextResponse.json({
    ok: true,
    orgId,
    definitions: {
      completionRate: "Completed assignments ÷ total assigned (abandoned sessions excluded).",
      firstAttemptViolations: "Take 1 runs with review_required=1 ÷ total Take 1 runs.",
      practiceVsTransfer: "Retry delta reflects repeated practice on the same case, NOT unseen job transfer.",
      syntheticLabel: "Seeded sample rows are flagged synthetic and can be filtered out.",
    },
    metrics: {
      completedAttempts: attempts.length,
      uniqueTrainees,
      assignmentsTotal: assignmentCounts?.total ?? 0,
      assignmentsCompleted: assignmentCounts?.completed ?? 0,
      completionRatePct:
        assignmentCounts && assignmentCounts.total > 0
          ? Math.round(((assignmentCounts.completed ?? 0) / assignmentCounts.total) * 100)
          : null,
      averageScore: avgScore,
      firstAttemptAvg: firstAvg,
      retryAvg,
      retryImprovementDelta: firstAvg !== null && retryAvg !== null ? retryAvg - firstAvg : null,
      firstAttemptViolationPct: violationRate,
      avgDurationSec,
      usageTurns: usageCost?.total_turns ?? 0,
      estimatedAiCostUsd: Number((usageCost?.total_cost ?? 0).toFixed(4)),
    },
    skillBreakdown,
    rows: attempts.slice(0, 50),
  });
}
