"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, Trash2, Download, Sparkles } from "lucide-react";
import { Message } from "@/types/chat";
import { streamMessage } from "@/lib/api";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "gemini-chat-messages";

function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="h-8 w-8" />;
  return (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      title="Toggle theme"
    >
      {theme === "dark" ? (
        <Sun className="h-4 w-4" />
      ) : (
        <Moon className="h-4 w-4" />
      )}
    </Button>
  );
}

export function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [streamingId, setStreamingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setMessages(JSON.parse(saved) as Message[]);
    } catch {
      // ignore corrupt data
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(messages));
    }
  }, [messages]);

  const handleSend = useCallback(
    async (text: string) => {
      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content: text,
        timestamp: Date.now(),
      };

      const updatedMessages = [...messages, userMessage];
      setMessages(updatedMessages);
      setIsLoading(true);

      const assistantId = crypto.randomUUID();
      let isFirstChunk = true;

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        for await (const chunk of streamMessage(
          { messages: updatedMessages.map(({ role, content }) => ({ role, content })) },
          controller.signal
        )) {
          if (isFirstChunk) {
            isFirstChunk = false;
            setIsLoading(false);
            setStreamingId(assistantId);
            setMessages((prev) => [
              ...prev,
              { id: assistantId, role: "assistant", content: chunk, timestamp: Date.now() },
            ]);
          } else {
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === assistantId
                  ? { ...msg, content: msg.content + chunk }
                  : msg
              )
            );
          }
        }
      } catch (err) {
        setIsLoading(false);
        const isAbort = err instanceof Error && err.name === "AbortError";
        if (!isAbort) {
          console.error("[Chat] Stream error:", err);
          const errMsg = err instanceof Error ? err.message : String(err);
          setMessages((prev) => {
            const hasAssistant = prev.some((m) => m.id === assistantId);
            if (hasAssistant) {
              return prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + "\n\n_Connection lost._" }
                  : m
              );
            }
            return [
              ...prev,
              {
                id: assistantId,
                role: "assistant",
                content: `Something went wrong: ${errMsg}`,
                timestamp: Date.now(),
              },
            ];
          });
        }
      } finally {
        setIsLoading(false);
        setStreamingId(null);
        abortRef.current = null;
      }
    },
    [messages]
  );

  const handleStop = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const handleClear = useCallback(() => {
    setMessages([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const handleExport = useCallback(() => {
    const md = messages
      .map((m) => {
        const time = new Date(m.timestamp).toLocaleTimeString();
        const who = m.role === "user" ? "**You**" : "**Gemini**";
        return `${who} _(${time})_\n\n${m.content}`;
      })
      .join("\n\n---\n\n");
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `chat-${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [messages]);

  const isGenerating = isLoading || streamingId !== null;

  return (
    <div className="flex flex-col h-dvh bg-background">
      {/* Sticky header */}
      <header className="shrink-0 sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-violet-600">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <span className="font-semibold text-sm">Gemini Chat</span>
            <Badge variant="secondary" className="text-xs hidden sm:inline-flex">
              gemini-2.5-flash
            </Badge>
          </div>
          <div className="flex items-center gap-0.5">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleExport}
              disabled={messages.length === 0}
              title="Export chat"
            >
              <Download className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClear}
              disabled={messages.length === 0 || isGenerating}
              title="Clear chat"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {/* Messages */}
      <MessageList
        messages={messages}
        isLoading={isLoading}
        streamingId={streamingId}
      />

      {/* Input area */}
      <div className="shrink-0 bg-background">
        <div className="max-w-3xl mx-auto px-4 pt-3 pb-2">
          <ChatInput
            onSend={handleSend}
            onStop={handleStop}
            isLoading={isLoading}
            isStreaming={streamingId !== null}
          />
        </div>
        <p className="text-center text-[11px] text-muted-foreground pb-3">
          Gemini can make mistakes. Consider checking important information.
        </p>
      </div>
    </div>
  );
}
