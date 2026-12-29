/**
 * Event Bus Real-Time (Server-Sent Events / SSE) untuk Totoria.
 *
 * Setiap perubahan penting di server (setoran QR warga, telemetri sensor IoT,
 * pergerakan 4 truk, atau pembaruan kepatuhan RT) langsung disiarkan melalui
 * broadcastSse() ke seluruh browser aktif yang terhubung ke GET /api/stream
 * tanpa perlu reload halaman.
 */
export type SseEventType =
  | 'hub_update'
  | 'truck_move'
  | 'route_update'
  | 'compliance_alert';

export interface SseMessage {
  event: SseEventType;
  data: unknown;
  timestamp: string;
}

type SseListener = (message: SseMessage) => void;

const globalForSse = globalThis as unknown as {
  totoriaSseListeners: Set<SseListener> | undefined;
};

const listeners: Set<SseListener> =
  globalForSse.totoriaSseListeners ?? new Set<SseListener>();

globalForSse.totoriaSseListeners = listeners;

export function subscribeSse(listener: SseListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function broadcastSse(event: SseEventType, data: unknown): void {
  const message: SseMessage = {
    event,
    data,
    timestamp: new Date().toISOString(),
  };
  for (const listener of listeners) {
    try {
      listener(message);
    } catch {
      listeners.delete(listener);
    }
  }
}

export function getSseSubscriberCount(): number {
  return listeners.size;
}
