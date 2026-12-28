import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { executeSql } from "@/lib/db";
import { newId, nowIso, requestIdFrom } from "@/lib/utils";
import { jsonError } from "@/modules/auth/session";
import { checkRateLimit, getClientIpHash, verifyRequestOrigin } from "@/modules/security/rate-limit";

const PilotSchema = z.object({
  organizationName: z.string().min(2).max(120),
  contactName: z.string().min(2).max(100),
  contactEmail: z.string().email().max(254),
  propertyCount: z.number().int().min(1).max(500).default(1),
  employeeCount: z.number().int().min(1).max(5000).default(10),
  city: z.string().min(2).max(80).default("Ho Chi Minh City"),
  planInterest: z.enum(["starter", "professional", "enterprise"]).default("starter"),
  notes: z.string().max(1000).default(""),
  consentGiven: z.literal(true),
});

export async function POST(req: NextRequest) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);
  const rl = checkRateLimit(`pilot:${getClientIpHash(req)}`, 10);
  if (!rl.allowed) return jsonError(429, "RATE_LIMITED", "Too many pilot requests.", reqId);

  const parsed = PilotSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return jsonError(400, "VALIDATION_ERROR", "Complete required fields and confirm consent.", reqId, parsed.error.flatten());
  }

  const id = newId("plt");
  const ts = nowIso();
  await executeSql(
    `INSERT INTO pilot_requests (id, organization_name, contact_name, contact_email, property_count, employee_count, city, plan_interest, notes, consent_given, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
    [
      id,
      parsed.data.organizationName.trim(),
      parsed.data.contactName.trim(),
      parsed.data.contactEmail.toLowerCase().trim(),
      parsed.data.propertyCount,
      parsed.data.employeeCount,
      parsed.data.city.trim(),
      parsed.data.planInterest,
      parsed.data.notes.trim(),
      ts,
    ]
  );

  return NextResponse.json(
    {
      ok: true,
      requestId: id,
      message: "Pilot request recorded locally. Zero payment charged. No external email sent in local environment.",
    },
    { status: 201 }
  );
}
