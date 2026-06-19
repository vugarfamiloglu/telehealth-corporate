import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import * as cookieLib from "cookie";
import { COOKIE, cookieMaxAge, makeToken, verifyPasscode, verifyToken } from "./auth.js";
import { appointments, doctors, employees, newId, nowIso, prescriptions, settings } from "./db.js";
import { computeMetrics } from "./metrics.js";
import { buildPrescription } from "./pdf.js";
import { attachSignaling, broadcast } from "./signaling.js";
import { log, recent } from "./logbus.js";
import { decrypt, encrypt, mask } from "./vault.js";

const DIST = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "web", "dist");
const ACC = ["sage", "sky", "coral", "violet", "amber", "mint"];

export function createServer() {
  const app = express();
  app.use(express.json({ limit: "512kb" }));
  app.use((req, _res, next) => { req.cookies = cookieLib.parse(req.headers.cookie || ""); next(); });
  const guard = (req, res, next) => verifyToken(req.cookies[COOKIE] || "") ? next() : res.status(401).json({ error: "unauthorized" });

  const docName = (id) => doctors.get(id)?.name || "—";
  const empName = (id) => employees.get(id)?.name || "—";
  const enrich = (a) => a && {
    ...a,
    doctor_name: docName(a.doctor_id), doctor: doctors.get(a.doctor_id) || null,
    employee_name: empName(a.employee_id), employee: employees.get(a.employee_id) || null,
  };

  // ---- auth ----
  app.post("/api/login", (req, res) => {
    if (!verifyPasscode(req.body?.passcode)) { log("warn", "auth", "Rejected login"); return res.status(401).json({ error: "wrong passcode" }); }
    res.cookie(COOKIE, makeToken(), { httpOnly: true, sameSite: "lax", maxAge: cookieMaxAge * 1000 });
    log("info", "auth", "Clinic console opened");
    res.json({ ok: true });
  });
  app.post("/api/logout", (req, res) => { res.clearCookie(COOKIE); res.json({ ok: true }); });
  app.get("/api/session", (req, res) => res.json({ authed: verifyToken(req.cookies[COOKIE] || "") }));

  // ---- dashboard ----
  app.get("/api/dashboard", guard, (_req, res) => {
    const today = new Date().toISOString().slice(0, 10);
    const schedule = appointments.all()
      .filter((a) => a.scheduled_at.slice(0, 10) === today)
      .sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at)).map(enrich);
    const recentConsults = appointments.byStatus("completed").slice(-6).reverse().map(enrich);
    res.json({ metrics: computeMetrics(), schedule, recent: recentConsults });
  });

  // ---- doctors ----
  app.get("/api/doctors", guard, (_req, res) => res.json(doctors.all()));
  app.get("/api/doctors/:id", guard, (req, res) => {
    const d = doctors.get(req.params.id);
    if (!d) return res.status(404).json({ error: "not found" });
    const appts = appointments.all().filter((a) => a.doctor_id === d.id).map(enrich);
    res.json({ doctor: d, appointments: appts });
  });
  app.post("/api/doctors", guard, (req, res) => {
    const b = req.body || {};
    if (!b.name) return res.status(400).json({ error: "name required" });
    const d = {
      id: newId(), name: b.name, specialty: b.specialty || "General Practice", email: b.email || "", bio: b.bio || "",
      status: "active", accent: b.accent || ACC[doctors.count() % ACC.length], rating: 4.8, slot_minutes: parseInt(b.slot_minutes) || 30, created_at: nowIso(),
      phone: b.phone || "", license_no: b.license_no || "", languages: JSON.stringify(b.languages || []),
      years_experience: parseInt(b.years_experience) || 0, about: b.about || "",
      education_json: JSON.stringify(b.education || []), experience_json: JSON.stringify(b.experience || []), photo: b.photo || "",
    };
    doctors.insert(d);
    log("info", "doctor", `Added Dr. ${d.name}`);
    res.json(doctors.get(d.id));
  });
  app.put("/api/doctors/:id", guard, (req, res) => { if (!doctors.get(req.params.id)) return res.status(404).json({ error: "not found" }); doctors.update(req.params.id, req.body || {}); res.json({ ok: true }); });
  app.delete("/api/doctors/:id", guard, (req, res) => { doctors.remove(req.params.id); res.json({ ok: true }); });

  // ---- employees ----
  app.get("/api/employees", guard, (_req, res) => res.json(employees.all()));
  app.post("/api/employees", guard, (req, res) => {
    const b = req.body || {};
    if (!b.name) return res.status(400).json({ error: "name required" });
    const e = { id: newId(), name: b.name, email: b.email || "", department: b.department || "", accent: b.accent || ACC[employees.count() % ACC.length], created_at: nowIso() };
    employees.insert(e);
    log("info", "employee", `Added ${e.name}`);
    res.json(e);
  });

  // ---- slots ----
  app.get("/api/slots", guard, (req, res) => {
    const { doctor, date } = req.query;
    const d = doctors.get(doctor);
    if (!d || !date) return res.json([]);
    const step = d.slot_minutes || 30;
    const out = [];
    for (let m = 9 * 60; m < 17 * 60; m += step) {
      const hh = String(Math.floor(m / 60)).padStart(2, "0");
      const mm = String(m % 60).padStart(2, "0");
      const iso = new Date(`${date}T${hh}:${mm}:00`).toISOString();
      out.push({ time: `${hh}:${mm}`, iso, booked: !!appointments.forDoctorAt(doctor, iso) });
    }
    res.json(out);
  });

  // ---- appointments ----
  app.get("/api/appointments", guard, (req, res) => {
    let rows = appointments.all();
    const { status, doctor } = req.query;
    if (status) rows = rows.filter((a) => a.status === status);
    if (doctor) rows = rows.filter((a) => a.doctor_id === doctor);
    res.json(rows.map(enrich));
  });
  app.get("/api/appointments/:id", guard, (req, res) => {
    const a = appointments.get(req.params.id);
    if (!a) return res.status(404).json({ error: "not found" });
    res.json({ appointment: enrich(a), prescriptions: prescriptions.forAppointment(a.id).map((p) => ({ ...p, items: JSON.parse(p.items_json) })) });
  });
  app.post("/api/appointments", guard, (req, res) => {
    const b = req.body || {};
    if (!b.doctor_id || !b.employee_id || !b.scheduled_at) return res.status(400).json({ error: "doctor, employee, time required" });
    if (appointments.forDoctorAt(b.doctor_id, b.scheduled_at)) return res.status(409).json({ error: "that slot is already booked" });
    const a = { id: newId(), doctor_id: b.doctor_id, employee_id: b.employee_id, scheduled_at: b.scheduled_at, duration_min: parseInt(b.duration_min) || 30, reason: b.reason || "Consultation", status: "scheduled", room_id: newId(), notes: "", created_at: nowIso() };
    appointments.insert(a);
    log("info", "appointment", `Booked ${empName(a.employee_id)} with ${docName(a.doctor_id)}`);
    broadcast("appointment", { id: a.id });
    res.json(enrich(a));
  });
  app.post("/api/appointments/:id/status", guard, (req, res) => {
    const a = appointments.get(req.params.id);
    if (!a) return res.status(404).json({ error: "not found" });
    const status = req.body?.status;
    appointments.setStatus(a.id, status);
    log("info", "appointment", `${empName(a.employee_id)} — ${status}`);
    broadcast("appointment", { id: a.id, status });
    res.json({ ok: true });
  });
  app.put("/api/appointments/:id/notes", guard, (req, res) => { appointments.setNotes(req.params.id, req.body?.notes || ""); res.json({ ok: true }); });
  app.delete("/api/appointments/:id", guard, (req, res) => { appointments.remove(req.params.id); res.json({ ok: true }); });

  // ---- prescriptions ----
  app.get("/api/prescriptions", guard, (_req, res) => {
    res.json(prescriptions.all().map((p) => ({ ...p, items: JSON.parse(p.items_json), doctor_name: docName(p.doctor_id), employee_name: empName(p.employee_id) })));
  });
  app.post("/api/prescriptions", guard, (req, res) => {
    const b = req.body || {};
    const a = appointments.get(b.appointment_id);
    if (!a) return res.status(404).json({ error: "appointment not found" });
    const p = { id: newId(), appointment_id: a.id, doctor_id: a.doctor_id, employee_id: a.employee_id, items_json: JSON.stringify(b.items || []), notes: b.notes || "", issued_at: nowIso() };
    prescriptions.insert(p);
    log("info", "prescription", `Issued for ${empName(a.employee_id)}`);
    res.json({ ...p, items: b.items || [] });
  });
  app.get("/api/prescriptions/:id/pdf", guard, async (req, res) => {
    const p = prescriptions.get(req.params.id);
    if (!p) return res.status(404).json({ error: "not found" });
    const buf = await buildPrescription({
      doctor: doctors.get(p.doctor_id) || { name: "Unknown" }, employee: employees.get(p.employee_id) || { name: "Unknown" },
      appointment: appointments.get(p.appointment_id), items: JSON.parse(p.items_json), notes: p.notes, issued_at: p.issued_at,
    });
    log("info", "export", "Generated prescription PDF");
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="prescription-${p.id}.pdf"`);
    res.send(buf);
  });

  // ---- history ----
  app.get("/api/history", guard, (req, res) => {
    const emp = req.query.employee;
    let rows = appointments.all().filter((a) => a.status === "completed");
    if (emp) rows = rows.filter((a) => a.employee_id === emp);
    res.json(rows.map((a) => ({ ...enrich(a), prescriptions: prescriptions.forAppointment(a.id).length })));
  });

  // ---- logs & settings ----
  app.get("/api/logs", guard, (req, res) => res.json(recent(parseInt(req.query.after || "0", 10))));
  app.get("/api/settings", guard, (_req, res) => {
    const hook = decrypt(settings.get("webhook_enc"));
    res.json({ webhook_configured: !!hook, webhook_masked: mask(hook), clinic: settings.get("clinic", "TeleHealth Corporate Clinic") });
  });
  app.put("/api/settings", guard, (req, res) => {
    if (req.body?.clinic) settings.set("clinic", req.body.clinic);
    if (req.body?.webhook && !req.body.webhook.includes("•")) settings.set("webhook_enc", encrypt(req.body.webhook.trim()));
    log("info", "settings", "Updated clinic settings");
    const hook = decrypt(settings.get("webhook_enc"));
    res.json({ webhook_configured: !!hook, webhook_masked: mask(hook), clinic: settings.get("clinic", "TeleHealth Corporate Clinic") });
  });

  // ---- SPA ----
  app.use(express.static(DIST));
  app.get("*", (_req, res) => res.sendFile(path.join(DIST, "index.html")));

  const server = http.createServer(app);
  attachSignaling(server);
  return server;
}
