import { appointments, doctors, employees, newId, nowIso, prescriptions } from "./db.js";
import { log } from "./logbus.js";

const DOCTORS = [
  ["Dr. Elena Voss", "General Practice", "sage", 4.9, 30],
  ["Dr. Marcus Reed", "Cardiology", "coral", 4.8, 30],
  ["Dr. Aisha Karim", "Mental Health", "violet", 4.9, 45],
  ["Dr. Henrik Sol", "Dermatology", "amber", 4.7, 20],
  ["Dr. Lena Park", "Physiotherapy", "sky", 4.8, 30],
  ["Dr. Omar Najjar", "General Practice", "mint", 4.6, 30],
];
const EMPLOYEES = [
  ["Aysel Mammadova", "Engineering"], ["Tural Aliyev", "Engineering"], ["Nina Petrova", "Sales"],
  ["David Chen", "Product"], ["Priya Nair", "Finance"], ["Marcus Bauer", "Operations"],
  ["Lena Schulz", "HR"], ["Tom Becker", "Engineering"], ["Sara Yusif", "Sales"],
  ["Omar Farouk", "Marketing"], ["Jack Doyle", "Support"], ["Aysu Mammad", "Design"],
  ["Kanan Babayev", "Engineering"], ["Sevda Rzayeva", "Finance"],
];
const REASONS = ["Follow-up consultation", "Persistent headache", "Annual health check", "Back pain", "Skin rash review", "Stress & sleep", "Cold & flu symptoms", "Blood pressure review", "Medication review", "Knee pain"];
const ACC = ["sage", "sky", "coral", "violet", "amber", "mint"];
const MEDS = [
  { drug: "Amoxicillin 500mg", dosage: "1 capsule", frequency: "3× daily", duration: "7 days" },
  { drug: "Ibuprofen 400mg", dosage: "1 tablet", frequency: "as needed", duration: "5 days" },
  { drug: "Paracetamol 500mg", dosage: "2 tablets", frequency: "every 6h", duration: "5 days" },
  { drug: "Loratadine 10mg", dosage: "1 tablet", frequency: "once daily", duration: "14 days" },
  { drug: "Omeprazole 20mg", dosage: "1 capsule", frequency: "before breakfast", duration: "28 days" },
  { drug: "Atorvastatin 10mg", dosage: "1 tablet", frequency: "at night", duration: "30 days" },
];

const r = (a) => a[Math.floor(Math.random() * a.length)];
const at = (dayOffset, hour, min = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
};

export function runSeed() {
  if (doctors.count() > 0) return;

  const docIds = DOCTORS.map(([name, specialty, accent, rating, slot], i) => {
    const id = newId();
    doctors.insert({ id, name, specialty, email: name.toLowerCase().replace(/[^a-z]/g, ".").replace(/\.+/g, ".") + "@telehealth.corp", bio: `${specialty} specialist for corporate health.`, status: i === 5 ? "off" : "active", accent, rating, slot_minutes: slot, created_at: nowIso() });
    return id;
  });
  const empIds = EMPLOYEES.map(([name, dept], i) => {
    const id = newId();
    employees.insert({ id, name, email: name.toLowerCase().replace(/ /g, ".") + "@company.com", department: dept, accent: ACC[i % ACC.length], created_at: nowIso() });
    return id;
  });

  const slots = [9, 9.5, 10, 11, 13.5, 14, 15, 16];
  let made = 0;
  const plan = [
    // [dayOffset, status]
    [-9, "completed"], [-7, "completed"], [-6, "completed"], [-5, "completed"], [-4, "completed"],
    [-3, "completed"], [-2, "completed"], [-2, "completed"], [-1, "completed"], [-1, "cancelled"],
    [0, "scheduled"], [0, "scheduled"], [0, "scheduled"], [0, "scheduled"], [0, "completed"],
    [1, "scheduled"], [1, "scheduled"], [2, "scheduled"], [2, "scheduled"], [3, "scheduled"],
    [4, "scheduled"], [5, "scheduled"], [6, "scheduled"], [7, "scheduled"],
  ];

  for (const [day, status] of plan) {
    const did = r(docIds);
    const slot = slots[made % slots.length];
    const id = newId();
    appointments.insert({
      id, doctor_id: did, employee_id: r(empIds), scheduled_at: at(day, Math.floor(slot), (slot % 1) * 60),
      duration_min: 30, reason: r(REASONS), status, room_id: newId(),
      notes: status === "completed" ? "Consultation completed. Patient advised rest and hydration." : "",
      created_at: nowIso(),
    });
    if (status === "completed" && Math.random() < 0.7) {
      const items = Math.random() < 0.5 ? [r(MEDS)] : [r(MEDS), r(MEDS)];
      prescriptions.insert({ id: newId(), appointment_id: id, doctor_id: did, employee_id: appointments.get(id).employee_id, items_json: JSON.stringify(items), notes: "Take with food. Return if symptoms persist.", issued_at: at(day, Math.floor(slot) + 1) });
    }
    made++;
  }

  log("info", "seed", `Provisioned ${docIds.length} doctors, ${empIds.length} employees, ${made} appointments, ${prescriptions.count()} prescriptions`);
}
