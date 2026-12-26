import { getAuthToken } from './api';

type Listener = (payload: unknown) => void;

class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Map<string, Set<Listener>>();
  private joinedRooms = new Set<string>();
  private reconnectTimer: number | null = null;

  connect() {
    const token = getAuthToken();
    if (!token) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) return;

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws?token=${encodeURIComponent(token)}`;
    const socket = new WebSocket(wsUrl);

    socket.onopen = () => {
      for (const roomId of this.joinedRooms) {
        socket.send(JSON.stringify({ action: 'join', conversation_id: roomId }));
      }
    };

    socket.onmessage = (evt) => {
      try {
        const msg = JSON.parse(String(evt.data)) as { event: string; payload: unknown };
        const subs = this.listeners.get(msg.event);
        if (subs) {
          for (const cb of subs) cb(msg.payload);
        }
      } catch {
        // ignore malformed frame
      }
    };

    socket.onclose = () => {
      this.ws = null;
      if (getAuthToken() && this.reconnectTimer === null) {
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectTimer = null;
          this.connect();
        }, 3000);
      }
    };

    this.ws = socket;
  }

  disconnect() {
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.joinedRooms.clear();
  }

  joinRoom(conversationId: string) {
    this.joinedRooms.add(conversationId);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'join', conversation_id: conversationId }));
    }
  }

  leaveRoom(conversationId: string) {
    this.joinedRooms.delete(conversationId);
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'leave', conversation_id: conversationId }));
    }
  }

  sendTyping(conversationId: string) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ action: 'typing', conversation_id: conversationId }));
    }
  }

  on(event: string, listener: Listener): () => void {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
    return () => {
      this.listeners.get(event)?.delete(listener);
    };
  }
}

export const realtimeClient = new RealtimeClient();
