import { useState, useEffect, useRef } from "react";
import { Send, Bot, User, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { sendChatMessage, fetchChatHistory } from "@/lib/api";
import type { ChatMessage } from "@/types";

const demoMessages: ChatMessage[] = [
  {
    id: "1",
    role: "assistant",
    content:
      "Hi! I can help you refine your career goals. Based on your profile, here are some suggestions:",
    timestamp: new Date(),
  },
  {
    id: "2",
    role: "assistant",
    content:
      "1. Consider targeting ML Engineering roles at FAANG companies for maximum career growth.\n2. Your TypeScript skills open doors to Staff-level frontend positions.\n3. Remote-first companies like Vercel or Linear match your preferences well.",
    timestamp: new Date(),
  },
];

export function PreferencesChat() {
  const { session } = useAuth();
  const isDemo = !session;
  const [messages, setMessages] = useState<ChatMessage[]>(isDemo ? demoMessages : []);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Load chat history on mount
  useEffect(() => {
    if (isDemo) return;
    fetchChatHistory()
      .then((history) => {
        if (history.length > 0) {
          setMessages(history);
        } else {
          // Send initial greeting
          setMessages([
            {
              id: "init",
              role: "assistant",
              content: "Hi! Tell me about your career goals and I'll help refine your job matches. What kind of role are you looking for?",
              timestamp: new Date(),
            },
          ]);
        }
      })
      .catch(() => {});
  }, [isDemo]);

  // Auto-scroll on new messages
  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || sending) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setSending(true);

    if (isDemo) {
      setTimeout(() => {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: "That's a great direction! I've updated your preferences. Your job matches will be refreshed to reflect this change.",
            timestamp: new Date(),
          },
        ]);
        setSending(false);
      }, 1000);
      return;
    }

    try {
      const { message } = await sendChatMessage(input.trim());
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: message,
          timestamp: new Date(),
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: "Sorry, I had trouble processing that. Please try again.",
          timestamp: new Date(),
        },
      ]);
    }
    setSending(false);
  };

  return (
    <div
      className="flex h-full flex-col rounded-2xl border border-white/25"
      style={{
        background: "var(--glass-bg)",
        backdropFilter: "blur(var(--glass-blur))",
        boxShadow: "var(--glass-shadow)",
      }}
    >
      <div className="border-b border-white/15 px-4 py-3">
        <h3 className="text-sm font-medium">Career Preferences</h3>
        <p className="text-[11px] text-muted-foreground">
          Chat with AI to refine your goals
        </p>
      </div>

      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-2 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                msg.role === "assistant"
                  ? "bg-primary/10 text-primary"
                  : "bg-foreground/10"
              }`}
            >
              {msg.role === "assistant" ? (
                <Bot size={12} />
              ) : (
                <User size={12} />
              )}
            </div>
            <div
              className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                msg.role === "user"
                  ? "bg-foreground text-primary-foreground"
                  : "border border-white/15 bg-white/40"
              }`}
            >
              {msg.content.split("\n").map((line, i) => (
                <p key={i} className={i > 0 ? "mt-1" : ""}>
                  {line}
                </p>
              ))}
            </div>
          </div>
        ))}
        {sending && (
          <div className="flex gap-2">
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Bot size={12} />
            </div>
            <div className="rounded-xl border border-white/15 bg-white/40 px-3 py-2">
              <Loader2 size={14} className="animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-white/15 p-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Tell me about your career goals..."
            className="bg-white/40 text-xs"
            disabled={sending}
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-foreground text-primary-foreground transition-colors hover:bg-foreground/90 disabled:opacity-50"
          >
            <Send size={14} />
          </button>
        </form>
      </div>
    </div>
  );
}
