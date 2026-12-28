import { executeSql } from "@/lib/db";
import { newId, nowIso } from "@/lib/utils";

export interface OutgoingEmail {
  to: string;
  subject: string;
  text: string;
  actionUrl?: string;
}

/**
 * Provider-independent email delivery adapter.
 * - Uses Resend HTTPS API when RESEND_API_KEY is configured.
 * - Otherwise stores links honestly in local `email_outbox` (never fabricates outbound delivery).
 */
export async function sendEmail(
  msg: OutgoingEmail
): Promise<{ delivered: boolean; mode: "resend_api" | "local_outbox"; id: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM || "ShiftRelay AI <noreply@shiftrelay.local>";
  const outboxId = newId("eml");
  const ts = nowIso();

  if (apiKey) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [msg.to],
          subject: msg.subject,
          text: msg.actionUrl ? `${msg.text}\n\n${msg.actionUrl}` : msg.text,
        }),
      });
      if (res.ok) {
        return { delivered: true, mode: "resend_api", id: outboxId };
      }
    } catch {
      // Fall through cleanly to outbox record
    }
  }

  await executeSql(
    `INSERT INTO email_outbox (id, recipient, subject, body_preview, action_url, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [outboxId, msg.to, msg.subject, msg.text.slice(0, 280), msg.actionUrl ?? null, ts]
  );

  return { delivered: false, mode: "local_outbox", id: outboxId };
}
