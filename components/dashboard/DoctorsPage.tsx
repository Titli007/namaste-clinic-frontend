"use client";

import { useState } from "react";
import { api, type Doctor } from "@/lib/dashboard/api";
import { todayISO } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import LeaveManager from "./LeaveManager";
import ScheduleEditor from "./ScheduleEditor";
import SlotPicker from "./SlotPicker";
import { Button, Card, Empty, ErrorNote, Field, Input, Loading, Modal, PageHeader } from "./ui";

export default function DoctorsPage() {
  const doctors = useResource(() => api.listDoctors(true), "doctors");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);

  const list = doctors.data ?? [];
  const selected = list.find((d) => d.id === selectedId) ?? list[0] ?? null;

  return (
    <>
      <PageHeader
        title="Doctors"
        subtitle="Weekly hours, leave days and live availability. The voice receptionist books from these."
        actions={
          <Button variant="primary" onClick={() => setAdding(true)}>
            Add doctor
          </Button>
        }
      />
      <ErrorNote message={doctors.error} />

      {doctors.loading ? (
        <Loading />
      ) : list.length === 0 ? (
        <Empty>No doctors yet.</Empty>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_1fr]">
          <ul className="flex flex-col gap-2">
            {list.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  onClick={() => setSelectedId(d.id)}
                  className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                    selected?.id === d.id ? "border-teal-500 bg-teal-50/60" : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <p className="text-sm font-medium text-slate-900">
                    {d.name}
                    {!d.active && <span className="ml-2 text-xs font-normal text-slate-400">inactive</span>}
                  </p>
                  <p className="text-xs text-slate-500">{d.speciality}</p>
                </button>
              </li>
            ))}
          </ul>

          {selected && <DoctorDetail key={selected.id} doctor={selected} onChange={doctors.reload} />}
        </div>
      )}

      <Modal open={adding} title="Add doctor" onClose={() => setAdding(false)}>
        <NewDoctorForm
          onDone={(doctor) => {
            setAdding(false);
            setSelectedId(doctor.id);
            doctors.reload();
          }}
        />
      </Modal>
    </>
  );
}

function DoctorDetail({ doctor, onChange }: { doctor: Doctor; onChange: () => void }) {
  const [name, setName] = useState(doctor.name);
  const [speciality, setSpeciality] = useState(doctor.speciality);
  const [phone, setPhone] = useState(doctor.phone);
  const [previewDay, setPreviewDay] = useState(todayISO);
  const [error, setError] = useState<string | null>(null);

  async function saveDetails(change: Partial<Doctor>) {
    setError(null);
    try {
      await api.updateDoctor(doctor.id, change);
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Card
        title="Details"
        actions={
          <Button size="sm" variant={doctor.active ? "danger" : "secondary"} onClick={() => saveDetails({ active: !doctor.active })}>
            {doctor.active ? "Mark inactive" : "Mark active"}
          </Button>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Speciality">
            <Input value={speciality} onChange={(e) => setSpeciality(e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </Field>
        </div>
        <ErrorNote message={error} />
        <div className="mt-3 flex justify-end">
          <Button size="sm" variant="primary" onClick={() => saveDetails({ name, speciality, phone })}>
            Save details
          </Button>
        </div>
      </Card>

      <Card title="Weekly hours">
        <ScheduleEditor doctor={doctor} onSaved={onChange} />
      </Card>

      <Card title="Leave days">
        <LeaveManager doctor={doctor} onChange={onChange} />
      </Card>

      <Card
        title="Availability"
        actions={<Input type="date" className="w-auto" value={previewDay} onChange={(e) => setPreviewDay(e.target.value)} aria-label="Day" />}
      >
        {/* key: refresh when the schedule or leave changes */}
        <SlotPicker key={JSON.stringify([doctor.schedule, doctor.leaves])} doctorId={doctor.id} day={previewDay} />
      </Card>
    </div>
  );
}

function NewDoctorForm({ onDone }: { onDone: (doctor: Doctor) => void }) {
  const [name, setName] = useState("");
  const [speciality, setSpeciality] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!name.trim() || !speciality.trim()) return setError("Name and speciality are required.");
    try {
      onDone(await api.createDoctor({ name: name.trim(), speciality: speciality.trim(), phone }));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <Field label="Name">
        <Input placeholder="Dr. …" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <Field label="Speciality">
        <Input placeholder="e.g. ENT Specialist" value={speciality} onChange={(e) => setSpeciality(e.target.value)} />
      </Field>
      <Field label="Phone (optional)">
        <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
      </Field>
      <p className="text-xs text-slate-500">After adding, set the doctor&apos;s weekly hours so patients can book.</p>
      <ErrorNote message={error} />
      <div className="flex justify-end">
        <Button variant="primary" onClick={submit}>
          Add doctor
        </Button>
      </div>
    </div>
  );
}
