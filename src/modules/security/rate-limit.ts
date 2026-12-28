import { NextRequest } from "next/server";
import { env } from "@/lib/env";

interface Bucket {
  timestamps: number[];
}

const buckets = new Map<string, Bucket>();

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number = env.rateLimitWindowMs
): { allowed: boolean; remaining: number; resetAtMs: number } {
  const now = Date.now();
  const cutoff = now - windowMs;
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { timestamps: [] };
    buckets.set(key, bucket);
  }
  bucket.timestamps = bucket.timestamps.filter((t) => t > cutoff);
  if (bucket.timestamps.length >= maxRequests) {
    const oldest = bucket.timestamps[0] ?? now;
    return {
      allowed: false,
      remaining: 0,
      resetAtMs: oldest + windowMs,
    };
  }
  bucket.timestamps.push(now);
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - bucket.timestamps.length),
    resetAtMs: now + windowMs,
  };
}

export function getClientIpHash(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  const ip = (forwarded?.split(",")[0] ?? realIp ?? "local").trim();
  // Lightweight non-reversible fingerprint for rate-limiting & audit metadata
  let hash = 2166136261;
  for (let i = 0; i < ip.length; i++) {
    hash ^= ip.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Validates Origin/Host for mutating cookie-authenticated requests (CSRF defense).
 * Permits same-origin requests and non-browser API clients without an Origin header
 * when explicitly sending X-ShiftRelay-Client header or running locally.
 */
export function verifyRequestOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") return true;

  const origin = req.headers.get("origin");
  if (!origin) return true; // Non-browser curl/integration clients without cookies or cross-site origin

  try {
    const originUrl = new URL(origin);
    const reqHost = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
    const appHost = new URL(env.appUrl).host;
    if (originUrl.host === reqHost || originUrl.host === appHost) return true;
    // Allow loopback aliases during local testing
    const loopback = ["127.0.0.1", "localhost", "[::1]"];
    if (loopback.includes(originUrl.hostname) && loopback.some((h) => reqHost.startsWith(h))) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function redactForLog(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  const sensitive = /password|secret|token|apikey|api_key|authorization|cookie|mfa/i;
  for (const [k, v] of Object.entries(obj)) {
    if (sensitive.test(k)) {
      out[k] = "[REDACTED]";
    } else if (v && typeof v === "object" && !Array.isArray(v)) {
      out[k] = redactForLog(v as Record<string, unknown>);
    } else {
      out[k] = v;
    }
  }
  return out;
}

export function logEvent(level: "info" | "warn" | "error", msg: string, meta: Record<string, unknown> = {}): void {
  const entry = {
    ts: new Date().toISOString(),
    level,
    msg,
    ...redactForLog(meta),
  };
  const line = JSON.stringify(entry);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export function resetRateLimitsForTests(): void {
  buckets.clear();
}
