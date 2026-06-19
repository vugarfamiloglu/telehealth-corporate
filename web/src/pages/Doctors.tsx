import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import type { Doctor } from "../types";
import { Avatar, Stars } from "../bits";
import { confirmDialog, Icon, toast } from "../ui";

const SPECIALTIES = ["General Practice", "Cardiology", "Mental Health", "Dermatology", "Physiotherapy", "Pediatrics", "Nutrition"];
const BLANK: Partial<Doctor> = { name: "", specialty: "General Practice", email: "", bio: "", slot_minutes: 30, status: "active" };

export function Doctors() {
  const [rows, setRows] = useState<Doctor[]>([]);
  const [edit, setEdit] = useState<Partial<Doctor> | null>(null);
  const nav = useNavigate();

  const load = () => api.doctors().then(setRows).catch(() => {});
  useEffect(() => { load(); }, []);

  const remove = async (d: Doctor) => {
    const ok = await confirmDialog({ title: `Remove ${d.name}?`, message: "Their past appointments are kept.", confirmText: "Remove", danger: true });
    if (!ok) return;
    await api.deleteDoctor(d.id); toast.success("Doctor removed"); load();
  };
  const toggleStatus = async (d: Doctor) => { await api.updateDoctor(d.id, { status: d.status === "active" ? "off" : "active" }); load(); };
  const save = async () => {
    if (!edit?.name?.trim()) { toast.error("Name is required"); return; }
    try { if (edit.id) await api.updateDoctor(edit.id, edit); else await api.createDoctor(edit); toast.success("Doctor saved"); setEdit(null); load(); }
    catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Doctors</h1><p>Manage the clinical team and their availability</p></div>
        <button className="btn btn--primary" onClick={() => setEdit({ ...BLANK })}><Icon name="plus" size={16} />Add doctor</button>
      </div>

      <div className="doc-grid">
        {rows.map((d, i) => (
          <div key={d.id} className="doc-card" style={{ animationDelay: `${Math.min(i, 8) * 40}ms`, cursor: "pointer" }} onClick={() => nav(`/doctors/${d.id}`)}>
            <div className="row" style={{ gap: 12 }}>
              <Avatar name={d.name} accent={d.accent} size={46} />
              <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{d.name}</div><div className="muted" style={{ fontSize: 12.5 }}>{d.specialty}</div></div>
              <span className={`badge badge--${d.status === "active" ? "completed" : "off"}`} style={{ marginLeft: "auto" }}><span className="dot" />{d.status === "active" ? "On call" : "Off"}</span>
            </div>
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span><Stars rating={d.rating} /> <span className="muted mono" style={{ fontSize: 11 }}>{d.rating.toFixed(1)}</span></span>
              <span className="chip">{d.slot_minutes}m slots</span>
            </div>
            <div className="row" style={{ marginTop: "auto" }} onClick={(e) => e.stopPropagation()}>
              <button className="btn btn--ghost btn--sm" onClick={() => toggleStatus(d)}>{d.status === "active" ? "Set off" : "Set on call"}</button>
              <div className="spacer" />
              <button className="iconbtn" style={{ width: 32, height: 32 }} title="View profile" onClick={() => nav(`/doctors/${d.id}`)}><Icon name="users" size={14} /></button>
              <button className="iconbtn" style={{ width: 32, height: 32 }} onClick={() => remove(d)}><Icon name="trash" size={14} /></button>
            </div>
          </div>
        ))}
      </div>

      {edit && (
        <div className="modal-scrim" onMouseDown={() => setEdit(null)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <h3 className="modal__title">{edit.id ? "Edit doctor" : "Add doctor"}</h3>
            <div style={{ marginTop: 14 }}>
              <div className="fgroup"><label className="flabel">Name</label><input className="field" value={edit.name || ""} autoFocus placeholder="Dr. …" onChange={(e) => setEdit({ ...edit, name: e.target.value })} /></div>
              <div className="frow">
                <div className="fgroup"><label className="flabel">Specialty</label><select className="field" value={edit.specialty} onChange={(e) => setEdit({ ...edit, specialty: e.target.value })}>{SPECIALTIES.map((s) => <option key={s}>{s}</option>)}</select></div>
                <div className="fgroup"><label className="flabel">Slot length (min)</label><input className="field" type="number" value={edit.slot_minutes ?? 30} onChange={(e) => setEdit({ ...edit, slot_minutes: +e.target.value })} /></div>
              </div>
              <div className="fgroup"><label className="flabel">Email</label><input className="field" type="email" value={edit.email || ""} onChange={(e) => setEdit({ ...edit, email: e.target.value })} /></div>
            </div>
            <div className="modal__actions"><button className="btn btn--ghost" onClick={() => setEdit(null)}>Cancel</button><button className="btn btn--primary" onClick={save}>Save doctor</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
