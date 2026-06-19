import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useLobby } from "../live";
import { useResizableColumns } from "../table";
import type { Appointment, Doctor, Employee, Slot } from "../types";
import { Avatar, EmptyState, fmtTime, relDay, StatusBadge } from "../bits";
import { Icon, toast } from "../ui";

const FILTERS = ["all", "scheduled", "completed", "cancelled"];

export function Appointments() {
  const [rows, setRows] = useState<Appointment[]>([]);
  const [filter, setFilter] = useState("all");
  const [showBook, setShowBook] = useState(false);
  const live = useLobby();
  const nav = useNavigate();
  const setTable = useResizableColumns("appointments");

  const load = () => api.appointments(filter === "all" ? undefined : { status: filter }).then(setRows).catch(() => {});
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [filter]);
  useEffect(() => { if (live.rev) load(); /* eslint-disable-next-line */ }, [live.rev]);

  return (
    <div>
      <div className="page-head">
        <div><h1>Appointments</h1><p>Book and run online consultations for employees</p></div>
        <button className="btn btn--primary" onClick={() => setShowBook(true)}><Icon name="plus" size={16} />Book appointment</button>
      </div>

      <div className="row wrap" style={{ marginBottom: 16, gap: 8 }}>
        {FILTERS.map((f) => <button key={f} className={`btn btn--sm ${filter === f ? "btn--primary" : "btn--ghost"}`} onClick={() => setFilter(f)}>{f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}</button>)}
      </div>

      <div className="panel">
        <div className="rtable-wrap">
          <table className="rtable" ref={setTable}>
            <thead><tr><th style={{ width: 150 }}>When</th><th>Patient</th><th style={{ width: 170 }}>Doctor</th><th style={{ width: 150 }}>Reason</th><th style={{ width: 120 }}>Status</th><th style={{ width: 100 }}></th></tr></thead>
            <tbody>
              {rows.map((a) => (
                <tr key={a.id} className="clickable" onClick={() => nav(`/call/${a.id}`)}>
                  <td><span className="mono" style={{ fontWeight: 600 }}>{fmtTime(a.scheduled_at)}</span> <span className="muted" style={{ fontSize: 12 }}>{relDay(a.scheduled_at)}</span></td>
                  <td><div className="row" style={{ gap: 8 }}><Avatar name={a.employee_name} accent={a.employee?.accent || "sky"} size={28} /><span style={{ fontWeight: 600 }}>{a.employee_name}</span></div></td>
                  <td className="muted">{a.doctor_name}</td>
                  <td className="muted">{a.reason}</td>
                  <td><StatusBadge status={a.status} /></td>
                  <td>{(a.status === "scheduled" || a.status === "in_call") ? <button className="btn btn--primary btn--sm" onClick={(e) => { e.stopPropagation(); nav(`/call/${a.id}`); }}><Icon name="video" size={13} />Join</button> : <Icon name="chevron" size={16} />}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyState text="No appointments here" />}
        </div>
      </div>

      {showBook && <BookModal onClose={() => setShowBook(false)} onDone={() => { setShowBook(false); load(); }} />}
    </div>
  );
}

function BookModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [doctor, setDoctor] = useState("");
  const [employee, setEmployee] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [picked, setPicked] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.doctors().then((d) => { const active = d.filter((x) => x.status === "active"); setDoctors(active); if (active[0]) setDoctor(active[0].id); }).catch(() => {});
    api.employees().then((e) => { setEmployees(e); if (e[0]) setEmployee(e[0].id); }).catch(() => {});
  }, []);
  useEffect(() => { if (doctor && date) { setPicked(""); api.slots(doctor, date).then(setSlots).catch(() => setSlots([])); } }, [doctor, date]);

  const submit = async () => {
    if (!doctor || !employee || !picked) { toast.error("Pick a doctor, employee, and slot"); return; }
    setBusy(true);
    try { await api.book({ doctor_id: doctor, employee_id: employee, scheduled_at: picked, reason: reason || "Consultation" }); toast.success("Appointment booked"); onDone(); }
    catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
  };

  return (
    <div className="modal-scrim" onMouseDown={onClose}>
      <div className="modal modal--wide" onMouseDown={(e) => e.stopPropagation()}>
        <h3 className="modal__title">Book appointment</h3>
        <p className="modal__msg">Pick a doctor and an open time slot for an employee consultation.</p>
        <div className="frow">
          <div className="fgroup"><label className="flabel">Doctor</label><select className="field" value={doctor} onChange={(e) => setDoctor(e.target.value)}>{doctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.specialty}</option>)}</select></div>
          <div className="fgroup"><label className="flabel">Employee</label><select className="field" value={employee} onChange={(e) => setEmployee(e.target.value)}>{employees.map((e) => <option key={e.id} value={e.id}>{e.name} · {e.department}</option>)}</select></div>
        </div>
        <div className="frow">
          <div className="fgroup"><label className="flabel">Date</label><input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div className="fgroup"><label className="flabel">Reason</label><input className="field" value={reason} placeholder="e.g. Follow-up" onChange={(e) => setReason(e.target.value)} /></div>
        </div>
        <div className="fgroup">
          <label className="flabel">Available slots</label>
          {slots.length === 0 ? <div className="muted" style={{ fontSize: 13 }}>No slots — pick a doctor and date.</div> : (
            <div className="slot-grid">
              {slots.map((s) => <button key={s.iso} type="button" disabled={s.booked} className={`slot ${s.booked ? "booked" : ""} ${picked === s.iso ? "sel" : ""}`} onClick={() => setPicked(s.iso)}>{s.time}</button>)}
            </div>
          )}
        </div>
        <div className="modal__actions"><button className="btn btn--ghost" onClick={onClose}>Cancel</button><button className="btn btn--primary" disabled={busy} onClick={submit}>{busy ? "Booking…" : "Book appointment"}</button></div>
      </div>
    </div>
  );
}
