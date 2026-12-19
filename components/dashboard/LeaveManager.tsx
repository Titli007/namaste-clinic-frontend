"use client";

import { useState } from "react";
import { api, type Doctor } from "@/lib/dashboard/api";
import { formatDay, todayISO } from "@/lib/dashboard/format";
import { Button, ErrorNote, Input } from "./ui";

/** Days the doctor is away. No slots are offered on these days. */
export default function LeaveManager({ doctor, onChange }: { doctor: Doctor; onChange: () => void }) {
  const [day, setDay] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function run(action: () => Promise<unknown>) {
    setError(null);
    try {
      await action();
      onChange();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {doctor.leaves.length === 0 ? (
        <p className="text-sm text-slate-400">No upcoming leave.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {doctor.leaves.map((leave) => (
            <li key={leave.id} className="flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm">
              <span>
                <span className="font-medium text-amber-900">{formatDay(leave.day)}</span>
                {leave.reason && <span className="text-amber-800"> · {leave.reason}</span>}
              </span>
              <Button size="sm" variant="ghost" onClick={() => run(() => api.removeLeave(doctor.id, leave.id))}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[10rem_1fr_auto]">
        <Input type="date" min={todayISO()} value={day} onChange={(e) => setDay(e.target.value)} aria-label="Leave date" />
        <Input placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <Button
          size="sm"
          disabled={!day}
          onClick={() =>
            run(async () => {
              await api.addLeave(doctor.id, { day, reason });
              setDay("");
              setReason("");
            })
          }
        >
          Add leave
        </Button>
      </div>
      <ErrorNote message={error} />
    </div>
  );
}
