"use client";

import { useState } from "react";
import { api, type Appointment } from "@/lib/dashboard/api";
import { formatDay, formatTime } from "@/lib/dashboard/format";
import AppointmentForm, { type AppointmentFormPreset } from "./AppointmentForm";
import RescheduleForm from "./RescheduleForm";
import { Button, Empty, ErrorNote, KindBadge, Modal, SourceBadge, StatusBadge } from "./ui";

type Props = {
  appointments: Appointment[];
  onChange: () => void;
  showDate?: boolean;
  showPatient?: boolean;
  emptyText?: string;
};

/** Appointment list with actions: complete, no-show, reschedule, cancel, follow-up. */
export default function AppointmentTable({ appointments, onChange, showDate = true, showPatient = true, emptyText = "No appointments." }: Props) {
  const [rescheduling, setRescheduling] = useState<Appointment | null>(null);
  const [followUp, setFollowUp] = useState<AppointmentFormPreset | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function act(appointment: Appointment, action: "complete" | "no_show" | "cancel") {
    if (action === "cancel" && !window.confirm(`Cancel ${appointment.patient.name}'s appointment with ${appointment.doctor.name}?`)) return;
    setBusyId(appointment.id);
    setError(null);
    try {
      if (action === "complete") await api.completeAppointment(appointment.id);
      if (action === "no_show") await api.markNoShow(appointment.id);
      if (action === "cancel") await api.cancelAppointment(appointment.id);
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusyId(null);
    }
  }

  if (appointments.length === 0) return <Empty>{emptyText}</Empty>;

  return (
    <>
      <ErrorNote message={error} />
      <div className="-mx-5 overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-slate-100 text-xs text-slate-500">
            <tr>
              <th className="px-5 py-2 font-medium">{showDate ? "When" : "Time"}</th>
              {showPatient && <th className="px-3 py-2 font-medium">Patient</th>}
              <th className="px-3 py-2 font-medium">Doctor</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-5 py-2 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {appointments.map((a) => (
              <tr key={a.id} className="align-top">
                <td className="whitespace-nowrap px-5 py-3">
                  <div className="font-medium text-slate-900">{formatTime(a.start)}</div>
                  {showDate && <div className="text-xs text-slate-500">{formatDay(a.start)}</div>}
                </td>
                {showPatient && (
                  <td className="px-3 py-3">
                    <div className="font-medium text-slate-900">{a.patient.name}</div>
                    <div className="text-xs text-slate-500">{a.patient.phone}</div>
                  </td>
                )}
                <td className="px-3 py-3">
                  <div className="text-slate-900">{a.doctor.name}</div>
                  <div className="text-xs text-slate-500">
                    {a.doctor.speciality}
                    {a.reason && ` · ${a.reason}`}
                  </div>
                </td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-1">
                    <StatusBadge status={a.status} />
                    <KindBadge kind={a.kind} />
                    <SourceBadge source={a.source} />
                  </div>
                </td>
                <td className="px-5 py-3">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {a.status === "scheduled" ? (
                      <>
                        <Button size="sm" onClick={() => act(a, "complete")} disabled={busyId === a.id}>
                          Done
                        </Button>
                        <Button size="sm" onClick={() => act(a, "no_show")} disabled={busyId === a.id}>
                          No-show
                        </Button>
                        <Button size="sm" onClick={() => setRescheduling(a)} disabled={busyId === a.id}>
                          Reschedule
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => act(a, "cancel")} disabled={busyId === a.id}>
                          Cancel
                        </Button>
                      </>
                    ) : a.status === "completed" ? (
                      <Button
                        size="sm"
                        onClick={() => setFollowUp({ patient: a.patient, doctorId: a.doctor.id, followUpOf: a.id })}
                      >
                        Book follow-up
                      </Button>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={!!rescheduling} title="Reschedule appointment" onClose={() => setRescheduling(null)}>
        {rescheduling && (
          <RescheduleForm
            appointment={rescheduling}
            onDone={() => {
              setRescheduling(null);
              onChange();
            }}
          />
        )}
      </Modal>
      <Modal open={!!followUp} title="Book follow-up" onClose={() => setFollowUp(null)}>
        {followUp && (
          <AppointmentForm
            preset={followUp}
            onDone={() => {
              setFollowUp(null);
              onChange();
            }}
          />
        )}
      </Modal>
    </>
  );
}
