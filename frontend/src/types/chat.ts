export type Role = "user" | "assistant";

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number; // Date.now()
}

export interface ChatRequest {
  messages: Array<{ role: Role; content: string }>;
}

export interface ChatResponse {
  reply: string;
}
