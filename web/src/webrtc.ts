// Peer-to-peer video call over WebRTC, signalled through the /ws server.
// Falls back to an animated canvas stream when no camera is available, so the
// call is demonstrable on any machine.

export type CallStatus = "connecting" | "waiting" | "connected" | "ended";

export interface CallHandlers {
  onLocalStream: (s: MediaStream) => void;
  onRemoteStream: (s: MediaStream | null) => void;
  onStatus: (s: CallStatus) => void;
  onPeer: (present: boolean, name?: string) => void;
  onChat?: (from: string, text: string) => void;
}

const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };

export class Call {
  private ws: WebSocket | null = null;
  private pc: RTCPeerConnection | null = null;
  private local: MediaStream | null = null;
  private raf = 0;
  private usedCanvas = false;

  constructor(
    private room: string,
    private role: string,
    private name: string,
    private h: CallHandlers
  ) {}

  get cameraReal() {
    return !this.usedCanvas;
  }

  async join() {
    this.h.onStatus("connecting");
    this.local = await this.getMedia();
    this.h.onLocalStream(this.local);
    this.setupPc();
    const proto = location.protocol === "https:" ? "wss" : "ws";
    this.ws = new WebSocket(`${proto}://${location.host}/ws`);
    this.ws.onopen = () => this.send({ type: "join", room: this.room, role: this.role, name: this.name });
    this.ws.onmessage = (e) => this.onSignal(JSON.parse(e.data));
    this.h.onStatus("waiting");
  }

  private setupPc() {
    this.pc = new RTCPeerConnection(ICE);
    this.local!.getTracks().forEach((t) => this.pc!.addTrack(t, this.local!));
    this.pc.onicecandidate = (ev) => { if (ev.candidate) this.send({ type: "signal", data: { candidate: ev.candidate } }); };
    this.pc.ontrack = (ev) => this.h.onRemoteStream(ev.streams[0]);
    this.pc.onconnectionstatechange = () => {
      const s = this.pc!.connectionState;
      if (s === "connected") this.h.onStatus("connected");
    };
  }

  private async onSignal(msg: any) {
    if (msg.type === "peers") {
      this.h.onPeer(msg.peers.length > 0, msg.peers[0]?.name);
    } else if (msg.type === "peer-joined") {
      this.h.onPeer(true, msg.name);
      await this.makeOffer(); // we were here first → we offer
    } else if (msg.type === "peer-left") {
      this.h.onPeer(false);
      this.h.onRemoteStream(null);
    } else if (msg.type === "chat") {
      this.h.onChat?.(msg.from, msg.text);
    } else if (msg.type === "signal" && this.pc) {
      const d = msg.data;
      if (d.sdp) {
        await this.pc.setRemoteDescription(d.sdp);
        if (d.sdp.type === "offer") {
          const ans = await this.pc.createAnswer();
          await this.pc.setLocalDescription(ans);
          this.send({ type: "signal", data: { sdp: this.pc.localDescription } });
        }
      } else if (d.candidate) {
        try { await this.pc.addIceCandidate(d.candidate); } catch { /* ignore */ }
      }
    }
  }

  private async makeOffer() {
    const off = await this.pc!.createOffer();
    await this.pc!.setLocalDescription(off);
    this.send({ type: "signal", data: { sdp: this.pc!.localDescription } });
  }

  private send(obj: unknown) {
    if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(obj));
  }

  sendChat(text: string) {
    this.send({ type: "chat", from: this.name, text });
  }

  toggleAudio(on: boolean) { this.local?.getAudioTracks().forEach((t) => (t.enabled = on)); }
  toggleVideo(on: boolean) { this.local?.getVideoTracks().forEach((t) => (t.enabled = on)); }

  end() {
    cancelAnimationFrame(this.raf);
    this.local?.getTracks().forEach((t) => t.stop());
    this.pc?.close();
    this.ws?.close();
    this.h.onStatus("ended");
  }

  private async getMedia(): Promise<MediaStream> {
    try {
      return await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    } catch {
      this.usedCanvas = true;
      return this.canvasStream();
    }
  }

  private canvasStream(): MediaStream {
    const c = document.createElement("canvas");
    c.width = 640; c.height = 480;
    const ctx = c.getContext("2d")!;
    const initials = this.name.split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase() || "U";
    let t = 0;
    const draw = () => {
      t += 0.03;
      const g = ctx.createLinearGradient(0, 0, 640, 480);
      g.addColorStop(0, "#2f6b5d"); g.addColorStop(1, "#1a2b28");
      ctx.fillStyle = g; ctx.fillRect(0, 0, 640, 480);
      const pulse = 90 + Math.sin(t) * 8;
      ctx.beginPath(); ctx.arc(320, 210, pulse + 14, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(127,209,184," + (0.5 + Math.sin(t) * 0.3) + ")"; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.arc(320, 210, pulse, 0, Math.PI * 2);
      ctx.fillStyle = "#3f8f7c"; ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "600 64px 'Hanken Grotesk', sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(initials, 320, 210);
      ctx.font = "500 22px 'Inter', sans-serif"; ctx.fillStyle = "rgba(255,255,255,.85)";
      ctx.fillText(this.name + " · camera off", 320, 330);
      this.raf = requestAnimationFrame(draw);
    };
    draw();
    return c.captureStream(15);
  }
}
