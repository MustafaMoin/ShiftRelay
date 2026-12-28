import { EventEmitter } from "node:events";

export interface HandoffRealtimeEvent {
  handoffId: string;
  orgId: string;
  type: "status" | "message" | "guidance" | "presence";
  revision: number;
  payload: Record<string, unknown>;
  timestamp: string;
}

const globalHubKey = "__shiftrelay_handoff_hub__";

function getHub(): EventEmitter {
  const g = globalThis as unknown as Record<string, EventEmitter | undefined>;
  if (!g[globalHubKey]) {
    const emitter = new EventEmitter();
    emitter.setMaxListeners(100);
    g[globalHubKey] = emitter;
  }
  return g[globalHubKey]!;
}

export function publishHandoffEvent(event: HandoffRealtimeEvent): void {
  const hub = getHub();
  hub.emit(`handoff:${event.handoffId}`, event);
  hub.emit(`org:${event.orgId}:handoffs`, event);
}

export function subscribeToHandoff(
  handoffId: string,
  handler: (event: HandoffRealtimeEvent) => void
): () => void {
  const hub = getHub();
  const channel = `handoff:${handoffId}`;
  hub.on(channel, handler);
  return () => hub.off(channel, handler);
}

export function subscribeToOrgHandoffs(
  orgId: string,
  handler: (event: HandoffRealtimeEvent) => void
): () => void {
  const hub = getHub();
  const channel = `org:${orgId}:handoffs`;
  hub.on(channel, handler);
  return () => hub.off(channel, handler);
}
