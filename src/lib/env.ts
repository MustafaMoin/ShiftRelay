export const env = {
  get nodeEnv() {
    return process.env.NODE_ENV ?? "development";
  },
  get isProd() {
    return process.env.NODE_ENV === "production";
  },
  get appUrl() {
    if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, "");
    if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
      return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
    }
    if (process.env.VERCEL_URL) {
      return `https://${process.env.VERCEL_URL}`;
    }
    return "http://127.0.0.1:3000";
  },
  get buildId() {
    return process.env.APP_BUILD_ID ?? "shiftrelay-1.0.0";
  },
  get isVercel() {
    return process.env.VERCEL === "1";
  },
  get databaseUrl() {
    const configured = process.env.DATABASE_URL;
    if (configured) {
      if (process.env.VERCEL === "1" && configured.startsWith("file:./")) {
        return "file:/tmp/shiftrelay.db";
      }
      return configured;
    }
    return process.env.VERCEL === "1" ? "file:/tmp/shiftrelay.db" : "file:./database/shiftrelay.db";
  },
  get databaseMode(): "libsql_remote" | "sqlite_ephemeral_tmp" | "sqlite_local" {
    const url = this.databaseUrl;
    if (url.startsWith("libsql:") || url.startsWith("https:") || url.startsWith("http:")) {
      return "libsql_remote";
    }
    if (url.startsWith("file:/tmp/")) {
      return "sqlite_ephemeral_tmp";
    }
    return "sqlite_local";
  },
  get autoSeedEmptyDb() {
    if (process.env.AUTO_SEED_EMPTY_DB === "false") return false;
    if (process.env.AUTO_SEED_EMPTY_DB === "true") return true;
    return process.env.VERCEL === "1";
  },
  get databaseAuthToken() {
    return process.env.DATABASE_AUTH_TOKEN || undefined;
  },
  get sessionSecret() {
    const val = process.env.SESSION_SECRET;
    if (val && val.length >= 16) return val;
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET must be set (>= 16 chars) in production.");
    }
    return "dev-only-shiftrelay-session-secret-change-in-prod-2026";
  },
  get mfaEncryptionKey() {
    const val = process.env.MFA_ENCRYPTION_KEY;
    if (val && val.length >= 16) return val;
    if (process.env.NODE_ENV === "production") {
      throw new Error("MFA_ENCRYPTION_KEY must be set (>= 16 chars) in production.");
    }
    return "dev-only-shiftrelay-mfa-key-change-in-prod-2026";
  },
  get enableDemoCredentials() {
    if (process.env.ENABLE_DEMO_CREDENTIALS === "false") return false;
    if (process.env.ENABLE_DEMO_CREDENTIALS === "true") return true;
    return process.env.NODE_ENV !== "production";
  },
  get cookieSecure() {
    if (process.env.COOKIE_SECURE === "true") return true;
    if (process.env.COOKIE_SECURE === "false") return false;
    return process.env.NODE_ENV === "production";
  },
  get aiProvider() {
    return (process.env.AI_PROVIDER ?? "auto").toLowerCase();
  },
  get aiTimeoutMs() {
    return Number(process.env.AI_TIMEOUT_MS ?? "8000");
  },
  get aiMaxTurnsPerSession() {
    return Number(process.env.AI_MAX_TURNS_PER_SESSION ?? "30");
  },
  get aiMonthlyCostCapUsd() {
    return Number(process.env.AI_MONTHLY_COST_CAP_USD ?? "25");
  },
  get geminiApiKey() {
    return process.env.GEMINI_API_KEY || "";
  },
  get geminiModel() {
    return process.env.GEMINI_MODEL || "gemini-2.0-flash";
  },
  get openAiApiKey() {
    return process.env.OPENAI_API_KEY || "";
  },
  get openAiBaseUrl() {
    return (process.env.OPENAI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
  },
  get openAiModel() {
    return process.env.OPENAI_MODEL || "gpt-4o-mini";
  },
  get agoraAppId() {
    return process.env.AGORA_APP_ID || "";
  },
  get agoraAppCertificate() {
    return process.env.AGORA_APP_CERTIFICATE || "";
  },
  get agoraTokenTtlSeconds() {
    return Number(process.env.AGORA_TOKEN_TTL_SECONDS ?? "3600");
  },
  get rateLimitWindowMs() {
    return Number(process.env.RATE_LIMIT_WINDOW_MS ?? "60000");
  },
  get rateLimitAuthMax() {
    return Number(process.env.RATE_LIMIT_AUTH_MAX ?? "30");
  },
  get rateLimitAiMax() {
    return Number(process.env.RATE_LIMIT_AI_MAX ?? "30");
  },
};

export function getPublicCapabilities() {
  const hasGemini = Boolean(env.geminiApiKey);
  const hasOpenAi = Boolean(env.openAiApiKey);
  const configuredMode =
    env.aiProvider === "scripted"
      ? "scripted"
      : env.aiProvider === "gemini" && hasGemini
        ? "live_ai"
        : env.aiProvider === "openai" && hasOpenAi
          ? "live_ai"
          : env.aiProvider === "auto" && (hasGemini || hasOpenAi)
            ? "live_ai"
            : "scripted";

  return {
    aiMode: configuredMode as "live_ai" | "scripted",
    aiProviderName:
      configuredMode === "live_ai"
        ? env.aiProvider === "openai" || (!hasGemini && hasOpenAi)
          ? "openai-compatible"
          : "gemini"
        : "scripted",
    agoraRtcConfigured: Boolean(env.agoraAppId && env.agoraAppCertificate),
    demoCredentialsEnabled: env.enableDemoCredentials,
    buildId: env.buildId,
  };
}
