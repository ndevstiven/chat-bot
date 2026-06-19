"use client";

import { useEffect, useState } from "react";
import { activeMessages, type ChatMessage } from "@/lib/mock-data";

export function useLiveChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(activeMessages);
  const [isTyping, setIsTyping] = useState(false);

  useEffect(() => {
    const typingTimer = window.setInterval(() => {
      setIsTyping((current) => !current);
    }, 4200);

    return () => window.clearInterval(typingTimer);
  }, []);

  function sendMessage(body: string) {
    const trimmed = body.trim();
    if (!trimmed) return;

    setMessages((current) => [
      ...current,
      {
        id: `local-${Date.now()}`,
        author: "agent",
        body: trimmed,
        time: new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" }),
        status: "enviado"
      }
    ]);
  }

  return { messages, isTyping, sendMessage };
}
