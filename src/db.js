import crypto from "node:crypto";
import Database from "better-sqlite3";
import { config } from "./config.js";

export const db = new Database(config.dbPath);
db.pragma("journal_mode = WAL");

export const newId = () => crypto.randomBytes(6).toString("hex");
export const nowIso = () => new Date().toISOString();

function createSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS doctors (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, specialty TEXT, email TEXT, bio TEXT,
      status TEXT DEFAULT 'active', accent TEXT DEFAULT 'sage', rating REAL DEFAULT 4.8,
      slot_minutes INTEGER DEFAULT 30, created_at TEXT,
      phone TEXT DEFAULT '', license_no TEXT DEFAULT '', languages TEXT DEFAULT '[]',
      years_experience INTEGER DEFAULT 0, about TEXT DEFAULT '',
      education_json TEXT DEFAULT '[]', experience_json TEXT DEFAULT '[]', photo TEXT DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS employees (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT, department TEXT,
      accent TEXT DEFAULT 'sky', created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS appointments (
      id TEXT PRIMARY KEY, doctor_id TEXT, employee_id TEXT, scheduled_at TEXT,
      duration_min INTEGER DEFAULT 30, reason TEXT, status TEXT DEFAULT 'scheduled',
      room_id TEXT, notes TEXT DEFAULT '', created_at TEXT
    );
    CREATE TABLE IF NOT EXISTS prescriptions (
      id TEXT PRIMARY KEY, appointment_id TEXT, doctor_id TEXT, employee_id TEXT,
      items_json TEXT DEFAULT '[]', notes TEXT DEFAULT '', issued_at TEXT
    );
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT);
  `);
}
createSchema();

// Backwards-compatible migration: add doctor-profile columns to existing DBs.
function migrate() {
  const cols = { phone: "TEXT DEFAULT ''", license_no: "TEXT DEFAULT ''", languages: "TEXT DEFAULT '[]'", years_experience: "INTEGER DEFAULT 0", about: "TEXT DEFAULT ''", education_json: "TEXT DEFAULT '[]'", experience_json: "TEXT DEFAULT '[]'", photo: "TEXT DEFAULT ''" };
  const have = new Set(db.prepare("PRAGMA table_info(doctors)").all().map((c) => c.name));
  for (const [name, type] of Object.entries(cols)) {
    if (!have.has(name)) db.exec(`ALTER TABLE doctors ADD COLUMN ${name} ${type}`);
  }
}
migrate();

export const initDb = () => { createSchema(); migrate(); };

// ---- doctors ----
const docJson = (d) => d && {
  ...d, status: d.status, languages: JSON.parse(d.languages || "[]"),
  education: JSON.parse(d.education_json || "[]"), experience: JSON.parse(d.experience_json || "[]"),
};
export const doctors = {
  all: () => db.prepare("SELECT * FROM doctors ORDER BY name").all().map(docJson),
  get: (id) => docJson(db.prepare("SELECT * FROM doctors WHERE id=?").get(id)),
  insert: (d) => db.prepare(`INSERT INTO doctors (id,name,specialty,email,bio,status,accent,rating,slot_minutes,created_at,phone,license_no,languages,years_experience,about,education_json,experience_json,photo)
    VALUES (@id,@name,@specialty,@email,@bio,@status,@accent,@rating,@slot_minutes,@created_at,@phone,@license_no,@languages,@years_experience,@about,@education_json,@experience_json,@photo)`).run({
      phone: "", license_no: "", languages: "[]", years_experience: 0, about: "", education_json: "[]", experience_json: "[]", photo: "", ...d,
    }),
  update: (id, f) => {
    const cur = db.prepare("SELECT * FROM doctors WHERE id=?").get(id); if (!cur) return;
    const pick = (k, def) => (f[k] !== undefined ? f[k] : (cur[k] ?? def));
    db.prepare(`UPDATE doctors SET name=@name,specialty=@specialty,email=@email,bio=@bio,status=@status,slot_minutes=@slot_minutes,
      phone=@phone,license_no=@license_no,languages=@languages,years_experience=@years_experience,about=@about,education_json=@education_json,experience_json=@experience_json,photo=@photo WHERE id=@id`).run({
      id, name: pick("name"), specialty: pick("specialty"), email: pick("email"), bio: pick("bio"), status: pick("status"), slot_minutes: pick("slot_minutes", 30),
      phone: pick("phone", ""), license_no: pick("license_no", ""),
      languages: f.languages !== undefined ? JSON.stringify(f.languages) : (cur.languages || "[]"),
      years_experience: pick("years_experience", 0), about: pick("about", ""),
      education_json: f.education !== undefined ? JSON.stringify(f.education) : (cur.education_json || "[]"),
      experience_json: f.experience !== undefined ? JSON.stringify(f.experience) : (cur.experience_json || "[]"),
      photo: pick("photo", ""),
    });
  },
  remove: (id) => db.prepare("DELETE FROM doctors WHERE id=?").run(id),
  count: () => db.prepare("SELECT COUNT(*) c FROM doctors").get().c,
};

// ---- employees ----
export const employees = {
  all: () => db.prepare("SELECT * FROM employees ORDER BY name").all(),
  get: (id) => db.prepare("SELECT * FROM employees WHERE id=?").get(id),
  insert: (e) => db.prepare("INSERT INTO employees (id,name,email,department,accent,created_at) VALUES (@id,@name,@email,@department,@accent,@created_at)").run(e),
  count: () => db.prepare("SELECT COUNT(*) c FROM employees").get().c,
};

// ---- appointments ----
export const appointments = {
  all: () => db.prepare("SELECT * FROM appointments ORDER BY scheduled_at DESC").all(),
  get: (id) => db.prepare("SELECT * FROM appointments WHERE id=?").get(id),
  byStatus: (s) => db.prepare("SELECT * FROM appointments WHERE status=? ORDER BY scheduled_at").all(s),
  forDoctorAt: (doctorId, at) => db.prepare("SELECT * FROM appointments WHERE doctor_id=? AND scheduled_at=? AND status IN ('scheduled','in_call')").get(doctorId, at),
  insert: (a) => db.prepare("INSERT INTO appointments (id,doctor_id,employee_id,scheduled_at,duration_min,reason,status,room_id,notes,created_at) VALUES (@id,@doctor_id,@employee_id,@scheduled_at,@duration_min,@reason,@status,@room_id,@notes,@created_at)").run(a),
  setStatus: (id, status) => db.prepare("UPDATE appointments SET status=? WHERE id=?").run(status, id),
  setNotes: (id, notes) => db.prepare("UPDATE appointments SET notes=? WHERE id=?").run(notes, id),
  remove: (id) => db.prepare("DELETE FROM appointments WHERE id=?").run(id),
};

// ---- prescriptions ----
export const prescriptions = {
  all: () => db.prepare("SELECT * FROM prescriptions ORDER BY issued_at DESC").all(),
  get: (id) => db.prepare("SELECT * FROM prescriptions WHERE id=?").get(id),
  forAppointment: (aid) => db.prepare("SELECT * FROM prescriptions WHERE appointment_id=? ORDER BY issued_at DESC").all(aid),
  forEmployee: (eid) => db.prepare("SELECT * FROM prescriptions WHERE employee_id=? ORDER BY issued_at DESC").all(eid),
  insert: (p) => db.prepare("INSERT INTO prescriptions (id,appointment_id,doctor_id,employee_id,items_json,notes,issued_at) VALUES (@id,@appointment_id,@doctor_id,@employee_id,@items_json,@notes,@issued_at)").run(p),
  count: () => db.prepare("SELECT COUNT(*) c FROM prescriptions").get().c,
};

// ---- settings ----
export const settings = {
  get: (key, def = "") => {
    const r = db.prepare("SELECT value FROM settings WHERE key=?").get(key);
    return r ? r.value : def;
  },
  set: (key, value) => db.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=?").run(key, value, value),
};
