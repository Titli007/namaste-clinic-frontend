export type OrbMode = "idle" | "busy" | "listening" | "thinking" | "speaking";

/** Animated circle that shows what the voice assistant is doing. */
export default function VoiceOrb({ mode, loud }: { mode: OrbMode; loud: boolean }) {
  return (
    <div className="relative my-10 flex h-48 w-48 items-center justify-center">
      {mode === "speaking" && (
        <>
          <span className="absolute inset-0 rounded-full bg-teal-400/30 animate-ping" />
          <span className="absolute inset-4 rounded-full bg-teal-400/30 animate-ping [animation-delay:300ms]" />
        </>
      )}
      {mode === "busy" && (
        <span className="absolute inset-0 rounded-full border-4 border-teal-100 border-t-teal-500 animate-spin" />
      )}
      {mode === "listening" && (
        <span
          className={`absolute inset-2 rounded-full bg-teal-200/50 transition-transform duration-200 ${
            loud ? "scale-110" : "scale-95"
          }`}
        />
      )}
      <div
        className={`relative h-36 w-36 rounded-full bg-gradient-to-br from-teal-400 to-emerald-600 shadow-xl shadow-teal-600/25 ${
          mode === "idle" ? "orb-breathe" : ""
        } ${mode === "thinking" ? "animate-pulse" : ""}`}
      />
    </div>
  );
}
