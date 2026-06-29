import React, { useState, useRef, useEffect } from "react";
import { ChatMessage } from "../types";
import { Send, Bot, User, RefreshCw } from "lucide-react";
import { cn } from "../utils";

type ChatbotProps = {
  email: string;
};

export default function Chatbot({ email }: ChatbotProps) {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem(`smarttask_chat_${email}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch (e) {
      console.error("Failed to load chat history", e);
    }
    return [
      { role: "model", parts: [{ text: "Hi! I'm SmartTask AI. How can I help you be more productive today?" }] }
    ];
  });
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(`smarttask_chat_${email}`, JSON.stringify(messages));
    } catch (e) {
      console.error("Failed to save chat history", e);
    }
  }, [messages, email]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userText = input.trim();
    setInput("");
    
    const userMessage: ChatMessage = { role: "user", parts: [{ text: userText }] };
    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    
    await executeChat(userText, updatedMessages);
  };

  const executeChat = async (userText: string, currentHistory: ChatMessage[]) => {
    setIsLoading(true);
    let attempts = 0;
    const maxAttempts = 3;
    let success = false;
    let delay = 1000;

    // Exclude the first message (system intro) and the last message (the new user message)
    const validHistory = currentHistory.slice(1, -1).filter(msg => !msg.isError);

    while (attempts < maxAttempts && !success) {
      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-User-Email": email },
          body: JSON.stringify({ message: userText, history: validHistory }),
        });
        
        if (!res.ok) {
            throw new Error(`HTTP error! status: ${res.status}`);
        }
        
        const data = await res.json();
        
        if (data.text) {
          setMessages((prev) => [...prev, { role: "model", parts: [{ text: data.text }] }]);
          success = true;
        } else if (data.error) {
          throw new Error(data.error);
        }
      } catch (err) {
        attempts++;
        if (attempts < maxAttempts) {
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 2; // exponential backoff
        } else {
          setMessages((prev) => [
            ...prev,
            { role: "model", parts: [{ text: "AI is temporarily busy. Please try again in a few seconds." }], isError: true }
          ]);
        }
      }
    }
    setIsLoading(false);
  };

  const handleRetry = async (idx: number) => {
    const newMessages = [...messages];
    newMessages.splice(idx, 1);
    setMessages(newMessages);

    const lastUserMsg = [...newMessages].reverse().find(m => m.role === "user");
    if (lastUserMsg) {
      await executeChat(lastUserMsg.parts[0].text, newMessages);
    }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
      <div className="mb-6">
        <h2 className="text-3xl font-bold text-white">AI Assistant</h2>
        <p className="text-slate-400 mt-1">Chat with your productivity copilot</p>
      </div>

      <div className="flex-1 bg-indigo-950/10 border border-indigo-500/20 rounded-2xl shadow-2xl shadow-indigo-500/5 flex flex-col overflow-hidden">
        <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg, idx) => (
            <div key={idx} className={cn("flex gap-4", msg.role === "user" ? "flex-row-reverse" : "")}>
              <div className={cn(
                "w-8 h-8 rounded-full flex items-center justify-center shrink-0",
                msg.role === "user" ? "bg-slate-800 border border-slate-700 text-slate-200" : "bg-indigo-500/20 text-indigo-400"
              )}>
                {msg.role === "user" ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>
              <div className={cn(
                "px-4 py-3 rounded-xl max-w-[80%] text-sm",
                msg.role === "user" 
                  ? "bg-indigo-600 text-white rounded-tr-none" 
                  : msg.isError
                    ? "bg-rose-950/50 border border-rose-900/50 text-rose-200 rounded-tl-none"
                    : "bg-slate-800/50 border border-slate-700 text-slate-300 rounded-tl-none"
              )}>
                <p className="whitespace-pre-wrap leading-relaxed">{msg.parts[0].text}</p>
                {msg.isError && (
                  <button 
                    onClick={() => handleRetry(idx)} 
                    className="mt-3 px-3 py-1.5 bg-indigo-500/20 text-indigo-400 hover:bg-indigo-500/30 text-xs rounded-lg transition-colors flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Retry
                  </button>
                )}
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex gap-4">
              <div className="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="px-5 py-4 rounded-xl rounded-tl-none bg-slate-800/50 border border-slate-700 flex items-center gap-2">
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                <div className="w-2 h-2 bg-indigo-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-indigo-500/20 bg-[#0a0a0a]">
          <form onSubmit={sendMessage} className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask SmartTask AI..."
              className="w-full pl-4 pr-12 py-3 rounded-xl border border-indigo-500/30 bg-slate-900 text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500/50 transition-all text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="absolute right-2 p-2 bg-indigo-500 text-white hover:bg-indigo-400 rounded-lg disabled:opacity-50 transition-colors"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
