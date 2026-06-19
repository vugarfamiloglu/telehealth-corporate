import { appointments, doctors, employees, newId, nowIso, prescriptions } from "./db.js";
import { log } from "./logbus.js";

const DOCTORS = [
  { name: "Dr. Elena Voss", specialty: "General Practice", accent: "sage", rating: 4.9, slot: 30, years: 14, phone: "+49 30 1234 5678", license: "GMC-7741203", languages: ["English", "German"],
    about: "Family-medicine physician focused on preventive corporate health, chronic-condition management, and rapid triage. Believes in clear, unhurried consultations.",
    education: [{ title: "MD, Medicine", org: "Charité — Universitätsmedizin Berlin", year: "2008" }, { title: "Residency, Family Medicine", org: "Vivantes Klinikum", year: "2012" }],
    experience: [{ title: "Lead GP", org: "TeleHealth Corporate", year: "2021–present" }, { title: "General Practitioner", org: "Berlin Mitte Clinic", year: "2013–2021" }] },
  { name: "Dr. Marcus Reed", specialty: "Cardiology", accent: "coral", rating: 4.8, slot: 30, years: 18, phone: "+44 20 7946 0102", license: "GMC-5582910", languages: ["English"],
    about: "Consultant cardiologist with a focus on workplace cardiovascular risk, hypertension, and remote monitoring of at-risk employees.",
    education: [{ title: "MBBS", org: "King's College London", year: "2004" }, { title: "Fellowship, Cardiology", org: "Royal Brompton Hospital", year: "2011" }],
    experience: [{ title: "Consultant Cardiologist", org: "TeleHealth Corporate", year: "2020–present" }, { title: "Cardiology Registrar", org: "St Thomas' Hospital", year: "2012–2020" }] },
  { name: "Dr. Aisha Karim", specialty: "Mental Health", accent: "violet", rating: 4.9, slot: 45, years: 11, phone: "+1 415 555 0173", license: "CA-MH-44820", languages: ["English", "Urdu"],
    about: "Clinical psychologist supporting employee wellbeing, burnout prevention, stress, and sleep. Longer 45-minute slots for therapeutic depth.",
    education: [{ title: "PhD, Clinical Psychology", org: "Stanford University", year: "2013" }, { title: "BSc, Psychology", org: "UC Berkeley", year: "2009" }],
    experience: [{ title: "Wellbeing Lead", org: "TeleHealth Corporate", year: "2022–present" }, { title: "Clinical Psychologist", org: "Bay Area Wellness", year: "2014–2022" }] },
  { name: "Dr. Henrik Sol", specialty: "Dermatology", accent: "amber", rating: 4.7, slot: 20, years: 9, phone: "+46 8 123 456", license: "SE-DERM-3391", languages: ["English", "Swedish"],
    about: "Dermatologist handling fast skin-condition reviews, rashes, and follow-ups. Efficient 20-minute teledermatology slots.",
    education: [{ title: "MD", org: "Karolinska Institutet", year: "2011" }, { title: "Specialty, Dermatology", org: "Karolinska University Hospital", year: "2016" }],
    experience: [{ title: "Teledermatologist", org: "TeleHealth Corporate", year: "2023–present" }, { title: "Dermatologist", org: "Stockholm Skin Clinic", year: "2016–2023" }] },
  { name: "Dr. Lena Park", specialty: "Physiotherapy", accent: "sky", rating: 4.8, slot: 30, years: 12, phone: "+82 2 555 0190", license: "KR-PT-88102", languages: ["English", "Korean"],
    about: "Musculoskeletal physiotherapist focused on desk-work injuries, back and neck pain, and ergonomic guidance for remote teams.",
    education: [{ title: "DPT, Physiotherapy", org: "Yonsei University", year: "2012" }],
    experience: [{ title: "Corporate Physiotherapist", org: "TeleHealth Corporate", year: "2021–present" }, { title: "Physiotherapist", org: "Seoul Sports Medicine", year: "2013–2021" }] },
  { name: "Dr. Omar Najjar", specialty: "General Practice", accent: "mint", rating: 4.6, slot: 30, years: 7, phone: "+971 4 555 0144", license: "AE-GP-22019", languages: ["English", "Arabic"],
    about: "General practitioner covering everyday illness, prescriptions, and referrals. Currently off-call.",
    education: [{ title: "MBBS", org: "United Arab Emirates University", year: "2016" }],
    experience: [{ title: "General Practitioner", org: "TeleHealth Corporate", year: "2022–present" }] },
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

  const docIds = DOCTORS.map((d, i) => {
    const id = newId();
    doctors.insert({
      id, name: d.name, specialty: d.specialty, email: d.name.toLowerCase().replace(/[^a-z]/g, ".").replace(/\.+/g, ".") + "@telehealth.corp",
      bio: `${d.specialty} specialist for corporate health.`, status: i === 5 ? "off" : "active", accent: d.accent, rating: d.rating, slot_minutes: d.slot, created_at: nowIso(),
      phone: d.phone, license_no: d.license, languages: JSON.stringify(d.languages), years_experience: d.years, about: d.about,
      education_json: JSON.stringify(d.education), experience_json: JSON.stringify(d.experience),
    });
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
