import { WebSocketServer } from "ws";
import * as cookie from "cookie";
import { COOKIE, verifyToken } from "./auth.js";
import { log } from "./logbus.js";

// Rooms: roomId -> Map(socket -> { role, name }). Room "lobby" is a broadcast
// channel for live appointment updates; other rooms are WebRTC call rooms.
const rooms = new Map();
let wss = null;

function roomPeers(roomId) {
  return rooms.get(roomId) || new Map();
}

export function attachSignaling(server) {
  wss = new WebSocketServer({ server, path: "/ws" });
  wss.on("connection", (socket, req) => {
    const cookies = cookie.parse(req.headers.cookie || "");
    if (!verifyToken(cookies[COOKIE] || "")) {
      socket.close(4001, "unauthorized");
      return;
    }
    let roomId = null;

    socket.on("message", (raw) => {
      let msg;
      try { msg = JSON.parse(raw.toString()); } catch { return; }

      if (msg.type === "join") {
        roomId = msg.room || "lobby";
        if (!rooms.has(roomId)) rooms.set(roomId, new Map());
        const peers = rooms.get(roomId);
        // tell the newcomer who is already here
        const existing = [...peers.values()].map((p) => ({ role: p.role, name: p.name }));
        socket.send(JSON.stringify({ type: "peers", peers: existing }));
        peers.set(socket, { role: msg.role || "patient", name: msg.name || "Guest" });
        // notify others
        for (const [s, p] of peers) {
          if (s !== socket && s.readyState === 1) s.send(JSON.stringify({ type: "peer-joined", role: msg.role, name: msg.name }));
        }
        if (roomId !== "lobby") log("info", "call", `${msg.name} joined room ${roomId}`);
        return;
      }

      if (!roomId) return;
      const peers = roomPeers(roomId);
      if (msg.type === "signal" || msg.type === "chat") {
        // relay to the other peers in the room
        for (const [s] of peers) {
          if (s !== socket && s.readyState === 1) s.send(raw.toString());
        }
      }
    });

    socket.on("close", () => {
      if (!roomId) return;
      const peers = roomPeers(roomId);
      peers.delete(socket);
      for (const [s] of peers) {
        if (s.readyState === 1) s.send(JSON.stringify({ type: "peer-left" }));
      }
      if (peers.size === 0) rooms.delete(roomId);
    });
  });
}

// Broadcast a live event to all lobby subscribers (dashboards).
export function broadcast(event, data) {
  const peers = roomPeers("lobby");
  const msg = JSON.stringify({ type: "live", event, data });
  for (const [s] of peers) {
    if (s.readyState === 1) s.send(msg);
  }
}
