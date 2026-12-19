"use client";

import { api } from "@/lib/dashboard/api";
import { formatTime } from "@/lib/dashboard/format";
import { useResource } from "@/lib/dashboard/useResource";
import { ErrorNote } from "./ui";

type Props = {
  doctorId: number | null;
  day: string;
  selected?: string | null;
  onSelect?: (start: string) => void; // omit for a read-only view
};

/** The doctor's free slots on a day, as buttons. */
export default function SlotPicker({ doctorId, day, selected, onSelect }: Props) {
  const { data, error, loading } = useResource(
    () => (doctorId && day ? api.availability(day, doctorId) : Promise.resolve([])),
    `${doctorId}-${day}`,
  );

  if (!doctorId || !day) return <p className="text-sm text-slate-400">Choose a doctor and a date to see free times.</p>;
  if (error) return <ErrorNote message={error} />;
  if (loading || !data) return <p className="text-sm text-slate-400">Checking availability…</p>;

  const info = data[0];
  if (!info) return null;
  if (info.on_leave) return <p className="text-sm text-amber-700">{info.doctor.name} is on leave that day.</p>;
  if (info.working_hours.length === 0) return <p className="text-sm text-slate-500">{info.doctor.name} doesn&apos;t work that day.</p>;
  if (info.slots.length === 0)
    return <p className="text-sm text-slate-500">No free times left (hours: {info.working_hours.join(", ")}).</p>;

  return (
    <div>
      <p className="mb-2 text-xs text-slate-500">
        Hours {info.working_hours.join(", ")} · {info.slots.length} free
      </p>
      <div className="flex flex-wrap gap-2">
        {info.slots.map((slot) => {
          const isSelected = slot.start === selected;
          return (
            <button
              key={slot.start}
              type="button"
              disabled={!onSelect}
              onClick={() => onSelect?.(slot.start)}
              className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                isSelected
                  ? "border-teal-600 bg-teal-600 text-white"
                  : "border-slate-200 bg-white text-slate-700 enabled:hover:border-teal-400 enabled:hover:text-teal-700"
              }`}
            >
              {formatTime(slot.start)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
