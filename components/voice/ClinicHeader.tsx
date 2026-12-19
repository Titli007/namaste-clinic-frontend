import { PlusIcon } from "./icons";

export default function ClinicHeader() {
  return (
    <header className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-sm">
        <PlusIcon />
      </div>
      <div>
        <p className="text-lg font-semibold tracking-tight text-slate-900">Namaste Clinic</p>
        <p className="text-xs text-slate-500">Voice receptionist · available 24/7</p>
      </div>
    </header>
  );
}
