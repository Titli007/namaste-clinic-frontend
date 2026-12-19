"use client";

import { useEffect, useRef, useState } from "react";
import {
  Participant,
  ParticipantKind,
  RemoteParticipant,
  RemoteTrack,
  Room,
  RoomEvent,
  Track,
} from "livekit-client";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

export type CallStatus = "idle" | "connecting" | "connected";
export type AgentState = "initializing" | "listening" | "thinking" | "speaking";
export type Message = { id: string; role: "patient" | "assistant"; text: string };

function friendlyError(error: unknown): string {
  if (error instanceof DOMException && error.name === "NotAllowedError") {
    return "Microphone access is blocked. Please allow it in your browser and try again.";
  }
  if (error instanceof DOMException && error.name === "NotFoundError") {
    return "We couldn't find a microphone. Please connect one and try again.";
  }
  if (error instanceof TypeError) {
    return "We couldn't reach the clinic right now. Please try again in a moment.";
  }
  return "Something went wrong while connecting. Please try again.";
}

/** Manages one patient call with the clinic's voice assistant over LiveKit. */
export function useClinicCall() {
  const [status, setStatus] = useState<CallStatus>("idle");
  const [agentJoined, setAgentJoined] = useState(false);
  const [agentState, setAgentState] = useState<AgentState | null>(null);
  const [patientSpeaking, setPatientSpeaking] = useState(false);
  const [isMicOn, setIsMicOn] = useState(true);
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [callEnded, setCallEnded] = useState(false);

  const roomRef = useRef<Room | null>(null);
  // Hidden element where the assistant's audio is played
  const audioContainerRef = useRef<HTMLDivElement | null>(null);

  // Call timer
  useEffect(() => {
    if (status !== "connected") return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [status]);

  // Hang up if the patient leaves the page
  useEffect(() => {
    return () => {
      roomRef.current?.disconnect();
    };
  }, []);

  function upsertMessage(id: string, role: Message["role"], text: string) {
    if (!text.trim()) return;
    setMessages((prev) => {
      const index = prev.findIndex((m) => m.id === id);
      if (index === -1) return [...prev, { id, role, text }];
      const next = [...prev];
      next[index] = { ...next[index], text };
      return next;
    });
  }

  function trackAgent(participant: RemoteParticipant) {
    if (participant.kind !== ParticipantKind.AGENT) return;
    setAgentJoined(true);
    setAgentState((participant.attributes["lk.agent.state"] as AgentState) ?? "initializing");
  }

  async function startCall() {
    setError(null);
    setMessages([]);
    setAgentJoined(false);
    setAgentState(null);
    setElapsed(0);
    setCallEnded(false);
    setStatus("connecting");

    try {
      const sessionId = Math.random().toString(36).slice(2, 10);
      const params = new URLSearchParams({
        room: `clinic-${sessionId}`,
        username: `patient-${sessionId}`,
      });
      const response = await fetch(`${BACKEND_URL}/token?${params}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || "Could not start the call");

      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;

      room.on(RoomEvent.ParticipantConnected, trackAgent);

      room.on(RoomEvent.ParticipantDisconnected, (participant: RemoteParticipant) => {
        if (participant.kind === ParticipantKind.AGENT) {
          setAgentJoined(false);
          setAgentState(null);
        }
      });

      room.on(RoomEvent.ParticipantAttributesChanged, (_changed, participant: Participant) => {
        if (participant.kind === ParticipantKind.AGENT) {
          const state = participant.attributes["lk.agent.state"] as AgentState | undefined;
          if (state) setAgentState(state);
        }
      });

      room.on(RoomEvent.TrackSubscribed, (track: RemoteTrack) => {
        if (track.kind === Track.Kind.Audio && audioContainerRef.current) {
          audioContainerRef.current.appendChild(track.attach());
        }
      });

      room.on(RoomEvent.TrackUnsubscribed, (track: RemoteTrack) => {
        track.detach().forEach((el) => el.remove());
      });

      room.on(RoomEvent.ActiveSpeakersChanged, (speakers: Participant[]) => {
        setPatientSpeaking(speakers.some((s) => s.isLocal));
      });

      room.on(RoomEvent.Disconnected, () => {
        roomRef.current = null;
        setStatus("idle");
        setAgentJoined(false);
        setAgentState(null);
        setPatientSpeaking(false);
        setCallEnded(true);
        if (audioContainerRef.current) audioContainerRef.current.innerHTML = "";
      });

      // Live captions from the voice assistant (both sides of the conversation)
      room.registerTextStreamHandler("lk.transcription", async (reader, sender) => {
        const segmentId = reader.info.attributes?.["lk.segment_id"] ?? reader.info.id;
        // A transcript is the patient's if they sent it, or if it transcribes their own mic track
        const transcribedTrackId = reader.info.attributes?.["lk.transcribed_track_id"];
        const isPatient =
          sender.identity === room.localParticipant.identity ||
          (!!transcribedTrackId && room.localParticipant.trackPublications.has(transcribedTrackId));
        const role = isPatient ? "patient" : "assistant";
        let text = "";
        for await (const chunk of reader) {
          text += chunk;
          upsertMessage(segmentId, role, text);
        }
      });

      await room.connect(data.url, data.token);
      await room.localParticipant.setMicrophoneEnabled(true);
      await room.startAudio();
      room.remoteParticipants.forEach(trackAgent);

      setIsMicOn(true);
      setStatus("connected");
    } catch (err) {
      console.error("[useClinicCall] Failed to start call", err);
      await roomRef.current?.disconnect();
      roomRef.current = null;
      setCallEnded(false);
      setStatus("idle");
      setError(friendlyError(err));
    }
  }

  async function toggleMic() {
    const room = roomRef.current;
    if (!room) return;
    const next = !isMicOn;
    await room.localParticipant.setMicrophoneEnabled(next);
    setIsMicOn(next);
  }

  async function endCall() {
    await roomRef.current?.disconnect();
  }

  return {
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
  };
}
