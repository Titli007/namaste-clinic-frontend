// Typed client for the backend's /dashboard API.

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

// ---------- Types (mirror backend/dashboard/schemas.py) ----------
export type AppointmentStatus = "scheduled" | "completed" | "cancelled" | "no_show";
export type AppointmentKind = "consultation" | "follow_up";
export type BookingSource = "dashboard" | "voice";

export type DoctorSummary = { id: number; name: string; speciality: string };
export type PatientSummary = { id: number; name: string; phone: string };

export type ScheduleBlock = {
  weekday: number; // 0 = Monday
  start_time: string; // "HH:MM[:SS]"
  end_time: string;
  slot_minutes: number;
};

export type Leave = { id: number; day: string; reason: string };

export type Doctor = DoctorSummary & {
  phone: string;
  active: boolean;
  schedule: ScheduleBlock[];
  leaves: Leave[];
};

export type Slot = { start: string; end: string };

export type Availability = {
  doctor: DoctorSummary;
  day: string;
  on_leave: boolean;
  working_hours: string[];
  slots: Slot[];
};

export type Patient = PatientSummary & {
  age: number | null;
  gender: string;
  notes: string;
  created_at: string;
  last_visit: string | null;
  next_appointment: string | null;
};

export type Appointment = {
  id: number;
  start: string;
  end: string;
  status: AppointmentStatus;
  kind: AppointmentKind;
  reason: string;
  source: BookingSource;
  follow_up_of: number | null;
  created_at: string;
  patient: PatientSummary;
  doctor: DoctorSummary;
};

export type PatientDetail = Patient & { appointments: Appointment[] };

export type NewAppointment = {
  doctor_id: number;
  start: string;
  patient_id?: number;
  patient_name?: string;
  patient_phone?: string;
  kind?: AppointmentKind;
  reason?: string;
  follow_up_of?: number;
};

// ---------- Requests ----------
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${BACKEND_URL}/dashboard${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new Error("Can't reach the clinic server. Is the backend running?");
  }
  if (response.status === 204) return undefined as T;
  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = body?.detail;
    throw new Error(typeof detail === "string" ? detail : "The request failed. Please check the details.");
  }
  return body as T;
}

function query(params: Record<string, string | number | boolean | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const post = (body: unknown) => ({ method: "POST", body: JSON.stringify(body) });

export const api = {
  // Doctors
  listDoctors: (includeInactive = false) =>
    request<Doctor[]>(`/doctors${query({ include_inactive: includeInactive })}`),
  createDoctor: (data: { name: string; speciality: string; phone?: string }) =>
    request<Doctor>("/doctors", post(data)),
  updateDoctor: (id: number, data: Partial<Pick<Doctor, "name" | "speciality" | "phone" | "active">>) =>
    request<Doctor>(`/doctors/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
  saveSchedule: (id: number, blocks: ScheduleBlock[]) =>
    request<Doctor>(`/doctors/${id}/schedule`, { method: "PUT", body: JSON.stringify(blocks) }),
  addLeave: (id: number, data: { day: string; reason: string }) =>
    request<Leave>(`/doctors/${id}/leaves`, post(data)),
  removeLeave: (id: number, leaveId: number) =>
    request<void>(`/doctors/${id}/leaves/${leaveId}`, { method: "DELETE" }),

  // Availability
  availability: (day: string, doctorId?: number) =>
    request<Availability[]>(`/availability${query({ day, doctor_id: doctorId })}`),

  // Patients
  listPatients: (search = "") => request<Patient[]>(`/patients${query({ search })}`),
  getPatient: (id: number) => request<PatientDetail>(`/patients/${id}`),
  createPatient: (data: { name: string; phone: string; age?: number | null; gender?: string; notes?: string }) =>
    request<Patient>("/patients", post(data)),
  updatePatient: (id: number, data: Partial<Pick<Patient, "name" | "phone" | "age" | "gender" | "notes">>) =>
    request<Patient>(`/patients/${id}`, { method: "PATCH", body: JSON.stringify(data) }),

  // Appointments
  listAppointments: (filters: {
    day?: string;
    date_from?: string;
    date_to?: string;
    doctor_id?: number;
    patient_id?: number;
    status?: AppointmentStatus | "";
  }) => request<Appointment[]>(`/appointments${query(filters)}`),
  createAppointment: (data: NewAppointment) => request<Appointment>("/appointments", post(data)),
  cancelAppointment: (id: number) => request<Appointment>(`/appointments/${id}/cancel`, post({})),
  completeAppointment: (id: number) => request<Appointment>(`/appointments/${id}/complete`, post({})),
  markNoShow: (id: number) => request<Appointment>(`/appointments/${id}/no-show`, post({})),
  rescheduleAppointment: (id: number, start: string, doctorId?: number) =>
    request<Appointment>(`/appointments/${id}/reschedule`, post({ start, doctor_id: doctorId })),
};
