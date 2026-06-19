import { useEffect, useState } from "react";

interface LiveState {
  connected: boolean;
  rev: number;
}

type Listener = (s: LiveState) => void;

class LobbyStore {
  private state: LiveState = { connected: false, rev: 0 };
  private listeners = new Set<Listener>();
  private ws: WebSocket | null = null;
  private retry: ReturnType<typeof setTimeout> | null = null;

  connect() {
    if (this.ws) return;
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const ws = new WebSocket(`${proto}://${location.host}/ws`);
    this.ws = ws;
    ws.onopen = () => { ws.send(JSON.stringify({ type: "join", room: "lobby", role: "console", name: "console" })); this.patch({ connected: true }); };
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === "live") this.patch({ rev: this.state.rev + 1 });
    };
    ws.onclose = () => {
      this.patch({ connected: false });
      this.ws = null;
      if (!this.retry) this.retry = setTimeout(() => { this.retry = null; this.connect(); }, 2500);
    };
  }

  disconnect() { this.ws?.close(); this.ws = null; }

  private patch(p: Partial<LiveState>) {
    this.state = { ...this.state, ...p };
    this.listeners.forEach((l) => l(this.state));
  }

  subscribe(l: Listener) { this.listeners.add(l); l(this.state); return () => { this.listeners.delete(l); }; }
  get snapshot() { return this.state; }
}

export const lobby = new LobbyStore();

export function useLobby(): LiveState {
  const [s, setS] = useState<LiveState>(lobby.snapshot);
  useEffect(() => lobby.subscribe(setS), []);
  return s;
}
