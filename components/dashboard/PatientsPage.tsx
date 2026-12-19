"use client";

import { useState } from "react";
import { api, type Patient } from "@/lib/dashboard/api";
import { formatDateTime, formatDay } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import AppointmentForm from "./AppointmentForm";
import AppointmentTable from "./AppointmentTable";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Modal, PageHeader, Select } from "./ui";

export default function PatientsPage() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const patients = useResource(() => api.listPatients(search), `patients-${search}`, 15_000);

  return (
    <>
      <PageHeader
        title="Patients"
        subtitle="Patients are identified by mobile number, the same way the voice receptionist finds them."
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            Add patient
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[24rem_1fr]">
        <Card>
          <Input placeholder="Search name or phone…" value={search} onChange={(e) => setSearch(e.target.value)} />
          <ErrorNote message={patients.error} />
          {patients.loading ? (
            <Loading />
          ) : (patients.data ?? []).length === 0 ? (
            <Empty>No patients found.</Empty>
          ) : (
            <ul className="mt-3 flex flex-col divide-y divide-slate-100">
              {(patients.data ?? []).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(p.id)}
                    className={`w-full rounded-lg px-3 py-3 text-left transition ${selectedId === p.id ? "bg-teal-50/70" : "hover:bg-slate-50"}`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-medium text-slate-900">{p.name}</span>
                      <span className="text-xs text-slate-500">{p.phone}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {p.next_appointment ? `Next: ${formatDateTime(p.next_appointment)}` : "No upcoming visit"}
                    </p>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {selectedId ? (
          <PatientDetailPanel key={selectedId} patientId={selectedId} onChange={patients.reload} />
        ) : (
          <Card>
            <Empty>Select a patient to see their visits.</Empty>
          </Card>
        )}
      </div>

      <Modal open={adding} title="Add patient" onClose={() => setAdding(false)}>
        <PatientForm
          onDone={(patient) => {
            setAdding(false);
            setSelectedId(patient.id);
            patients.reload();
          }}
        />
      </Modal>
    </>
  );
}

function PatientDetailPanel({ patientId, onChange }: { patientId: number; onChange: () => void }) {
  const detail = useResource(() => api.getPatient(patientId), `patient-${patientId}`, 15_000);
  const [booking, setBooking] = useState(false);
  const [editing, setEditing] = useState(false);

  const reload = () => {
    detail.reload();
    onChange();
  };

  if (detail.error) return <ErrorNote message={detail.error} />;
  if (detail.loading || !detail.data) return <Loading />;
  const p = detail.data;

  const facts = [
    { label: "Phone", value: p.phone },
    { label: "Age / gender", value: [p.age ?? "—", p.gender || "—"].join(" / ") },
    { label: "Last visit", value: p.last_visit ? formatDay(p.last_visit) : "—" },
    { label: "Next appointment", value: p.next_appointment ? formatDateTime(p.next_appointment) : "—" },
  ];

  return (
    <div className="flex flex-col gap-6">
      <Card
        title={p.name}
        actions={
          <div className="flex gap-2">
            <Button size="sm" onClick={() => setEditing(true)}>
              Edit
            </Button>
            <Button size="sm" variant="primary" onClick={() => setBooking(true)}>
              Book appointment
            </Button>
          </div>
        }
      >
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs text-slate-500">{f.label}</dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">{f.value}</dd>
            </div>
          ))}
        </dl>
        {p.notes && <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">{p.notes}</p>}
      </Card>

      <Card title="Visits">
        <AppointmentTable appointments={p.appointments} onChange={reload} showPatient={false} emptyText="No visits yet." />
      </Card>

      <Modal open={booking} title={`Book for ${p.name}`} onClose={() => setBooking(false)}>
        <AppointmentForm
          preset={{ patient: { id: p.id, name: p.name, phone: p.phone } }}
          onDone={() => {
            setBooking(false);
            reload();
          }}
        />
      </Modal>
      <Modal open={editing} title="Edit patient" onClose={() => setEditing(false)}>
        <PatientForm
          patient={p}
          onDone={() => {
            setEditing(false);
            reload();
          }}
        />
      </Modal>
    </div>
  );
}

function PatientForm({ patient, onDone }: { patient?: Patient; onDone: (patient: Patient) => void }) {
  const [name, setName] = useState(patient?.name ?? "");
  const [phone, setPhone] = useState(patient?.phone ?? "");
  const [age, setAge] = useState(patient?.age?.toString() ?? "");
  const [gender, setGender] = useState(patient?.gender ?? "");
  const [notes, setNotes] = useState(patient?.notes ?? "");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim() || !phone.trim()) return setError("Name and phone are required.");
    const data = { name: name.trim(), phone, age: age ? Number(age) : null, gender, notes };
    try {
      onDone(patient ? await api.updatePatient(patient.id, data) : await api.createPatient(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Mobile (10 digits)">
          <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Age">
          <Input type="number" min={0} max={130} value={age} onChange={(e) => setAge(e.target.value)} />
        </Field>
        <Field label="Gender">
          <Select value={gender} onChange={(e) => setGender(e.target.value)}>
            <option value="">—</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Select>
        </Field>
      </div>
      <Field label="Notes">
        <Input placeholder="Allergies, conditions…" value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
      <ErrorNote message={error} />
      <div className="flex justify-end">
        <Button variant="primary" onClick={submit}>
          {patient ? "Save" : "Add patient"}
        </Button>
      </div>
    </div>
  );
}
