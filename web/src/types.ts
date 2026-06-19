export interface EduItem {
  title: string;
  org: string;
  year: string;
}

export interface Doctor {
  id: string;
  name: string;
  specialty: string;
  email: string;
  bio: string;
  status: string;
  accent: string;
  rating: number;
  slot_minutes: number;
  phone: string;
  license_no: string;
  languages: string[];
  years_experience: number;
  about: string;
  education: EduItem[];
  experience: EduItem[];
  photo: string;
}

export interface DoctorProfileData {
  doctor: Doctor;
  appointments: Appointment[];
}

export interface Employee {
  id: string;
  name: string;
  email: string;
  department: string;
  accent: string;
}

export type ApptStatus = "scheduled" | "in_call" | "completed" | "cancelled" | "no_show";

export interface Appointment {
  id: string;
  doctor_id: string;
  employee_id: string;
  scheduled_at: string;
  duration_min: number;
  reason: string;
  status: ApptStatus;
  room_id: string;
  notes: string;
  doctor_name: string;
  employee_name: string;
  doctor: Doctor | null;
  employee: Employee | null;
}

export interface RxItem {
  drug: string;
  dosage: string;
  frequency: string;
  duration: string;
}

export interface Prescription {
  id: string;
  appointment_id: string;
  doctor_id: string;
  employee_id: string;
  items: RxItem[];
  notes: string;
  issued_at: string;
  doctor_name?: string;
  employee_name?: string;
}

export interface Slot {
  time: string;
  iso: string;
  booked: boolean;
}

export interface TrendPoint { label: string; count: number; }
export interface SpecialtyCount { label: string; count: number; }

export interface Metrics {
  today: number;
  upcoming: number;
  completed: number;
  this_month: number;
  doctors_active: number;
  doctors_total: number;
  employees: number;
  prescriptions: number;
  cancelled: number;
  trend: TrendPoint[];
  specialties: SpecialtyCount[];
}

export interface DashboardData {
  metrics: Metrics;
  schedule: Appointment[];
  recent: Appointment[];
}

export interface AppointmentDetail {
  appointment: Appointment;
  prescriptions: Prescription[];
}

export interface SettingsView {
  webhook_configured: boolean;
  webhook_masked: string;
  clinic: string;
}

export interface LogLine {
  id: number;
  ts: number;
  level: string;
  scope: string;
  message: string;
}
