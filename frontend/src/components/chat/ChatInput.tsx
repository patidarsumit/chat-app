"use client";

import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { ArrowUp, Square } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onSend: (text: string) => void;
  onStop: () => void;
  isLoading: boolean;
  isStreaming: boolean;
}

export function ChatInput({ onSend, onStop, isLoading, isStreaming }: Props) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isDisabled = isLoading || isStreaming;

  // Auto-expand textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(el.scrollHeight, 160) + "px";
    }
  }, [value]);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || isDisabled) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      className={cn(
        "relative flex items-end rounded-2xl border bg-background shadow-sm transition-shadow",
        "focus-within:shadow-md focus-within:ring-1 focus-within:ring-ring/40"
      )}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Message Gemini…"
        disabled={isDisabled}
        rows={1}
        className={cn(
          "w-full resize-none bg-transparent px-4 py-3.5 pr-14 text-sm leading-relaxed",
          "placeholder:text-muted-foreground outline-none",
          "disabled:opacity-50 overflow-y-auto max-h-40"
        )}
      />
      <div className="absolute right-2.5 bottom-2.5">
        {isStreaming ? (
          <button
            onClick={onStop}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90 transition-colors shadow-sm"
            title="Stop generation"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={isLoading || !value.trim()}
            className={cn(
              "flex h-8 w-8 items-center justify-center rounded-full transition-colors shadow-sm",
              value.trim() && !isLoading
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            )}
            title="Send message"
          >
            <ArrowUp className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
