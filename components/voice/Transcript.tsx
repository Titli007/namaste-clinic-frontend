"use client";

import { useEffect, useRef } from "react";
import type { Message } from "@/hooks/useClinicCall";

/** Live captions of the call: patient on the right, assistant on the left. */
export default function Transcript({ messages }: { messages: Message[] }) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Keep the newest line in view
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  return (
    <>
      <h2 className="text-sm font-semibold text-slate-900">Conversation</h2>
      <div ref={scrollRef} className="mt-4 flex max-h-[28rem] flex-1 flex-col gap-3 overflow-y-auto pr-1">
        {messages.length === 0 ? (
          <p className="m-auto text-sm text-slate-400">The conversation will appear here.</p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
                message.role === "patient"
                  ? "self-end rounded-br-md bg-teal-600 text-white"
                  : "self-start rounded-bl-md bg-slate-100 text-slate-800"
              }`}
            >
              {message.text}
            </div>
          ))
        )}
      </div>
    </>
  );
}
