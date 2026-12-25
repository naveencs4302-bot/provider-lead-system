 type Listener = (data: any) => void;

const globalForEvents = global as unknown as { listeners: Set<Listener> };
if (!globalForEvents.listeners) {
  globalForEvents.listeners = new Set();
}

export function subscribeEvents(listener: Listener) {
  globalForEvents.listeners.add(listener);
  return () => {
    globalForEvents.listeners.delete(listener);
  };
}

export function broadcastUpdate(eventType: string, payload: any = {}) {
  const message = JSON.stringify({ type: eventType, payload, timestamp: Date.now() });
  globalForEvents.listeners.forEach((listener) => listener(message));
}