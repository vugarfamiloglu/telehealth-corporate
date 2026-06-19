import type { AppointmentDetail, Appointment, DashboardData, Doctor, DoctorProfileData, Employee, LogLine, Prescription, SettingsView, Slot } from "./types";

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const opts: RequestInit = { method, credentials: "same-origin" };
  if (body !== undefined) {
    opts.headers = { "Content-Type": "application/json" };
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && data.error) || `${res.status} ${res.statusText}`);
  return data as T;
}

export const api = {
  session: () => req<{ authed: boolean }>("GET", "/api/session"),
  login: (passcode: string) => req<{ ok: boolean }>("POST", "/api/login", { passcode }),
  logout: () => req<{ ok: boolean }>("POST", "/api/logout"),

  dashboard: () => req<DashboardData>("GET", "/api/dashboard"),

  doctors: () => req<Doctor[]>("GET", "/api/doctors"),
  doctor: (id: string) => req<DoctorProfileData>("GET", `/api/doctors/${id}`),
  createDoctor: (d: Record<string, unknown>) => req<Doctor>("POST", "/api/doctors", d),
  updateDoctor: (id: string, d: Record<string, unknown>) => req<{ ok: boolean }>("PUT", `/api/doctors/${id}`, d),
  deleteDoctor: (id: string) => req<{ ok: boolean }>("DELETE", `/api/doctors/${id}`),

  employees: () => req<Employee[]>("GET", "/api/employees"),
  createEmployee: (e: Record<string, unknown>) => req<Employee>("POST", "/api/employees", e),

  slots: (doctor: string, date: string) => req<Slot[]>("GET", `/api/slots?doctor=${doctor}&date=${date}`),

  appointments: (q?: { status?: string; doctor?: string }) => {
    const p = new URLSearchParams(q as Record<string, string>).toString();
    return req<Appointment[]>("GET", `/api/appointments${p ? `?${p}` : ""}`);
  },
  appointment: (id: string) => req<AppointmentDetail>("GET", `/api/appointments/${id}`),
  book: (a: Record<string, unknown>) => req<Appointment>("POST", "/api/appointments", a),
  setStatus: (id: string, status: string) => req<{ ok: boolean }>("POST", `/api/appointments/${id}/status`, { status }),
  setNotes: (id: string, notes: string) => req<{ ok: boolean }>("PUT", `/api/appointments/${id}/notes`, { notes }),
  cancelAppointment: (id: string) => req<{ ok: boolean }>("DELETE", `/api/appointments/${id}`),

  prescriptions: () => req<Prescription[]>("GET", "/api/prescriptions"),
  createPrescription: (p: Record<string, unknown>) => req<Prescription>("POST", "/api/prescriptions", p),
  rxPdfUrl: (id: string) => `/api/prescriptions/${id}/pdf`,

  history: (employee?: string) => req<Appointment[]>("GET", `/api/history${employee ? `?employee=${employee}` : ""}`),

  logs: (after: number) => req<LogLine[]>("GET", `/api/logs?after=${after}`),
  settings: () => req<SettingsView>("GET", "/api/settings"),
  saveSettings: (s: { webhook?: string; clinic?: string }) => req<SettingsView>("PUT", "/api/settings", s),
};
