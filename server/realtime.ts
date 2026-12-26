import type { WebSocket } from 'ws';

interface ClientRecord {
  ws: WebSocket;
  userId: string;
  rooms: Set<string>;
}

const clients = new Set<ClientRecord>();

export function registerWsClient(ws: WebSocket, userId: string): ClientRecord {
  const rec: ClientRecord = { ws, userId, rooms: new Set() };
  clients.add(rec);
  ws.on('close', () => {
    clients.delete(rec);
  });
  return rec;
}

export function getOnlineUserIds(): string[] {
  const ids = new Set<string>();
  for (const c of clients) {
    if (c.ws.readyState === 1) ids.add(c.userId);
  }
  return Array.from(ids);
}

export function emitToUser(userId: string, event: string, payload: unknown) {
  const msg = JSON.stringify({ event, payload });
  for (const c of clients) {
    if (c.userId === userId && c.ws.readyState === 1) {
      c.ws.send(msg);
    }
  }
}

export function emitToConversation(conversationId: string, event: string, payload: unknown, memberUserIds?: string[]) {
  const msg = JSON.stringify({ event, payload });
  for (const c of clients) {
    if (c.ws.readyState !== 1) continue;
    if (c.rooms.has(conversationId) || (memberUserIds && memberUserIds.includes(c.userId))) {
      c.ws.send(msg);
    }
  }
}

export function emitGlobal(event: string, payload: unknown) {
  const msg = JSON.stringify({ event, payload });
  for (const c of clients) {
    if (c.ws.readyState === 1) {
      c.ws.send(msg);
    }
  }
}
