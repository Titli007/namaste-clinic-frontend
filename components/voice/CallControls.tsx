import type { CallStatus } from "@/hooks/useClinicCall";
import { MicIcon, PhoneIcon } from "./icons";

type Props = {
  status: CallStatus;
  isMicOn: boolean;
  callEnded: boolean;
  onStart: () => void;
  onToggleMic: () => void;
  onEnd: () => void;
};

export default function CallControls({ status, isMicOn, callEnded, onStart, onToggleMic, onEnd }: Props) {
  if (status === "idle") {
    return (
      <button
        onClick={onStart}
        className="flex items-center gap-2 rounded-full bg-teal-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-teal-600/20 transition hover:bg-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600"
      >
        <PhoneIcon />
        {callEnded ? "Call again" : "Start call"}
      </button>
    );
  }

  if (status === "connecting") {
    return (
      <button
        disabled
        className="flex items-center gap-2 rounded-full bg-teal-600/70 px-7 py-3.5 text-sm font-semibold text-white"
      >
        Connecting…
      </button>
    );
  }

  return (
    <div className="flex items-center gap-4">
      <button
        onClick={onToggleMic}
        aria-label={isMicOn ? "Mute microphone" : "Unmute microphone"}
        className={`flex h-14 w-14 items-center justify-center rounded-full border transition ${
          isMicOn
            ? "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            : "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
        }`}
      >
        <MicIcon muted={!isMicOn} />
      </button>
      <button
        onClick={onEnd}
        className="flex items-center gap-2 rounded-full bg-rose-600 px-7 py-3.5 text-sm font-semibold text-white shadow-md shadow-rose-600/20 transition hover:bg-rose-700"
      >
        <PhoneIcon hangUp />
        End call
      </button>
    </div>
  );
}
