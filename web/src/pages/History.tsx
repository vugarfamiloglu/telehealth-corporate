import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api";
import type { Appointment, Employee } from "../types";
import { Avatar, EmptyState, fmtDateTime } from "../bits";
import { Icon } from "../ui";

export function History() {
  const [params, setParams] = useSearchParams();
  const employee = params.get("employee") || "";
  const [rows, setRows] = useState<Appointment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const nav = useNavigate();

  useEffect(() => { api.history(employee || undefined).then(setRows).catch(() => {}); }, [employee]);
  useEffect(() => { api.employees().then(setEmployees).catch(() => {}); }, []);

  return (
    <div>
      <div className="page-head">
        <div><h1>Consultation history</h1><p>Completed consultations and their prescriptions</p></div>
        <select className="field" style={{ width: "auto" }} value={employee} onChange={(e) => setParams(e.target.value ? { employee: e.target.value } : {})}>
          <option value="">All employees</option>
          {employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </div>

      <div className="panel"><div className="panel__body stack" style={{ gap: 10 }}>
        {rows.length === 0 ? <EmptyState icon="history" text="No completed consultations" /> : rows.map((a) => (
          <div key={a.id} className="appt-row" style={{ cursor: "pointer" }} onClick={() => nav(`/call/${a.id}`)}>
            <Avatar name={a.employee_name} accent={a.employee?.accent || "sky"} size={36} />
            <div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{a.employee_name}</div><div className="muted" style={{ fontSize: 12.5 }}>{a.doctor_name} · {a.reason}</div></div>
            <span className="muted mono" style={{ fontSize: 12 }}>{fmtDateTime(a.scheduled_at)}</span>
            {(a as Appointment & { prescriptions?: number }).prescriptions ? <span className="chip"><Icon name="rx" size={12} />{(a as Appointment & { prescriptions?: number }).prescriptions} Rx</span> : <Icon name="chevron" size={16} />}
          </div>
        ))}
      </div></div>
    </div>
  );
}
