import { RtcRole, RtcTokenBuilder } from "agora-token";
import { env } from "@/lib/env";

export interface AgoraJoinGrant {
  configured: boolean;
  mode: "agora_rtc" | "sse_text_fallback";
  appId: string | null;
  channelName: string;
  uid: string;
  role: "publisher" | "subscriber";
  token: string | null;
  tokenFormat: "access_token_2" | "none";
  expiresAt: string;
  notice: string;
}

/**
 * Agora RTC server-side AccessToken2 adapter (powered by official `agora-token` SDK).
 * NOTE: Agora RTC handles real-time audio/video transport between a trainee and supervisor.
 * It is NOT the AI inference engine. When AGORA_APP_ID / AGORA_APP_CERTIFICATE are not
 * configured, the platform transparently falls back to the authenticated SSE text channel.
 */
export function issueSupervisorRtcGrant(params: {
  orgId: string;
  handoffId: string;
  userId: string;
  isAuthorizedParticipant: boolean;
  role?: "publisher" | "subscriber";
  overrideAppId?: string;
  overrideCertificate?: string;
}): AgoraJoinGrant {
  if (!params.isAuthorizedParticipant) {
    throw new Error("User is not authorized to join this supervisor room.");
  }

  const appId = params.overrideAppId ?? env.agoraAppId;
  const appCert = params.overrideCertificate ?? env.agoraAppCertificate;
  const ttlSec = Math.max(60, Math.min(86400, env.agoraTokenTtlSeconds));
  const expiresAtEpoch = Math.floor(Date.now() / 1000) + ttlSec;
  const expiresAt = new Date(expiresAtEpoch * 1000).toISOString();
  const channelName = `sr_${params.orgId.slice(0, 8)}_${params.handoffId.slice(0, 12)}`;
  const role = params.role ?? "publisher";

  if (!appId || !appCert) {
    return {
      configured: false,
      mode: "sse_text_fallback",
      appId: null,
      channelName,
      uid: params.userId,
      role,
      token: null,
      tokenFormat: "none",
      expiresAt,
      notice:
        "AGORA_APP_ID / AGORA_APP_CERTIFICATE not set. Running authenticated SSE text supervisor room with zero external credentials.",
    };
  }

  const rtcRole = role === "publisher" ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
  const token = RtcTokenBuilder.buildTokenWithUserAccount(
    appId,
    appCert,
    channelName,
    params.userId,
    rtcRole,
    expiresAtEpoch,
    expiresAtEpoch
  );

  return {
    configured: true,
    mode: "agora_rtc",
    appId,
    channelName,
    uid: params.userId,
    role,
    token,
    tokenFormat: "access_token_2",
    expiresAt,
    notice: "Official Agora AccessToken2 issued for authorized room participant.",
  };
}
