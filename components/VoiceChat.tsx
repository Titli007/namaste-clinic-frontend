"use client";

import { useClinicCall } from "@/hooks/useClinicCall";
import CallControls from "./voice/CallControls";
import ClinicHeader from "./voice/ClinicHeader";
import ServicesList from "./voice/ServicesList";
import Transcript from "./voice/Transcript";
import VoiceOrb, { type OrbMode } from "./voice/VoiceOrb";

function formatDuration(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

export default function VoiceChat() {
  const {
    status,
    agentJoined,
    agentState,
    patientSpeaking,
    isMicOn,
    messages,
    error,
    elapsed,
    callEnded,
    audioContainerRef,
    startCall,
    toggleMic,
    endCall,
  } = useClinicCall();
  const inCall = status === "connected";

  // What the orb and caption should show
  let caption = "Tap below to talk to our receptionist";
  let orbMode: OrbMode = "idle";
  if (status === "connecting" || (inCall && (!agentJoined || agentState === "initializing"))) {
    caption = "Connecting you to the receptionist…";
    orbMode = "busy";
  } else if (inCall && agentState === "speaking") {
    caption = "Speaking…";
    orbMode = "speaking";
  } else if (inCall && agentState === "thinking") {
    caption = "One moment…";
    orbMode = "thinking";
  } else if (inCall) {
    caption = isMicOn ? "Listening… go ahead" : "You're muted";
    orbMode = "listening";
  } else if (callEnded) {
    caption = "Call ended. Thank you for calling Namaste Clinic.";
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-8 sm:px-8">
      <ClinicHeader />

      <div className="mt-8 grid flex-1 grid-cols-1 gap-6 lg:grid-cols-[1.1fr_1fr]">
        {/* Call panel */}
        <section className="flex flex-col items-center rounded-3xl border border-slate-200 bg-white px-6 py-10 text-center shadow-sm">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            How can we help you today?
          </h1>
          <p className="mt-2 max-w-sm text-sm text-slate-500">
            Speak naturally to book, cancel or reschedule appointments, check when a doctor is free, or
            arrange a follow-up.
          </p>

          <VoiceOrb mode={orbMode} loud={patientSpeaking && isMicOn} />

          <p className="min-h-6 text-sm font-medium text-slate-700" aria-live="polite">
            {caption}
          </p>
          {inCall && (
            <p className="mt-1 text-xs tabular-nums text-slate-400">{formatDuration(elapsed)}</p>
          )}

          {error && (
            <p className="mt-4 max-w-sm rounded-xl bg-rose-50 px-4 py-2 text-sm text-rose-700">{error}</p>
          )}

          <div className="mt-8">
            <CallControls
              status={status}
              isMicOn={isMicOn}
              callEnded={callEnded}
              onStart={startCall}
              onToggleMic={toggleMic}
              onEnd={endCall}
            />
          </div>

          <div ref={audioContainerRef} className="hidden" />
        </section>

        {/* Side panel: services before the call, live transcript during/after it */}
        <section className="flex min-h-80 flex-col rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          {messages.length === 0 && !inCall ? <ServicesList /> : <Transcript messages={messages} />}
        </section>
      </div>

      <footer className="mt-8 text-center text-xs text-slate-400">
        For medical emergencies, call 112 or go to the nearest hospital.
      </footer>
    </div>
  );
}
