import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { queryOne } from "@/lib/db";
import { newId, requestIdFrom } from "@/lib/utils";
import { env } from "@/lib/env";
import { getCurrentSession, jsonError } from "@/modules/auth/session";
import { interpretGuestTurn } from "@/integrations/ai/adapter";
import { resolveGraphNodes } from "@/modules/simulation/engine";
import { commitSimulationTurn, loadSessionSnapshot } from "@/modules/simulation/service";
import { checkRateLimit, getClientIpHash, verifyRequestOrigin } from "@/modules/security/rate-limit";

const TurnSchema = z.object({
  attemptId: z.string().min(1),
  actionKey: z.string().min(1).max(60).optional(),
  freeText: z.string().max(600).optional(),
  clientActionId: z.string().min(4).max(100).optional(),
  expectedRevision: z.number().int().positive().optional(),
  forceProvider: z.enum(["scripted", "gemini", "openai"]).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const reqId = requestIdFrom(req.headers);
  if (!verifyRequestOrigin(req)) return jsonError(403, "CSRF_BLOCKED", "Invalid origin.", reqId);

  const rl = checkRateLimit(`ai:turn:${getClientIpHash(req)}`, env.rateLimitAiMax);
  if (!rl.allowed) return jsonError(429, "RATE_LIMITED", "Too many simulation turns per minute.", reqId);

  const { id } = await context.params;
  const auth = await getCurrentSession();
  const jar = await cookies();

  let orgId: string | null = null;
  let userId: string | null = null;

  if (auth && auth.activeOrgId) {
    const row = await queryOne<{ org_id: string; user_id: string }>(
      "SELECT org_id, user_id FROM simulation_sessions WHERE id = ? AND org_id = ?",
      [id, auth.activeOrgId]
    );
    if (row && (row.user_id === auth.userId || auth.isPlatformAdmin || auth.activeRole === "trainer" || auth.activeRole === "owner")) {
      orgId = row.org_id;
      userId = auth.userId;
    }
  } else if (jar.get(`sr_demo_${id}`)?.value === "1") {
    const row = await queryOne<{ org_id: string; user_id: string; is_demo_session: number }>(
      "SELECT org_id, user_id, is_demo_session FROM simulation_sessions WHERE id = ?",
      [id]
    );
    if (row && row.is_demo_session === 1) {
      orgId = row.org_id;
      userId = row.user_id;
    }
  }

  if (!orgId || !userId) return jsonError(403, "FORBIDDEN", "Not authorized for this simulation.", reqId);

  const parsed = TurnSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (!parsed.data.actionKey && !parsed.data.freeText)) {
    return jsonError(400, "VALIDATION_ERROR", "Provide either actionKey or freeText.", reqId);
  }

  const snapBefore = await loadSessionSnapshot(id, orgId);
  if (!snapBefore) return jsonError(404, "NOT_FOUND", "Session not found.", reqId);

  const { nodes } = resolveGraphNodes(snapBefore.graph, snapBefore.variantKey);
  const currentNode = nodes[snapBefore.activeAttempt.currentNodeId];
  if (!currentNode) return jsonError(400, "INVALID_NODE", "Current scenario node is missing.", reqId);

  let resolvedActionKey = parsed.data.actionKey;
  let aiMeta: {
    provider: string;
    serviceMode: string;
    confidence: number | null;
    fallbackReason?: string;
  } = { provider: "scripted", serviceMode: "scripted", confidence: 1 };

  // Free text goes through AI adapter (never executes arbitrary instructions; asks clarification when ambiguous)
  if (!resolvedActionKey && parsed.data.freeText) {
    const aiRes = await interpretGuestTurn({
      locale: snapBefore.locale,
      node: currentNode,
      traineeMessage: parsed.data.freeText,
      policySummary: snapBefore.policySections.map((p) => `${p.ruleCode}: ${p.bodyEn}`).join(" | "),
      guestName: snapBefore.guestName,
      guestPersonaSummary: "Hotel guest at front desk late at night.",
      knownFactsSummary: JSON.stringify(snapBefore.activeAttempt.state.facts),
      forceProvider: parsed.data.forceProvider,
    });

    aiMeta = {
      provider: aiRes.provider,
      serviceMode: aiRes.serviceMode,
      confidence: aiRes.response.confidence,
      fallbackReason: aiRes.fallbackReason,
    };

    if (aiRes.response.needsClarification || !aiRes.response.candidateIntent) {
      return NextResponse.json({
        ok: true,
        needsClarification: true,
        clarification: aiRes.response,
        aiMeta,
        session: snapBefore,
      });
    }
    resolvedActionKey = aiRes.response.candidateIntent;
  }

  try {
    const { snapshot, duplicate } = await commitSimulationTurn({
      sessionId: id,
      attemptId: parsed.data.attemptId,
      orgId,
      userId,
      actionKey: resolvedActionKey!,
      clientActionId: parsed.data.clientActionId ?? newId("act"),
      expectedRevision: parsed.data.expectedRevision,
      freeTextOverride: parsed.data.freeText,
      aiProvider: aiMeta.provider,
      aiConfidence: aiMeta.confidence,
    });

    return NextResponse.json({
      ok: true,
      duplicate,
      needsClarification: false,
      aiMeta,
      session: snapshot,
    });
  } catch (err) {
    const e = err as Error & { code?: string };
    if (e.code === "STALE_REVISION") {
      return jsonError(409, "STALE_REVISION", e.message, reqId);
    }
    return jsonError(400, "TURN_ERROR", e.message, reqId);
  }
}
