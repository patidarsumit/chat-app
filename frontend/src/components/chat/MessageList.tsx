"use client";

import { useEffect, useRef } from "react";
import { Sparkles } from "lucide-react";
import { Message } from "@/types/chat";
import { MessageBubble } from "./MessageBubble";

interface Props {
  messages: Message[];
  isLoading: boolean;
  streamingId: string | null;
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center flex-1 gap-6 py-16 px-4 select-none">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 shadow-lg">
        <Sparkles className="h-8 w-8 text-white" />
      </div>
      <div className="text-center space-y-2">
        <h2 className="text-2xl font-semibold tracking-tight">How can I help you today?</h2>
        <p className="text-muted-foreground text-sm max-w-sm">
          Ask me anything — I can write, explain, summarize, code, and more.
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 w-full max-w-sm mt-2">
        {[
          "Explain a concept simply",
          "Write some code for me",
          "Summarize a topic",
          "Help me brainstorm ideas",
        ].map((s) => (
          <div
            key={s}
            className="rounded-xl border bg-muted/40 px-3 py-2.5 text-xs text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-colors cursor-default text-center leading-snug"
          >
            {s}
          </div>
        ))}
      </div>
    </div>
  );
}

function ThinkingDots() {
  return (
    <div className="flex gap-3 max-w-3xl mx-auto px-4 py-2">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600">
        <Sparkles className="h-4 w-4 text-white" />
      </div>
      <div className="flex items-center gap-1 pt-2">
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/60 animate-bounce" />
      </div>
    </div>
  );
}

export function MessageList({ messages, isLoading, streamingId }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading]);

  return (
    <div ref={scrollRef} className="flex-1 min-h-0 overflow-y-auto">
      {messages.length === 0 && !isLoading ? (
        <EmptyState />
      ) : (
        <div className="flex flex-col py-6">
          {messages.map((msg) => (
            <MessageBubble
              key={msg.id}
              message={msg}
              isStreaming={msg.id === streamingId}
            />
          ))}
          {isLoading && <ThinkingDots />}
          <div className="h-4" />
        </div>
      )}
    </div>
  );
}
