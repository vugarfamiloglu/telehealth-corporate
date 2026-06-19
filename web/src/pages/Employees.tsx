import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useResizableColumns } from "../table";
import type { Employee } from "../types";
import { Avatar, EmptyState } from "../bits";
import { Icon, toast } from "../ui";

export function Employees() {
  const [rows, setRows] = useState<Employee[]>([]);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", department: "" });
  const nav = useNavigate();
  const setTable = useResizableColumns("employees");

  const load = () => api.employees().then(setRows).catch(() => {});
  useEffect(() => { load(); }, []);

  const save = async () => {
    if (!form.name.trim()) { toast.error("Name is required"); return; }
    try { await api.createEmployee(form); toast.success("Employee added"); setAdding(false); setForm({ name: "", email: "", department: "" }); load(); }
    catch (e) { toast.error((e as Error).message); }
  };

  return (
    <div>
      <div className="page-head">
        <div><h1>Employees</h1><p>Covered staff who can book consultations</p></div>
        <button className="btn btn--primary" onClick={() => setAdding(true)}><Icon name="plus" size={16} />Add employee</button>
      </div>

      <div className="panel">
        <div className="rtable-wrap">
          <table className="rtable" ref={setTable}>
            <thead><tr><th>Name</th><th style={{ width: 180 }}>Department</th><th>Email</th><th style={{ width: 130 }}></th></tr></thead>
            <tbody>
              {rows.map((e) => (
                <tr key={e.id}>
                  <td><div className="row" style={{ gap: 10 }}><Avatar name={e.name} accent={e.accent} size={30} /><span style={{ fontWeight: 600 }}>{e.name}</span></div></td>
                  <td className="muted">{e.department || "—"}</td>
                  <td className="muted mono" style={{ fontSize: 12.5 }}>{e.email || "—"}</td>
                  <td><button className="btn btn--ghost btn--sm" onClick={() => nav(`/history?employee=${e.id}`)}><Icon name="history" size={13} />History</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyState icon="users" text="No employees yet" />}
        </div>
      </div>

      {adding && (
        <div className="modal-scrim" onMouseDown={() => setAdding(false)}>
          <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
            <h3 className="modal__title">Add employee</h3>
            <div style={{ marginTop: 14 }}>
              <div className="fgroup"><label className="flabel">Name</label><input className="field" value={form.name} autoFocus onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div className="frow">
                <div className="fgroup"><label className="flabel">Department</label><input className="field" value={form.department} placeholder="Engineering" onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
                <div className="fgroup"><label className="flabel">Email</label><input className="field" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              </div>
            </div>
            <div className="modal__actions"><button className="btn btn--ghost" onClick={() => setAdding(false)}>Cancel</button><button className="btn btn--primary" onClick={save}>Add employee</button></div>
          </div>
        </div>
      )}
    </div>
  );
}
