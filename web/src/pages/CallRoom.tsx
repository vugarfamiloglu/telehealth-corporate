import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import { Call, type CallStatus } from "../webrtc";
import type { AppointmentDetail, RxItem } from "../types";
import { Avatar, EmptyState, fmtDateTime, StatusBadge } from "../bits";
import { confirmDialog, Icon, toast } from "../ui";

export function CallRoom() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [detail, setDetail] = useState<AppointmentDetail | null>(null);
  const [role, setRole] = useState<"doctor" | "patient">("doctor");
  const [status, setStatus] = useState<CallStatus | "idle">("idle");
  const [hasRemote, setHasRemote] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [notes, setNotes] = useState("");
  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const callRef = useRef<Call | null>(null);

  const load = () => api.appointment(id).then((d) => { setDetail(d); setNotes(d.appointment.notes || ""); }).catch(() => setDetail(null));
  useEffect(() => { load(); return () => callRef.current?.end(); /* eslint-disable-next-line */ }, [id]);

  if (!detail) return <div className="panel"><EmptyState text="Loading consultation…" /></div>;
  const a = detail.appointment;
  const completed = a.status === "completed" || a.status === "cancelled";

  const startCall = async () => {
    const name = role === "doctor" ? a.doctor_name : a.employee_name;
    const c = new Call(a.room_id, role, name, {
      onLocalStream: (s) => { if (localRef.current) localRef.current.srcObject = s; },
      onRemoteStream: (s) => { setHasRemote(!!s); if (remoteRef.current) remoteRef.current.srcObject = s; },
      onStatus: setStatus,
      onPeer: (present) => { if (!present) setHasRemote(false); },
    });
    callRef.current = c;
    await c.join();
    if (!c.cameraReal) toast.info("No camera found — sending a placeholder video");
    api.setStatus(id, "in_call").then(load);
  };
  const endCall = () => {
    callRef.current?.end();
    callRef.current = null;
    setHasRemote(false);
    setMicOn(true);
    setCamOn(true);
    if (localRef.current) localRef.current.srcObject = null;
    if (remoteRef.current) remoteRef.current.srcObject = null;
    setStatus("idle"); // return to the ready state so the call can be restarted
  };
  const hangUp = () => {
    endCall();
    if (a.status === "in_call") api.setStatus(id, "scheduled").then(load).catch(() => {});
  };
  const toggleMic = () => { const v = !micOn; setMicOn(v); callRef.current?.toggleAudio(v); };
  const toggleCam = () => { const v = !camOn; setCamOn(v); callRef.current?.toggleVideo(v); };

  const complete = async () => {
    const ok = await confirmDialog({ title: "Complete this consultation?", message: "Marks the appointment as completed and ends the call.", confirmText: "Complete" });
    if (!ok) return;
    endCall();
    await api.setStatus(id, "completed");
    toast.success("Consultation completed");
    load();
  };
  const saveNotes = async () => { await api.setNotes(id, notes); toast.success("Notes saved"); };

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <button className="btn btn--ghost btn--sm" onClick={() => nav("/appointments")}><Icon name="back" size={15} />Appointments</button>
        <div className="spacer" />
        <StatusBadge status={a.status} />
        {!completed && <button className="btn btn--primary btn--sm" onClick={complete}><Icon name="check" size={14} />Complete</button>}
      </div>

      <div className="grid-2" style={{ alignItems: "start" }}>
        {/* call / summary */}
        <div className="stack">
          {!completed ? (
            <div className="call-stage">
              <div className="call-main">
                <span className="call-tag">{a.employee_name} ⟷ {a.doctor_name}</span>
                <video ref={remoteRef} autoPlay playsInline style={{ display: hasRemote ? "block" : "none" }} />
                {!hasRemote && (
                  <div className="call-remote-empty">
                    {status === "idle" ? (
                      <div><Icon name="video" size={40} /><div style={{ marginTop: 10, fontWeight: 600 }}>Ready to start the consultation</div><div className="muted" style={{ fontSize: 12.5, marginTop: 2 }}>Open this room in a second tab as the patient to connect.</div></div>
                    ) : (
                      <div><div className="spinner" /><div style={{ fontWeight: 600 }}>Waiting for the other participant…</div></div>
                    )}
                  </div>
                )}
                {status !== "idle" && <video ref={localRef} autoPlay playsInline muted className="call-pip" />}
              </div>
              <div className="call-controls">
                {status === "idle" ? (
                  <>
                    <div className="row" style={{ gap: 0, border: "1px solid var(--line-strong)", borderRadius: 30, overflow: "hidden" }}>
                      <button className={`btn btn--sm ${role === "doctor" ? "btn--primary" : "btn--ghost"}`} style={{ borderRadius: 0, border: 0 }} onClick={() => setRole("doctor")}>As doctor</button>
                      <button className={`btn btn--sm ${role === "patient" ? "btn--primary" : "btn--ghost"}`} style={{ borderRadius: 0, border: 0 }} onClick={() => setRole("patient")}>As patient</button>
                    </div>
                    <button className="btn btn--primary" onClick={startCall}><Icon name="video" size={16} />Start call</button>
                  </>
                ) : (
                  <>
                    <button className={`call-btn ${micOn ? "" : "off"}`} onClick={toggleMic} title="Mic"><Icon name={micOn ? "mic" : "micoff"} size={20} /></button>
                    <button className={`call-btn ${camOn ? "" : "off"}`} onClick={toggleCam} title="Camera"><Icon name={camOn ? "video" : "videooff"} size={20} /></button>
                    <button className="call-btn end" onClick={hangUp} title="End call"><Icon name="phone" size={20} /></button>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div className="panel"><div className="panel__head"><h3>Consultation summary</h3><span className="sub">{fmtDateTime(a.scheduled_at)}</span></div>
              <div className="panel__body"><div className="dm__k" style={{ marginBottom: 6 }}>Doctor's notes</div><div style={{ fontSize: 14, lineHeight: 1.6 }}>{a.notes || "No notes recorded."}</div></div>
            </div>
          )}
        </div>

        {/* consultation panel */}
        <div className="stack">
          <div className="panel"><div className="panel__body">
            <div className="row" style={{ gap: 12 }}><Avatar name={a.employee_name} accent={a.employee?.accent || "sky"} size={44} /><div><div style={{ fontWeight: 600, fontSize: 16 }}>{a.employee_name}</div><div className="muted" style={{ fontSize: 12.5 }}>{a.employee?.department} · with {a.doctor_name}</div></div></div>
            <div className="detail-meta" style={{ marginTop: 16 }}>
              <div><div className="dm__k">When</div><div className="dm__v">{fmtDateTime(a.scheduled_at)}</div></div>
              <div><div className="dm__k">Reason</div><div className="dm__v">{a.reason}</div></div>
            </div>
          </div></div>

          {!completed && (
            <div className="panel"><div className="panel__head"><h3>Notes</h3></div><div className="panel__body">
              <textarea className="field" value={notes} placeholder="Consultation notes…" onChange={(e) => setNotes(e.target.value)} />
              <div className="row" style={{ marginTop: 10 }}><div className="spacer" /><button className="btn btn--ghost btn--sm" onClick={saveNotes}>Save notes</button></div>
            </div></div>
          )}

          <RxPanel detail={detail} onChange={load} />
        </div>
      </div>
    </div>
  );
}

function RxPanel({ detail, onChange }: { detail: AppointmentDetail; onChange: () => void }) {
  const a = detail.appointment;
  const [items, setItems] = useState<RxItem[]>([{ drug: "", dosage: "", frequency: "", duration: "" }]);
  const [busy, setBusy] = useState(false);
  const set = (i: number, k: keyof RxItem, v: string) => setItems((arr) => arr.map((it, j) => (j === i ? { ...it, [k]: v } : it)));

  const issue = async () => {
    const valid = items.filter((it) => it.drug.trim());
    if (!valid.length) { toast.error("Add at least one medication"); return; }
    setBusy(true);
    try { await api.createPrescription({ appointment_id: a.id, items: valid, notes: "Take as directed." }); toast.success("Prescription issued"); setItems([{ drug: "", dosage: "", frequency: "", duration: "" }]); onChange(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="panel"><div className="panel__head"><h3>Prescriptions</h3><span className="sub">{detail.prescriptions.length} issued</span></div>
      <div className="panel__body">
        {detail.prescriptions.map((p) => (
          <div key={p.id} className="row" style={{ gap: 10, padding: "9px 0", borderBottom: "1px solid var(--line)" }}>
            <span className="kpi__ic sage" style={{ width: 34, height: 34 }}><Icon name="rx" size={15} /></span>
            <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 13 }}>{p.items.map((it) => it.drug).join(", ")}</div><div className="muted mono" style={{ fontSize: 11 }}>{fmtDateTime(p.issued_at)}</div></div>
            <a className="btn btn--ghost btn--sm" href={api.rxPdfUrl(p.id)} target="_blank" rel="noreferrer"><Icon name="download" size={13} />PDF</a>
          </div>
        ))}
        {a.status !== "cancelled" && (
          <div style={{ marginTop: detail.prescriptions.length ? 14 : 0 }}>
            <div className="flabel" style={{ marginBottom: 8 }}>Write prescription</div>
            {items.map((it, i) => (
              <div key={i} className="rx-item">
                <input className="field" placeholder="Medication" value={it.drug} onChange={(e) => set(i, "drug", e.target.value)} />
                <input className="field" placeholder="Dosage" value={it.dosage} onChange={(e) => set(i, "dosage", e.target.value)} />
                <input className="field" placeholder="Frequency" value={it.frequency} onChange={(e) => set(i, "frequency", e.target.value)} />
                <input className="field" placeholder="Duration" value={it.duration} onChange={(e) => set(i, "duration", e.target.value)} />
                <button className="iconbtn" style={{ width: 32, height: 32 }} onClick={() => setItems((arr) => arr.length > 1 ? arr.filter((_, j) => j !== i) : arr)}><Icon name="x" size={13} /></button>
              </div>
            ))}
            <div className="row" style={{ marginTop: 4 }}>
              <button className="btn btn--ghost btn--sm" onClick={() => setItems((arr) => [...arr, { drug: "", dosage: "", frequency: "", duration: "" }])}><Icon name="plus" size={13} />Add medication</button>
              <div className="spacer" />
              <button className="btn btn--primary btn--sm" disabled={busy} onClick={issue}><Icon name="rx" size={14} />Issue prescription</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
