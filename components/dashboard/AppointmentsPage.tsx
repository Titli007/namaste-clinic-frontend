"use client";

import { useState } from "react";
import { api, type AppointmentStatus } from "@/lib/dashboard/api";
import { addDays, todayISO } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import AppointmentForm from "./AppointmentForm";
import AppointmentTable from "./AppointmentTable";
import { Button, Card, ErrorNote, Field, Input, Loading, Modal, PageHeader, Select } from "./ui";

export default function AppointmentsPage() {
  const [dateFrom, setDateFrom] = useState(todayISO);
  const [dateTo, setDateTo] = useState(() => addDays(todayISO(), 7));
  const [doctorId, setDoctorId] = useState("");
  const [status, setStatus] = useState<AppointmentStatus | "">("");
  const [booking, setBooking] = useState(false);

  const doctors = useResource(() => api.listDoctors(true), "doctors");
  const appointments = useResource(
    () =>
      api.listAppointments({
        date_from: dateFrom,
        date_to: dateTo,
        doctor_id: doctorId ? Number(doctorId) : undefined,
        status,
      }),
    `${dateFrom}|${dateTo}|${doctorId}|${status}`,
    15_000,
  );

  return (
    <>
      <PageHeader
        title="Appointments"
        subtitle="Book, reschedule, cancel and close visits. Bookings made by the voice receptionist are marked “via voice”."
        actions={
          <Button variant="primary" onClick={() => setBooking(true)}>
            New appointment
          </Button>
        }
      />

      <Card>
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Field label="From">
            <Input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
          </Field>
          <Field label="To">
            <Input type="date" value={dateTo} min={dateFrom} onChange={(e) => setDateTo(e.target.value)} />
          </Field>
          <Field label="Doctor">
            <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">All doctors</option>
              {(doctors.data ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Status">
            <Select value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus | "")}>
              <option value="">Any status</option>
              <option value="scheduled">Scheduled</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="no_show">No-show</option>
            </Select>
          </Field>
        </div>

        <ErrorNote message={appointments.error} />
        {appointments.loading ? (
          <Loading />
        ) : (
          <AppointmentTable
            appointments={appointments.data ?? []}
            onChange={appointments.reload}
            emptyText="No appointments match these filters."
          />
        )}
      </Card>

      <Modal open={booking} title="New appointment" onClose={() => setBooking(false)}>
        <AppointmentForm
          onDone={() => {
            setBooking(false);
            appointments.reload();
          }}
        />
      </Modal>
    </>
  );
}
