import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { verifyRequestOrigin } from "@/modules/security/rate-limit";

const ConsentSchema = z.object({
  consentType: z.enum(["microphone", "recording", "external_ai", "transcript_storage", "pilot_contact"]),
  granted: z.boolean(),
  sessionId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const auth = await getCurrentSession();

  const parsed = ConsentSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return jsonError(400, "VALIDATION_ERROR", "Invalid consent record.", reqId);

  const id = newId("cns");
  await executeSql(
    `INSERT INTO consent_records (id, org_id, user_id, session_id, consent_type, granted, policy_version, recorded_at)
     VALUES (?, ?, ?, ?, ?, ?, '1.0', ?)`,
    [id, auth?.activeOrgId ?? null, auth?.userId ?? null, parsed.data.sessionId ?? null, parsed.data.consentType, parsed.data.granted ? 1 : 0, nowIso()]
  );

  return NextResponse.json({ ok: true, id, consentType: parsed.data.consentType, granted: parsed.data.granted });
}
