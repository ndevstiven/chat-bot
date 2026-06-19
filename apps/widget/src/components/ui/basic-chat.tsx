import type { JSX } from "preact";
import { useEffect, useRef } from "preact/hooks";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, LogOut } from "lucide-react";

export interface ChatMessage {
  id: string;
  content: string;
  sender: "me" | "other" | "system";
  pending?: boolean;
}

interface ChatScreenProps {
  userName: string;
  userAvatar?: string;
  userOnline?: boolean;
  messages: ChatMessage[];
  newMessage: string;
  setNewMessage: (v: string) => void;
  onSendMessage: () => void;
  onEndConversation?: () => void;
  disabled?: boolean;
  isTyping?: boolean;
}

export default function ChatScreen({
  userName,
  userAvatar,
  userOnline = false,
  messages,
  newMessage,
  setNewMessage,
  onSendMessage,
  onEndConversation,
  disabled = false,
  isTyping = false
}: ChatScreenProps) {
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleKeyDown = (e: JSX.TargetedKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      onSendMessage();
    }
  };

  const handleInput = (e: JSX.TargetedEvent<HTMLInputElement>) => {
    setNewMessage((e.currentTarget as HTMLInputElement).value);
  };

  const initial = userName?.charAt(0).toUpperCase() || "U";

  return (
    <Card className="flex h-full w-full max-w-md flex-col overflow-hidden rounded-2xl border-0 bg-white dark:bg-gray-900">
      <div className="flex items-center gap-3 border-b border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 font-semibold text-white">
          {userAvatar ? (
            <img src={userAvatar} alt={userName} className="h-full w-full rounded-full object-cover" />
          ) : (
            initial
          )}
        </div>
        <div className="flex-1">
          <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{userName}</p>
          {userOnline && (
            <span className="flex items-center gap-1.5 text-xs text-green-600 dark:text-green-400">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-green-500" />
              en linea
            </span>
          )}
        </div>
        {onEndConversation && (
          <button
            onClick={onEndConversation}
            title="Finalizar conversación"
            className="flex h-8 w-8 items-center justify-center rounded-full text-gray-400 hover:bg-gray-100 hover:text-red-500 dark:hover:bg-gray-800 dark:hover:text-red-400 transition-colors"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4 dark:bg-gray-950">
        {messages.length === 0 ? (
          <div className="flex h-full items-center justify-center text-center text-sm text-gray-500 dark:text-gray-400">
            Empezamos. Cuentanos en que te ayudamos.
          </div>
        ) : null}
        {messages.map((msg) => {
          if (msg.sender === "system") {
            return (
              <div key={msg.id} className="flex justify-center py-1">
                <span className="rounded-full bg-gray-200 px-3 py-0.5 text-xs text-gray-500 dark:bg-gray-700 dark:text-gray-400">
                  {msg.content}
                </span>
              </div>
            );
          }
          return (
            <div
              key={msg.id}
              className={`flex items-end gap-2 ${msg.sender === "me" ? "justify-end" : "justify-start"}`}
            >
              {msg.sender === "other" && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-xs text-white">
                  {initial}
                </div>
              )}
              <div
                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-sm transition-opacity ${
                  msg.sender === "me"
                    ? "rounded-br-md bg-indigo-600 text-white"
                    : "rounded-bl-md bg-white text-gray-900 dark:bg-gray-800 dark:text-gray-100"
                } ${msg.pending ? "opacity-70" : ""}`}
              >
                {msg.content}
              </div>
              {msg.sender === "me" && (
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
                  T
                </div>
              )}
            </div>
          );
        })}
        {isTyping && (
          <div className="flex items-end gap-2 justify-start">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-500 text-xs text-white">
              {initial}
            </div>
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-md bg-white px-4 py-3 shadow-sm dark:bg-gray-800">
              <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:0ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:150ms]" />
              <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:300ms]" />
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex items-center gap-2 border-t border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
        <Input
          placeholder="Escribe tu mensaje..."
          value={newMessage}
          onInput={handleInput}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          className="rounded-full border-gray-200 bg-gray-50 text-sm focus-visible:ring-indigo-500 dark:border-gray-700 dark:bg-gray-800"
        />
        <Button
          onClick={onSendMessage}
          disabled={disabled || !newMessage.trim()}
          size="icon"
          className="shrink-0 rounded-full bg-indigo-600 text-white hover:bg-indigo-700"
          aria-label="Enviar mensaje"
        >
          <Send className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
}
