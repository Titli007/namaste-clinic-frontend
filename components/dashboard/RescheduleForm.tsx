"use client";

import { useState } from "react";
import { api, type Appointment } from "@/lib/dashboard/api";
import { dayOf, formatDateTime, todayISO } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import SlotPicker from "./SlotPicker";
import { Button, ErrorNote, Field, Input, Select } from "./ui";

/** Move an appointment to another free time (optionally another doctor). */
export default function RescheduleForm({ appointment, onDone }: { appointment: Appointment; onDone: () => void }) {
  const [doctorId, setDoctorId] = useState(appointment.doctor.id);
  const [day, setDay] = useState(dayOf(appointment.start) < todayISO() ? todayISO() : dayOf(appointment.start));
  const [start, setStart] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const doctors = useResource(() => api.listDoctors(), "doctors");

  async function submit() {
    if (!start) return setError("Choose a new free time.");
    setSaving(true);
    setError(null);
    try {
      await api.rescheduleAppointment(appointment.id, start, doctorId);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">
        <span className="font-medium text-slate-900">{appointment.patient.name}</span> · currently{" "}
        {formatDateTime(appointment.start)} with {appointment.doctor.name}
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Doctor">
          <Select
            value={doctorId}
            onChange={(e) => {
              setDoctorId(Number(e.target.value));
              setStart(null);
            }}
          >
            {(doctors.data ?? []).map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} — {d.speciality}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="New date">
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
      <ErrorNote message={error} />
      <div className="flex justify-end">
        <Button variant="primary" onClick={submit} disabled={saving}>
          {saving ? "Saving…" : "Reschedule"}
        </Button>
      </div>
    </div>
  );
}
