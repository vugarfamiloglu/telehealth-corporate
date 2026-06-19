import type { ApptStatus } from "./types";
import { Icon } from "./ui";

const STATUS_LABEL: Record<ApptStatus, string> = {
  scheduled: "Scheduled", in_call: "In call", completed: "Completed", cancelled: "Cancelled", no_show: "No-show",
};

export function StatusBadge({ status }: { status: ApptStatus }) {
  const cls = status === "no_show" ? "cancelled" : status;
  return <span className={`badge badge--${cls}`}><span className="dot" />{STATUS_LABEL[status]}</span>;
}

// Signature ECG / heartbeat line (animated SVG stroke).
export function Ecg({ width = 220, height = 30, bpm = 72 }: { width?: number; height?: number; bpm?: number }) {
  return (
    <div className="ecg">
      <svg width={width} height={height} viewBox="0 0 300 36" preserveAspectRatio="none">
        <path className="ecg__path" d="M0 18 H40 l5 0 l4 -11 l5 22 l4 -11 H120 l5 0 l4 -11 l5 22 l4 -11 H210 l5 0 l4 -11 l5 22 l4 -11 H300" />
      </svg>
      <span className="ecg__txt">Live · <span className="ecg__bpm">{bpm} bpm</span></span>
    </div>
  );
}

export function Avatar({ name, accent, size = 38, photo }: { name: string; accent: string; size?: number; photo?: string }) {
  const initials = name.replace(/^Dr\.?\s*/i, "").split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase() || "?";
  return (
    <div className="avatar" data-accent={accent} style={{ width: size, height: size, fontSize: size * 0.37, overflow: "hidden" }}>
      {photo ? <img src={photo} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : initials}
    </div>
  );
}

export function Stars({ rating }: { rating: number }) {
  return <span className="stars">{"★".repeat(Math.round(rating))}<span style={{ color: "var(--line-strong)" }}>{"★".repeat(5 - Math.round(rating))}</span></span>;
}

export function EmptyState({ icon = "calendar", text, sub }: { icon?: string; text: string; sub?: string }) {
  return (
    <div className="empty"><Icon name={icon} size={34} /><div style={{ fontWeight: 600, color: "var(--ink-soft)" }}>{text}</div>{sub && <div style={{ fontSize: 13, marginTop: 4 }}>{sub}</div>}</div>
  );
}

export function fmtDate(s?: string): string {
  if (!s) return "—";
  return new Date(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}
export function fmtTime(s?: string): string {
  if (!s) return "—";
  return new Date(s).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
export function fmtDateTime(s?: string | number): string {
  if (!s) return "—";
  return new Date(s).toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}
export function relDay(s?: string): string {
  if (!s) return "";
  const d = new Date(s); const today = new Date();
  const diff = Math.round((d.setHours(0, 0, 0, 0) - today.setHours(0, 0, 0, 0)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return new Date(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}
