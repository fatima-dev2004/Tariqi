import { WS_URL } from '../utils/config';
import { tokenStorage } from './tokenStorage';
import type { RealtimeEvent } from '../types';

type Listener = (event: RealtimeEvent) => void;

/** Connexion WebSocket temps réel avec reconnexion exponentielle et ping de maintien. */
class RealtimeClient {
  private ws: WebSocket | null = null;
  private listeners = new Set<Listener>();
  private retry = 0;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private ping: ReturnType<typeof setInterval> | null = null;
  private active = false;
  connected = false;

  start() {
    if (this.active) return;
    this.active = true;
    this.connect();
  }

  stop() {
    this.active = false;
    if (this.timer) clearTimeout(this.timer);
    if (this.ping) clearInterval(this.ping);
    this.ws?.close();
    this.ws = null;
    this.connected = false;
  }

  subscribe(listener: Listener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private connect() {
    const token = tokenStorage.getAccessToken();
    if (!this.active || !token) return;
    const ws = new WebSocket(`${WS_URL}?token=${encodeURIComponent(token)}`);
    this.ws = ws;
    ws.onopen = () => {
      this.connected = true;
      this.retry = 0;
      this.ping = setInterval(() => ws.readyState === WebSocket.OPEN && ws.send('ping'), 25000);
    };
    ws.onmessage = (e) => {
      try {
        const event = JSON.parse(String(e.data)) as RealtimeEvent;
        if (event.type !== 'PONG') this.listeners.forEach((l) => l(event));
      } catch {
        // message non JSON ignoré
      }
    };
    ws.onclose = () => {
      this.connected = false;
      if (this.ping) clearInterval(this.ping);
      if (!this.active) return;
      const delay = Math.min(30000, 1000 * 2 ** this.retry++);
      this.timer = setTimeout(() => this.connect(), delay);
    };
    ws.onerror = () => ws.close();
  }
}

export const realtime = new RealtimeClient();
