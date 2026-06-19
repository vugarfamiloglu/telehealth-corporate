import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import type { Doctor, DoctorProfileData, EduItem } from "../types";
import { EmptyState, fmtDateTime, StatusBadge, Stars } from "../bits";
import { Icon, toast } from "../ui";

const TABS = ["overview", "private", "education", "experience", "appointments"] as const;
const TAB_LABEL: Record<string, string> = { overview: "Overview", private: "Private info", education: "Education", experience: "Experience", appointments: "Appointments" };

export function DoctorProfile() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState<DoctorProfileData | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("overview");
  const [edit, setEdit] = useState<Partial<Doctor> | null>(null);

  const load = () => api.doctor(id).then(setData).catch(() => setData(null));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [id]);

  if (!data) return <div className="panel"><EmptyState icon="stethoscope" text="Loading doctor…" /></div>;
  const d = data.doctor;
  const initials = d.name.replace(/^Dr\.?\s*/i, "").split(" ").map((s) => s[0]).slice(0, 2).join("").toUpperCase();

  return (
    <div>
      <div className="row" style={{ marginBottom: 16 }}>
        <button className="btn btn--ghost btn--sm" onClick={() => nav("/doctors")}><Icon name="back" size={15} />Doctors</button>
        <div className="spacer" />
        <button className="btn btn--ghost btn--sm" onClick={() => setEdit({ ...d })}><Icon name="edit" size={14} />Edit profile</button>
        <button className="btn btn--primary btn--sm" onClick={() => nav("/appointments")}><Icon name="calendar" size={14} />Book with {d.name.split(" ")[1] || "doctor"}</button>
      </div>

      <div className="panel" style={{ marginBottom: 18 }}>
        <div className="panel__body">
          <div className="profile-hero">
            <div className="profile-photo" data-accent={d.accent}>{initials}</div>
            <div style={{ flex: 1, minWidth: 240 }}>
              <div className="row" style={{ gap: 12 }}>
                <h1 style={{ fontSize: 26 }}>{d.name}</h1>
                <span className={`badge badge--${d.status === "active" ? "completed" : "off"}`}><span className="dot" />{d.status === "active" ? "On call" : "Off"}</span>
              </div>
              <div className="muted" style={{ fontSize: 14, marginTop: 2 }}>{d.specialty}</div>
              <div className="row" style={{ gap: 8, marginTop: 6 }}><Stars rating={d.rating} /><span className="muted mono" style={{ fontSize: 12 }}>{d.rating.toFixed(1)} rating</span></div>
              <div className="profile-stats">
                <div className="profile-stat"><div className="v">{d.years_experience || "—"}</div><div className="k">Years exp.</div></div>
                <div className="profile-stat"><div className="v">{d.slot_minutes}m</div><div className="k">Slot length</div></div>
                <div className="profile-stat"><div className="v">{d.languages.length || "—"}</div><div className="k">Languages</div></div>
                <div className="profile-stat"><div className="v">{data.appointments.length}</div><div className="k">Appointments</div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>{TAB_LABEL[t]}</button>)}
      </div>

      <div className="panel"><div className="panel__body">
        {tab === "overview" && (
          <div className="stack" style={{ gap: 14 }}>
            <div><div className="info-k">About</div><p style={{ fontSize: 14.5, lineHeight: 1.6, marginTop: 6 }}>{d.about || "No description provided."}</p></div>
            {d.languages.length > 0 && <div><div className="info-k">Languages</div><div className="tag-row">{d.languages.map((l) => <span key={l} className="chip">{l}</span>)}</div></div>}
          </div>
        )}
        {tab === "private" && (
          <div className="info-grid">
            <div><div className="info-k">Email</div><div className="info-v mono">{d.email || "—"}</div></div>
            <div><div className="info-k">Phone</div><div className="info-v mono">{d.phone || "—"}</div></div>
            <div><div className="info-k">License no.</div><div className="info-v mono">{d.license_no || "—"}</div></div>
            <div><div className="info-k">Languages</div><div className="info-v">{d.languages.join(", ") || "—"}</div></div>
            <div><div className="info-k">Availability</div><div className="info-v">{d.status === "active" ? "On call" : "Off"} · {d.slot_minutes}-min slots</div></div>
            <div><div className="info-k">Experience</div><div className="info-v">{d.years_experience} years</div></div>
          </div>
        )}
        {tab === "education" && <Timeline items={d.education} empty="No education listed." />}
        {tab === "experience" && <Timeline items={d.experience} empty="No experience listed." />}
        {tab === "appointments" && (
          data.appointments.length === 0 ? <EmptyState icon="calendar" text="No appointments" /> : (
            <div className="stack" style={{ gap: 10 }}>
              {data.appointments.slice(0, 30).map((a) => (
                <div key={a.id} className="appt-row" style={{ gridTemplateColumns: "1fr auto auto", cursor: "pointer" }} onClick={() => nav(`/call/${a.id}`)}>
                  <div><div style={{ fontWeight: 600 }}>{a.employee_name}</div><div className="muted" style={{ fontSize: 12.5 }}>{a.reason}</div></div>
                  <span className="muted mono" style={{ fontSize: 12 }}>{fmtDateTime(a.scheduled_at)}</span>
                  <StatusBadge status={a.status} />
                </div>
              ))}
            </div>
          )
        )}
      </div></div>

      {edit && <EditModal doctor={edit} onClose={() => setEdit(null)} onDone={() => { setEdit(null); load(); }} />}
    </div>
  );
}

function Timeline({ items, empty }: { items: EduItem[]; empty: string }) {
  if (!items.length) return <EmptyState icon="history" text={empty} />;
  return (
    <div className="timeline">
      {items.map((it, i) => (
        <div key={i} className="tl-item">
          <div className="tl-dot" />
          <div><div className="tl-title">{it.title}</div><div className="tl-org">{it.org}</div><div className="tl-year">{it.year}</div></div>
        </div>
      ))}
    </div>
  );
}

const dump = (items: EduItem[]) => items.map((it) => `${it.title} | ${it.org} | ${it.year}`).join("\n");
const parse = (text: string): EduItem[] => text.split("\n").map((l) => l.split("|").map((s) => s.trim())).filter((p) => p[0]).map((p) => ({ title: p[0] || "", org: p[1] || "", year: p[2] || "" }));

function EditModal({ doctor, onClose, onDone }: { doctor: Partial<Doctor>; onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({
    name: doctor.name || "", specialty: doctor.specialty || "", email: doctor.email || "", phone: doctor.phone || "",
    license_no: doctor.license_no || "", languages: (doctor.languages || []).join(", "), years_experience: doctor.years_experience || 0,
    slot_minutes: doctor.slot_minutes || 30, about: doctor.about || "", education: dump(doctor.education || []), experience: dump(doctor.experience || []),
  });
  const set = (k: string, v: string | number) => setF((p) => ({ ...p, [k]: v }));

  const save = async () => {
    if (!f.name.trim()) { toast.error("Name is required"); return; }
    try {
      await api.updateDoctor(doctor.id!, {
        name: f.name, specialty: f.specialty, email: f.email, phone: f.phone, license_no: f.license_no,
        languages: f.languages.split(",").map((s) => s.trim()).filter(Boolean), years_experience: Number(f.years_experience),
        slot_minutes: Number(f.slot_minutes), about: f.about, education: parse(f.education), experience: parse(f.experience),
      });
      toast.success("Profile updated"); onDone();
    } catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <div className="modal modal--wide" onMouseDown={(e) => e.stopPropagation()}>
        <h3 className="modal__title">Edit doctor profile</h3>
        <div style={{ marginTop: 14 }}>
          <div className="frow">
            <div className="fgroup"><label className="flabel">Name</label><input className="field" value={f.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="fgroup"><label className="flabel">Specialty</label><input className="field" value={f.specialty} onChange={(e) => set("specialty", e.target.value)} /></div>
          </div>
          <div className="frow">
            <div className="fgroup"><label className="flabel">Email</label><input className="field" value={f.email} onChange={(e) => set("email", e.target.value)} /></div>
            <div className="fgroup"><label className="flabel">Phone</label><input className="field" value={f.phone} onChange={(e) => set("phone", e.target.value)} /></div>
          </div>
          <div className="frow">
            <div className="fgroup"><label className="flabel">License no.</label><input className="field" value={f.license_no} onChange={(e) => set("license_no", e.target.value)} /></div>
            <div className="fgroup"><label className="flabel">Languages (comma separated)</label><input className="field" value={f.languages} onChange={(e) => set("languages", e.target.value)} /></div>
          </div>
          <div className="frow">
            <div className="fgroup"><label className="flabel">Years of experience</label><input className="field" type="number" value={f.years_experience} onChange={(e) => set("years_experience", e.target.value)} /></div>
            <div className="fgroup"><label className="flabel">Slot length (min)</label><input className="field" type="number" value={f.slot_minutes} onChange={(e) => set("slot_minutes", e.target.value)} /></div>
          </div>
          <div className="fgroup"><label className="flabel">About</label><textarea className="field" value={f.about} onChange={(e) => set("about", e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Education — one per line: Title | Organisation | Year</label><textarea className="field" value={f.education} placeholder="MD, Medicine | Harvard | 2010" onChange={(e) => set("education", e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Experience — one per line: Title | Organisation | Year</label><textarea className="field" value={f.experience} placeholder="Consultant | TeleHealth | 2021–present" onChange={(e) => set("experience", e.target.value)} /></div>
        </div>
        <div className="modal__actions"><button className="btn btn--ghost" onClick={onClose}>Cancel</button><button className="btn btn--primary" onClick={save}>Save profile</button></div>
      </div>
    </div>
  );
}
