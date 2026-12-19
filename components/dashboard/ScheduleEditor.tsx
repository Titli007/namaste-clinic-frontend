"use client";

import { useState } from "react";
import { api, type Doctor, type ScheduleBlock } from "@/lib/dashboard/api";
import { WEEKDAYS, hhmm } from "@/lib/dashboard/format";
import { Button, ErrorNote, Input, Select } from "./ui";

/** Edit a doctor's weekly working hours (several blocks per day allowed). */
export default function ScheduleEditor({ doctor, onSaved }: { doctor: Doctor; onSaved: () => void }) {
  const [blocks, setBlocks] = useState<ScheduleBlock[]>(() =>
    doctor.schedule.map((b) => ({ ...b, start_time: hhmm(b.start_time), end_time: hhmm(b.end_time) })),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  function update(index: number, change: Partial<ScheduleBlock>) {
    setSaved(false);
    setBlocks((prev) => prev.map((b, i) => (i === index ? { ...b, ...change } : b)));
  }

  function addBlock() {
    setSaved(false);
    setBlocks((prev) => [...prev, { weekday: 0, start_time: "09:00", end_time: "13:00", slot_minutes: 30 }]);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await api.saveSchedule(doctor.id, blocks);
      setSaved(true);
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  }

  const sorted = blocks.map((b, i) => ({ b, i })).sort((x, y) => x.b.weekday - y.b.weekday || x.b.start_time.localeCompare(y.b.start_time));

  return (
    <div className="flex flex-col gap-3">
      {sorted.length === 0 && <p className="text-sm text-slate-400">No working hours yet.</p>}
      {sorted.map(({ b, i }) => (
        <div key={i} className="grid grid-cols-[1fr_auto] items-center gap-2 sm:grid-cols-[9rem_7rem_7rem_6rem_auto]">
          <Select value={b.weekday} onChange={(e) => update(i, { weekday: Number(e.target.value) })} aria-label="Day">
            {WEEKDAYS.map((day, n) => (
              <option key={day} value={n}>
                {day}
              </option>
            ))}
          </Select>
          <Input type="time" value={b.start_time} onChange={(e) => update(i, { start_time: e.target.value })} aria-label="Start" />
          <Input type="time" value={b.end_time} onChange={(e) => update(i, { end_time: e.target.value })} aria-label="End" />
          <Select value={b.slot_minutes} onChange={(e) => update(i, { slot_minutes: Number(e.target.value) })} aria-label="Slot length">
            {[10, 15, 20, 30, 45, 60].map((m) => (
              <option key={m} value={m}>
                {m} min
              </option>
            ))}
          </Select>
          <Button size="sm" variant="ghost" onClick={() => setBlocks((prev) => prev.filter((_, n) => n !== i))} aria-label="Remove">
            Remove
          </Button>
        </div>
      ))}
      <ErrorNote message={error} />
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={addBlock}>
          + Add hours
        </Button>
        <Button size="sm" variant="primary" onClick={save} disabled={saving}>
          {saving ? "Saving…" : "Save schedule"}
        </Button>
        {saved && <span className="text-xs text-emerald-700">Saved</span>}
      </div>
    </div>
  );
}
