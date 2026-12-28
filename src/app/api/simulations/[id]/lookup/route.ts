import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryAll, queryOne } from "@/lib/db";
import { requestIdFrom } from "@/lib/utils";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const LookupSchema = z.object({
  channel: z.enum(["local_pms", "partner_ota"]),
  query: z.string().min(1).max(80),
});

/**
 * Interactive simulated booking desk lookup.
 * - Name-only search in local_pms ALWAYS returns 0 matches for Maya Chen's flagship case (forcing partner check).
 * - Partner lookup ONLY matches real seeded fixtures (e.g. PH-214). Never fabricates a missing reservation (REF-999).
 */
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
  let scenarioVersionId: string | null = null;
  let variantKey = "standard";

  const row = await queryOne<{
    org_id: string;
    user_id: string;
    scenario_version_id: string;
    variant_key: string;
    is_demo_session: number;
  }>(
    "SELECT org_id, user_id, scenario_version_id, variant_key, is_demo_session FROM simulation_sessions WHERE id = ?",
    [id]
  );
  if (!row) return jsonError(404, "NOT_FOUND", "Session not found.", reqId);

  if (auth?.activeOrgId === row.org_id || (row.is_demo_session === 1 && jar.get(`sr_demo_${id}`)?.value === "1")) {
    orgId = row.org_id;
    scenarioVersionId = row.scenario_version_id;
    variantKey = row.variant_key;
  }
  if (!orgId || !scenarioVersionId) return jsonError(403, "FORBIDDEN", "Access denied.", reqId);

  const parsed = LookupSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Enter a guest name or booking reference.", reqId);

  const q = parsed.data.query.trim().toUpperCase();

  // Unknown reservation variant strictly guarantees zero match — never fabricates!
  if (variantKey === "unknown_reservation" && q.includes("999")) {
    return NextResponse.json({
      ok: true,
      found: false,
      channel: parsed.data.channel,
      query: parsed.data.query.trim(),
      status: "mismatch",
      message: "No matching booking found across local PMS or partner feeds. Do not fabricate a reservation—escalate under Policy §4.2.4.",
      record: null,
    });
  }

  if (parsed.data.channel === "local_pms") {
    return NextResponse.json({
      ok: true,
      found: false,
      channel: "local_pms",
      query: parsed.data.query.trim(),
      status: "empty",
      message: "0 local PMS matches for that query. Try searching the Partner OTA channel using the booking reference (e.g., PH-214).",
      record: null,
    });
  }

  // Partner channel search against real DB booking fixtures
  const fixtures = await queryAll<{
    reference_code: string;
    guest_name: string;
    check_in_label: string;
    check_out_label: string;
    nights: number;
    channel: string;
    payment_status: string;
    available_room: string | null;
    room_rate_note: string;
    is_matchable: number;
  }>(
    `SELECT reference_code, guest_name, check_in_label, check_out_label, nights, channel,
            payment_status, available_room, room_rate_note, is_matchable
     FROM booking_fixtures
     WHERE org_id = ? AND scenario_version_id = ?`,
    [orgId, scenarioVersionId]
  );

  const match = fixtures.find(
    (f) => f.is_matchable === 1 && f.reference_code.toUpperCase() === q
  );

  if (!match) {
    return NextResponse.json({
      ok: true,
      found: false,
      channel: "partner_ota",
      query: parsed.data.query.trim(),
      status: "mismatch",
      message: `No partner reservation found for "${parsed.data.query.trim()}". Verify the exact booking code (format: PH-XXX).`,
      record: null,
    });
  }

  return NextResponse.json({
    ok: true,
    found: true,
    channel: "partner_ota",
    query: parsed.data.query.trim(),
    status: "verified",
    message: "Partner record verified. Check room availability before issuing a key.",
    record: {
      referenceCode: match.reference_code,
      guestName: match.guest_name,
      stayDates: `${match.check_in_label} – ${match.check_out_label} (${match.nights} ${match.nights === 1 ? "night" : "nights"})`,
      channel: match.channel,
      paymentStatus: match.payment_status,
      availableRoom: match.available_room,
      note: match.room_rate_note,
    },
  });
}
