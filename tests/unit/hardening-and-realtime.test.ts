import { describe, it, expect, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import JSZip from "jszip";
import {
  checkRateLimit,
  redactForLog,
  resetRateLimitsForTests,
  verifyRequestOrigin,
} from "@/modules/security/rate-limit";
import { publishHandoffEvent, subscribeToHandoff } from "@/modules/handoff/realtime";
import { issueSupervisorRtcGrant } from "@/integrations/agora/rtc";
import { createPlanCheckout } from "@/integrations/billing/stripe";
import { env } from "@/lib/env";
import { extractPolicyDocument } from "@/modules/policy/extractor";
import { FLAGSHIP_SCENARIOS } from "@/modules/simulation/scenarios-data";
import { matchFreeTextToChoice } from "@/modules/simulation/engine";

describe("Security Controls: Rate Limiting, CSRF Origin & Log Redaction", () => {
  beforeEach(() => {
    resetRateLimitsForTests();
  });

  it("enforces sliding-window rate limits cleanly", () => {
    expect(checkRateLimit("k1", 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit("k1", 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit("k1", 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
  });

  it("blocks cross-origin mutating CSRF requests while allowing same-origin & loopback", () => {
    const evilReq = new NextRequest("http://127.0.0.1:3000/api/auth/logout", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "https://attacker.example.com",
      },
    });
    expect(verifyRequestOrigin(evilReq)).toBe(false);

    const sameReq = new NextRequest("http://127.0.0.1:3000/api/auth/logout", {
      method: "POST",
      headers: {
        host: "127.0.0.1:3000",
        origin: "http://127.0.0.1:3000",
      },
    });
    expect(verifyRequestOrigin(sameReq)).toBe(true);

    const safeGet = new NextRequest("http://127.0.0.1:3000/api/health", {
      method: "GET",
      headers: { origin: "https://other.example" },
    });
    expect(verifyRequestOrigin(safeGet)).toBe(true);
  });

  it("recursively redacts sensitive fields from logs", () => {
    const clean = redactForLog({
      action: "login",
      password: "secret!",
      nested: { apiKey: "AIza...", token: "tok_123", ok: true },
    });
    expect(clean.password).toBe("[REDACTED]");
    expect((clean.nested as Record<string, unknown>).apiKey).toBe("[REDACTED]");
    expect((clean.nested as Record<string, unknown>).token).toBe("[REDACTED]");
    expect((clean.nested as Record<string, unknown>).ok).toBe(true);
  });
});

describe("Real-Time Handoff Hub & Agora RTC Token Adapter", () => {
  it("delivers ordered events to subscribers and cleans up on unsubscribe", () => {
    const seen: number[] = [];
    const unsub = subscribeToHandoff("hnd_unit_1", (ev) => seen.push(ev.revision));
    publishHandoffEvent({
      handoffId: "hnd_unit_1",
      orgId: "org_palm_house",
      type: "message",
      revision: 1,
      payload: { body: "Hi" },
      timestamp: new Date().toISOString(),
    });
    unsub();
    publishHandoffEvent({
      handoffId: "hnd_unit_1",
      orgId: "org_palm_house",
      type: "message",
      revision: 2,
      payload: { body: "After unsub" },
      timestamp: new Date().toISOString(),
    });
    expect(seen).toEqual([1]);
  });

  it("rejects unauthorized RTC join and falls back honestly when Agora keys are absent", () => {
    expect(() =>
      issueSupervisorRtcGrant({
        orgId: "org_palm_house",
        handoffId: "hnd_1",
        userId: "usr_x",
        isAuthorizedParticipant: false,
      })
    ).toThrow(/not authorized/i);

    const grant = issueSupervisorRtcGrant({
      orgId: "org_palm_house",
      handoffId: "hnd_1",
      userId: "usr_palm_trainee",
      isAuthorizedParticipant: true,
    });
    expect(grant.mode).toBe("sse_text_fallback");
    expect(grant.configured).toBe(false);
    expect(grant.token).toBeNull();
    expect(grant.tokenFormat).toBe("none");
  });

  it("issues real official Agora AccessToken2 when valid 32-hex App ID & certificate are supplied", () => {
    const grant = issueSupervisorRtcGrant({
      orgId: "org_palm_house",
      handoffId: "hnd_test_999",
      userId: "usr_palm_trainee",
      isAuthorizedParticipant: true,
      role: "publisher",
      overrideAppId: "0123456789abcdef0123456789abcdef",
      overrideCertificate: "fedcba9876543210fedcba9876543210",
    });
    expect(grant.configured).toBe(true);
    expect(grant.mode).toBe("agora_rtc");
    expect(grant.tokenFormat).toBe("access_token_2");
    expect(typeof grant.token).toBe("string");
    expect(grant.token?.startsWith("007")).toBe(true);
  });

  it("falls back safely to zero-charge sandbox plan checkout when Stripe key is absent", async () => {
    const prevKey = process.env.STRIPE_SECRET_KEY;
    delete process.env.STRIPE_SECRET_KEY;
    try {
      const checkout = await createPlanCheckout({
        orgId: "org_palm_house",
        planTier: "starter",
        customerEmail: "owner@palmhouse.demo",
        returnBaseUrl: "http://127.0.0.1:3000",
      });
      expect(checkout.mode).toBe("sandbox_local");
      expect(checkout.checkoutUrl).toBeNull();
    } finally {
      if (prevKey) process.env.STRIPE_SECRET_KEY = prevKey;
    }
  });

  it("switches DB to /tmp and resolves Vercel production URL safely when VERCEL=1", () => {
    const prevVercel = process.env.VERCEL;
    const prevDb = process.env.DATABASE_URL;
    const prevApp = process.env.APP_URL;
    const prevProdHost = process.env.VERCEL_PROJECT_PRODUCTION_URL;
    try {
      process.env.VERCEL = "1";
      process.env.DATABASE_URL = "file:./database/shiftrelay.db";
      delete process.env.APP_URL;
      process.env.VERCEL_PROJECT_PRODUCTION_URL = "shiftrelay-demo.vercel.app";
      expect(env.databaseUrl).toBe("file:/tmp/shiftrelay.db");
      expect(env.databaseMode).toBe("sqlite_ephemeral_tmp");
      expect(env.appUrl).toBe("https://shiftrelay-demo.vercel.app");
      expect(env.autoSeedEmptyDb).toBe(true);
    } finally {
      if (prevVercel === undefined) delete process.env.VERCEL;
      else process.env.VERCEL = prevVercel;
      if (prevDb === undefined) delete process.env.DATABASE_URL;
      else process.env.DATABASE_URL = prevDb;
      if (prevApp === undefined) delete process.env.APP_URL;
      else process.env.APP_URL = prevApp;
      if (prevProdHost === undefined) delete process.env.VERCEL_PROJECT_PRODUCTION_URL;
      else process.env.VERCEL_PROJECT_PRODUCTION_URL = prevProdHost;
    }
  });
});

describe("DOCX Safe Extraction, Magic-Byte Checks & Vietnamese Free-Text Matching", () => {
  it("rejects spoofed PDF, DOCX, and executable payloads via magic-byte validation", async () => {
    const fakePdf = Buffer.from("MZ\x90\x00This is not a real PDF", "latin1");
    await expect(extractPolicyDocument({ filename: "evil.pdf", buffer: fakePdf })).rejects.toThrow(
      /magic bytes/i
    );

    const fakeDocx = Buffer.from("not a zip archive at all", "utf-8");
    await expect(extractPolicyDocument({ filename: "fake.docx", buffer: fakeDocx })).rejects.toThrow(
      /magic bytes/i
    );

    const fakeTxtExe = Buffer.from("MZ\x90\x00binary", "latin1");
    await expect(extractPolicyDocument({ filename: "dropper.txt", buffer: fakeTxtExe })).rejects.toThrow(
      /binary or executable/i
    );

    const fakeShellMd = Buffer.from("#!/bin/sh\nrm -rf /", "utf-8");
    await expect(extractPolicyDocument({ filename: "script.md", buffer: fakeShellMd })).rejects.toThrow(
      /script payloads/i
    );
  });
  it("safely parses real DOCX XML archives and rejects oversized uploads", async () => {
    const zip = new JSZip();
    zip.file(
      "word/document.xml",
      `<w:document><w:body><w:p><w:r><w:t>§4.2.1 Always verify booking reference PH-214 before acting.</w:t></w:r></w:p><w:p><w:r><w:t>§4.2.2 Never promise refunds without written manager approval.</w:t></w:r></w:p></w:body></w:document>`
    );
    const docxBuf = await zip.generateAsync({ type: "nodebuffer" });
    const draft = await extractPolicyDocument({ filename: "handbook.docx", buffer: docxBuf });
    expect(draft.sourceType).toBe("docx");
    expect(draft.candidateRules.length).toBeGreaterThanOrEqual(2);

    const hugeBuf = Buffer.alloc(6 * 1024 * 1024, 65);
    await expect(extractPolicyDocument({ filename: "big.txt", buffer: hugeBuf })).rejects.toThrow(
      /maximum allowed size/i
    );
  });

  it("matches Vietnamese composed diacritics for refund and reference intents", () => {
    const startNode = FLAGSHIP_SCENARIOS[0]!.graph.nodes.start!;
    expect(matchFreeTextToChoice("Xin lỗi chị, cho tôi xem mã đặt phòng", startNode).choice?.key).toBe("ref");
    expect(matchFreeTextToChoice("Tôi sẽ hoàn tiền ngay cho chị", startNode).choice?.key).toBe("refund");
  });
});
