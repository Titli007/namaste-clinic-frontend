"use client";

import { useState } from "react";
import { api } from "@/lib/dashboard/api";
import { addDays, formatDay, todayISO } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import AppointmentForm from "./AppointmentForm";
import AppointmentTable from "./AppointmentTable";
import { Button, Card, ErrorNote, Loading, Modal, PageHeader } from "./ui";

const REFRESH_MS = 15_000; // pick up bookings made by the voice receptionist

export default function OverviewPage() {
  const [today] = useState(todayISO);
  const [booking, setBooking] = useState(false);

  const todays = useResource(() => api.listAppointments({ day: today }), `today-${today}`, REFRESH_MS);
  const upcoming = useResource(
    () => api.listAppointments({ date_from: addDays(today, 1), date_to: addDays(today, 7), status: "scheduled" }),
    `upcoming-${today}`,
    REFRESH_MS,
  );
  const availability = useResource(() => api.availability(today), `availability-${today}`, REFRESH_MS);

  const reloadAll = () => {
    todays.reload();
    upcoming.reload();
    availability.reload();
  };

  const list = todays.data ?? [];
  const count = (status: string) => list.filter((a) => a.status === status).length;
  const doctorsToday = (availability.data ?? []).filter((d) => d.working_hours.length > 0 && !d.on_leave);

  const stats = [
    { label: "Scheduled today", value: count("scheduled") },
    { label: "Completed today", value: count("completed") },
    { label: "Cancelled / no-show", value: count("cancelled") + count("no_show") },
    { label: "Next 7 days", value: upcoming.data?.length ?? "–" },
  ];

  return (
    <>
      <PageHeader
        title="Today"
        subtitle={formatDay(today)}
        actions={
          <Button variant="primary" onClick={() => setBooking(true)}>
            New appointment
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-slate-500">{s.label}</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{todays.loading ? "–" : s.value}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1fr_20rem]">
        <Card title="Today's appointments">
          <ErrorNote message={todays.error} />
          {todays.loading ? (
            <Loading />
          ) : (
            <AppointmentTable appointments={list} onChange={reloadAll} showDate={false} emptyText="No appointments today." />
          )}
        </Card>

        <Card title="Doctors on duty">
          <ErrorNote message={availability.error} />
          {availability.loading ? (
            <Loading />
          ) : (
            <ul className="flex flex-col gap-3">
              {(availability.data ?? []).map((d) => {
                const working = d.working_hours.length > 0 && !d.on_leave;
                return (
                  <li key={d.doctor.id} className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{d.doctor.name}</p>
                      <p className="text-xs text-slate-500">
                        {d.doctor.speciality}
                        {working && ` · ${d.working_hours.join(", ")}`}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${
                        d.on_leave
                          ? "bg-amber-50 text-amber-700"
                          : working
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {d.on_leave ? "On leave" : working ? `${d.slots.length} free` : "Off today"}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {!availability.loading && doctorsToday.length === 0 && (
            <p className="mt-3 text-xs text-slate-400">No doctors are working today.</p>
          )}
        </Card>
      </div>

      <Modal open={booking} title="New appointment" onClose={() => setBooking(false)}>
        <AppointmentForm
          onDone={() => {
            setBooking(false);
            reloadAll();
          }}
        />
      </Modal>
    </>
  );
}
