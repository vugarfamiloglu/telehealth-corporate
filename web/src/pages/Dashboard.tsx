import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { TrendBars, SpecialtyDonut, SPEC_COLORS } from "../charts";
import { useLobby } from "../live";
import type { DashboardData } from "../types";
import { Avatar, EmptyState, fmtTime, relDay, StatusBadge } from "../bits";
import { Icon } from "../ui";

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);
  const live = useLobby();
  const nav = useNavigate();

  const load = () => api.dashboard().then(setData).catch(() => {});
  useEffect(() => { load(); }, []);
  useEffect(() => { if (live.rev) load(); }, [live.rev]);

  if (!data) return <div className="kpi-grid">{Array.from({ length: 5 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 78, borderRadius: 14, background: "var(--surface-3)" }} />)}</div>;
  const m = data.metrics;

  const kpis = [
    { k: "Today", v: m.today, sub: "appointments", ic: "calendar", tone: "sage" },
    { k: "Upcoming", v: m.upcoming, sub: "scheduled", ic: "clock", tone: "sky" },
    { k: "Completed", v: m.completed, sub: `${m.this_month} this month`, ic: "check", tone: "violet" },
    { k: "Doctors", v: `${m.doctors_active}`, sub: `of ${m.doctors_total} on call`, ic: "stethoscope", tone: "coral" },
    { k: "Employees", v: m.employees, sub: "covered", ic: "users", tone: "amber" },
  ];

  return (
    <div>
      <div className="page-head">
        <div><h1>Clinic overview</h1><p>Corporate telemedicine — faster care, less downtime, healthier teams.</p></div>
        <button className="btn btn--primary" onClick={() => nav("/appointments")}><Icon name="plus" size={16} />Book appointment</button>
      </div>

      {/* value props */}
      <div className="panel" style={{ marginBottom: 18, background: "linear-gradient(120deg, var(--sage-soft), transparent)" }}>
        <div className="panel__body row wrap" style={{ gap: 28 }}>
          <div className="row" style={{ gap: 10 }}><span className="kpi__ic sage"><Icon name="heart" size={18} /></span><div><div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18 }}>3× faster</div><div className="muted" style={{ fontSize: 12.5 }}>access to care</div></div></div>
          <div className="row" style={{ gap: 10 }}><span className="kpi__ic violet"><Icon name="history" size={18} /></span><div><div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18 }}>−30% downtime</div><div className="muted" style={{ fontSize: 12.5 }}>fewer lost work hours</div></div></div>
          <div className="row" style={{ gap: 10 }}><span className="kpi__ic amber"><Icon name="users" size={18} /></span><div><div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18 }}>Higher retention</div><div className="muted" style={{ fontSize: 12.5 }}>a benefit employees value</div></div></div>
        </div>
      </div>

      <div className="kpi-grid">
        {kpis.map((c, i) => (
          <div key={c.k} className="kpi" style={{ animationDelay: `${i * 55}ms` }}>
            <div className={`kpi__ic ${c.tone}`}><Icon name={c.ic} size={20} /></div>
            <div><div className="kpi__k">{c.k}</div><div className="kpi__v">{c.v} <small>{c.sub}</small></div></div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 18 }}>
        <div className="panel">
          <div className="panel__head"><h3>Consultations</h3><span className="sub">Last 7 days</span></div>
          <div className="panel__body"><TrendBars data={m.trend} /></div>
        </div>
        <div className="panel">
          <div className="panel__head"><h3>By specialty</h3><span className="sub">{m.specialties.length} areas</span></div>
          <div className="panel__body">
            <SpecialtyDonut data={m.specialties} />
            <div className="row wrap" style={{ justifyContent: "center", gap: 12, marginTop: 6 }}>
              {m.specialties.slice(0, 6).map((s, i) => <span key={s.label} className="chip"><span className="dot" style={{ width: 7, height: 7, borderRadius: 7, background: `var(${SPEC_COLORS[i % SPEC_COLORS.length]})`, display: "inline-block" }} />{s.label}</span>)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="panel">
          <div className="panel__head"><h3>Today's schedule</h3><span className="sub">{data.schedule.length} appointments</span></div>
          <div className="panel__body stack" style={{ gap: 10 }}>
            {data.schedule.length === 0 ? <EmptyState text="Nothing scheduled today" /> : data.schedule.map((a) => (
              <div key={a.id} className="appt-row">
                <div className="appt-time">{fmtTime(a.scheduled_at)}<small>{a.duration_min}m</small></div>
                <div className="row" style={{ gap: 10, minWidth: 0 }}><Avatar name={a.employee_name} accent={a.employee?.accent || "sky"} size={34} /><div style={{ minWidth: 0 }}><div style={{ fontWeight: 600 }}>{a.employee_name}</div><div className="muted" style={{ fontSize: 12 }}>{a.doctor_name} · {a.reason}</div></div></div>
                <StatusBadge status={a.status} />
                {(a.status === "scheduled" || a.status === "in_call") && <button className="btn btn--primary btn--sm" onClick={() => nav(`/call/${a.id}`)}><Icon name="video" size={14} />Join</button>}
              </div>
            ))}
          </div>
        </div>
        <div className="panel">
          <div className="panel__head"><h3>Recent consultations</h3><span className="sub">Completed</span></div>
          <div className="panel__body stack" style={{ gap: 10 }}>
            {data.recent.length === 0 ? <EmptyState icon="history" text="No consultations yet" /> : data.recent.map((a) => (
              <div key={a.id} className="row" style={{ gap: 12, padding: "9px 0", borderBottom: "1px solid var(--line)" }}>
                <Avatar name={a.employee_name} accent={a.employee?.accent || "sky"} size={32} />
                <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 600, fontSize: 13.5 }}>{a.employee_name}</div><div className="muted" style={{ fontSize: 12 }}>{a.doctor_name} · {relDay(a.scheduled_at)}</div></div>
                <span className="chip">{a.reason}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
