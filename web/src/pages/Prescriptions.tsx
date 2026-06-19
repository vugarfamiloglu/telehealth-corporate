import { useEffect, useState } from "react";
import { api } from "../api";
import { useResizableColumns } from "../table";
import type { Prescription } from "../types";
import { EmptyState, fmtDateTime } from "../bits";
import { Icon } from "../ui";

export function Prescriptions() {
  const [rows, setRows] = useState<Prescription[]>([]);
  const setTable = useResizableColumns("prescriptions");

  useEffect(() => { api.prescriptions().then(setRows).catch(() => {}); }, []);

  return (
    <div>
      <div className="page-head"><div><h1>Prescriptions</h1><p>Every prescription issued through the platform</p></div></div>
      <div className="panel">
        <div className="rtable-wrap">
          <table className="rtable" ref={setTable}>
            <thead><tr><th style={{ width: 160 }}>Patient</th><th style={{ width: 160 }}>Doctor</th><th>Medications</th><th style={{ width: 150 }}>Issued</th><th style={{ width: 90 }}></th></tr></thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id}>
                  <td style={{ fontWeight: 600 }}>{p.employee_name}</td>
                  <td className="muted">{p.doctor_name}</td>
                  <td className="muted">{p.items.map((it) => it.drug).join(", ") || "—"}</td>
                  <td className="muted mono" style={{ fontSize: 12.5 }}>{fmtDateTime(p.issued_at)}</td>
                  <td><a className="btn btn--ghost btn--sm" href={api.rxPdfUrl(p.id)} target="_blank" rel="noreferrer"><Icon name="download" size={13} />PDF</a></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <EmptyState icon="rx" text="No prescriptions yet" />}
        </div>
      </div>
    </div>
  );
}
