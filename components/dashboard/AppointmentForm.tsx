"use client";

import { useState } from "react";
import { api, type AppointmentKind, type PatientSummary } from "@/lib/dashboard/api";
import { todayISO } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import SlotPicker from "./SlotPicker";
import { Button, ErrorNote, Field, Input, Select } from "./ui";

export type AppointmentFormPreset = {
  patient?: PatientSummary;
  doctorId?: number;
  followUpOf?: number;
};

/** Book a new appointment (or a follow-up) for an existing or new patient. */
export default function AppointmentForm({ preset, onDone }: { preset?: AppointmentFormPreset; onDone: () => void }) {
  const [patientMode, setPatientMode] = useState<"existing" | "new">("existing");
  const [patient, setPatient] = useState<PatientSummary | null>(preset?.patient ?? null);
  const [search, setSearch] = useState("");
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [doctorId, setDoctorId] = useState<number | null>(preset?.doctorId ?? null);
  const [day, setDay] = useState(todayISO());
  const [start, setStart] = useState<string | null>(null);
  const [kind, setKind] = useState<AppointmentKind>(preset?.followUpOf ? "follow_up" : "consultation");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const doctors = useResource(() => api.listDoctors(), "doctors");
  const matches = useResource(
    () => (search.trim().length >= 2 ? api.listPatients(search) : Promise.resolve([])),
    `search-${search}`,
  );

  async function submit() {
    setError(null);
    if (!doctorId || !start) return setError("Choose a doctor and a free time.");
    if (patientMode === "existing" && !patient) return setError("Choose a patient, or switch to New patient.");
    if (patientMode === "new" && (!newName.trim() || !newPhone.trim())) return setError("Enter the patient's name and phone.");

    setSaving(true);
    try {
      await api.createAppointment({
        doctor_id: doctorId,
        start,
        kind,
        reason,
        follow_up_of: preset?.followUpOf,
        ...(patientMode === "existing"
          ? { patient_id: patient!.id }
          : { patient_name: newName.trim(), patient_phone: newPhone.trim() }),
      });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Patient */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-600">Patient</span>
          {!preset?.patient && (
            <div className="flex rounded-lg bg-slate-100 p-0.5 text-xs">
              {(["existing", "new"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPatientMode(mode)}
                  className={`rounded-md px-2.5 py-1 font-medium ${patientMode === mode ? "bg-white text-slate-900 shadow-sm" : "text-slate-500"}`}
                >
                  {mode === "existing" ? "Existing patient" : "New patient"}
                </button>
              ))}
            </div>
          )}
        </div>

        {patientMode === "existing" ? (
          patient ? (
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
              <span>
                <span className="font-medium text-slate-900">{patient.name}</span>{" "}
                <span className="text-slate-500">· {patient.phone}</span>
              </span>
              {!preset?.patient && (
                <Button size="sm" variant="ghost" onClick={() => setPatient(null)}>
                  Change
                </Button>
              )}
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Input placeholder="Search by name or phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
              {(matches.data ?? []).slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPatient(p)}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-left text-sm hover:border-teal-400"
                >
                  <span className="font-medium text-slate-900">{p.name}</span> <span className="text-slate-500">· {p.phone}</span>
                </button>
              ))}
              {search.trim().length >= 2 && matches.data?.length === 0 && (
                <p className="text-xs text-slate-400">No match. Switch to “New patient” to register them.</p>
              )}
            </div>
          )
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input placeholder="Full name" value={newName} onChange={(e) => setNewName(e.target.value)} />
            <Input placeholder="10-digit mobile" value={newPhone} onChange={(e) => setNewPhone(e.target.value)} />
          </div>
        )}
      </div>

      {/* Doctor + date */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Doctor">
          <Select
            value={doctorId ?? ""}
            onChange={(e) => {
              setDoctorId(e.target.value ? Number(e.target.value) : null);
              setStart(null);
            }}
          >
            <option value="">Choose a doctor…</option>
            {(doctors.data ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.speciality}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Date">
          <Input
            type="date"
            min={todayISO()}
            value={day}
            onChange={(e) => {
              setDay(e.target.value);
              setStart(null);
            }}
          />
        </Field>
      </div>

      <Field label="Free times">
        <SlotPicker doctorId={doctorId} day={day} selected={start} onSelect={setStart} />
      </Field>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[10rem_1fr]">
        <Field label="Type">
          <Select value={kind} onChange={(e) => setKind(e.target.value as AppointmentKind)} disabled={!!preset?.followUpOf}>
            <option value="consultation">Consultation</option>
            <option value="follow_up">Follow-up</option>
          </Select>
        </Field>
        <Field label="Reason (optional)">
          <Input placeholder="e.g. fever, skin rash, review reports" value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
      </div>

      <ErrorNote message={error} />

      <div className="flex justify-end">
        <Button variant="primary" onClick={submit} disabled={saving}>
          {saving ? "Booking…" : "Book appointment"}
        </Button>
      </div>
    </div>
  );
}
