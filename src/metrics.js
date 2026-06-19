import { appointments, doctors, employees, prescriptions } from "./db.js";

const dayKey = (iso) => iso.slice(0, 10);

export function computeMetrics() {
  const all = appointments.all();
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);

  const todays = all.filter((a) => dayKey(a.scheduled_at) === today);
  const upcoming = all.filter((a) => a.status === "scheduled" && new Date(a.scheduled_at).getTime() > now);
  const completed = all.filter((a) => a.status === "completed");
  const thisMonth = completed.filter((a) => a.scheduled_at.slice(0, 7) === today.slice(0, 7));

  // 7-day trend
  const trend = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    trend.push({ label: d.toLocaleDateString(undefined, { weekday: "short" }), count: all.filter((a) => dayKey(a.scheduled_at) === key).length });
  }

  // by specialty
  const docMap = Object.fromEntries(doctors.all().map((d) => [d.id, d.specialty || "General"]));
  const bySpec = {};
  for (const a of all) {
    const s = docMap[a.doctor_id] || "General";
    bySpec[s] = (bySpec[s] || 0) + 1;
  }
  const specialties = Object.entries(bySpec).map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);

  return {
    today: todays.length,
    upcoming: upcoming.length,
    completed: completed.length,
    this_month: thisMonth.length,
    doctors_active: doctors.all().filter((d) => d.status === "active").length,
    doctors_total: doctors.count(),
    employees: employees.count(),
    prescriptions: prescriptions.count(),
    cancelled: all.filter((a) => a.status === "cancelled").length,
    trend,
    specialties,
  };
}
