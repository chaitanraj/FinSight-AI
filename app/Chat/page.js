"use client";

import { useState, useRef, useEffect } from "react";
import {
  Send,
  Mic,
  Bot,
  User,
  Sparkles,
  TrendingUp,
  PiggyBank,
  Target,
  ChartBar,
  ArrowLeft,
  Trash2,
  ChevronDown,
} from "lucide-react";
import { useRouter } from "next/navigation";

// const PYTHON_URL = import.meta.env.VITE_PYTHON_URL;
// import axios from 'axios';

const Chat = () => {
  const [messages, setMessages] = useState([]);
  const [query, setQuery] = useState("");
  const [listening, setListening] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [showAllActions, setShowAllActions] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const router = useRouter();

  const scrollToBottom = () => {
    const container = messagesEndRef.current?.closest(".overflow-y-auto");
    container?.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getMockResponse = (prompt) => {
    const normalized = prompt.toLowerCase();

    if (normalized.includes("budget")) {
      return "Start with the 50-30-20 rule and cap variable categories first. If you share your monthly income and fixed costs, I can build a clear budget split.";
    }

    if (normalized.includes("forecast") || normalized.includes("predict")) {
      return "I can estimate next-month expenses by category and flag likely spikes. Add recent transactions and I will produce a tighter forecast.";
    }

    if (normalized.includes("goal") || normalized.includes("save")) {
      return "Set one target amount and deadline, then automate weekly transfers. I can break your goal into milestones with progress checks.";
    }

    return "I can help with spending analysis, budgeting, savings goals, and forecasting. Tell me which area you want to improve first.";
  };

  const fallbackMessage =
    "Sorry, I couldn’t generate a response right now. Please try again.";

  const normalizeAssistantPayload = (data) => {
    const answer =
      typeof data?.answer === "string" && data.answer.trim()
        ? data.answer.trim()
        : fallbackMessage;

    const summary =
      typeof data?.summary === "string" ? data.summary.trim() : "";

    const body = typeof data?.body === "string" ? data.body.trim() : "";

    const highlights = Array.isArray(data?.highlights)
      ? data.highlights
          .filter((item) => typeof item === "string" && item.trim())
          .slice(0, 6)
      : [];

    const sources = Array.isArray(data?.sources) ? data.sources : [];

    return { answer, summary, body, highlights, sources };
  };

  const splitBodyParagraphs = (body) => {
    if (!body) return [];

    return body
      .split(/\n{2,}/)
      .map((item) => item.trim())
      .filter(Boolean);
  };

  const renderSourceLabel = (sourceItem) => {
    const source = sourceItem?.source;
    const page = sourceItem?.page;
    const fileName =
      typeof source === "string" && source !== "unknown"
        ? source.split("/").pop()
        : "source";

    if (page && page !== "unknown") {
      return `${fileName} · p.${page}`;
    }

    return fileName;
  };

  const handleSend = async (prefilledQuery) => {
    const finalQuery = (prefilledQuery ?? query).trim();
    if (!finalQuery) return;

    setMessages((prev) => [...prev, { query: finalQuery }]);
    setQuery("");
    setIsTyping(true);
    inputRef.current?.focus();

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: finalQuery }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data?.error || "chat_request_failed");
      }

      const payload = normalizeAssistantPayload(data);

      setMessages((prev) => [
        ...prev,
        payload,
      ]);
    } catch (err) {
      console.log(err);
      setMessages((prev) => [...prev, { answer: fallbackMessage, summary: "", body: "", highlights: [], sources: [] }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleQuickAction = (action) => {
    handleSend(action);
  };

  const handleMic = () => {
    setListening(true);
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert("Your browser does not support Speech Recognition");
      setListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.start();

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      setQuery(transcript);
      inputRef.current?.focus();
      setListening(false);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const quickActions = [
  {
    icon: <PiggyBank size={18} />,
    title: "How to Budget?",
    description: "Learn simple budgeting methods like 50/30/20.",
    query: "How should I create a monthly budget?",
  },
  {
    icon: <TrendingUp size={18} />,
    title: "Improve Savings",
    description: "Tips to save more money without stress.",
    query: "How can I save more money every month?",
  },
  {
    icon: <Target size={18} />,
    title: "Emergency Fund",
    description: "Understand why it's important and how much to keep.",
    query: "How much emergency fund should I keep?",
  },
  {
    icon: <ChartBar size={18} />,
    title: "Investing Basics",
    description: "Understand SIP, mutual funds, and long-term investing.",
    query: "What is SIP and how does it work?",
  },
];


  return (
    <div className="flex h-[100dvh] w-full flex-col sm:block sm:h-auto sm:min-h-screen sm:px-10 sm:py-2">
      <div className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col sm:mt-[3vh] sm:block">
        <button
          onClick={() => router.back()}
          className="group mb-2 hidden cursor-pointer sm:inline-flex items-center gap-2 rounded-lg border border-emerald-900/35 bg-black/45 px-3 py-2 text-sm text-emerald-100 transition-all hover:border-emerald-700/45 hover:bg-slate-900/65 hover:text-emerald-50"
        >
          <ArrowLeft size={18} className="transition-transform group-hover:-translate-x-1" />
          <span className="font-medium">Go Back</span>
        </button>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden border-emerald-900/35 bg-black/55 shadow-[0_20px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl sm:flex-none sm:rounded-2xl sm:border">
          <div className="border-b border-emerald-900/30 bg-gradient-to-r from-[#050807]/95 via-[#0b1110]/92 to-[#121722]/85 px-3 py-2.5 backdrop-blur-md sm:px-5 sm:py-4">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => router.back()}
                className="shrink-0 rounded-lg p-1.5 text-emerald-100 transition hover:bg-slate-900/65 sm:hidden"
              >
                <ArrowLeft size={18} />
              </button>
              <div className="relative">
                <div className="absolute inset-0 rounded-full bg-emerald-500/10 blur-md" />
                <div className="relative rounded-full border border-emerald-800/35 bg-black/55 p-2">
                  <Bot className="text-emerald-300" size={20} strokeWidth={2.5} />
                </div>
              </div>

              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold tracking-tight text-slate-100">FIN-AI</h2>
                  <Sparkles className="text-emerald-300/90" size={13} />
                </div>
                <p className="hidden text-xs font-medium text-slate-400 sm:block">Your financial intelligence assistant</p>
              </div>

              <div className="ml-auto flex items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  <span className="hidden text-xs text-slate-400 sm:inline">Online</span>
                </div>
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  disabled={messages.length === 0}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-700/50 bg-black/45 px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-700/40 hover:bg-slate-900/70 hover:text-emerald-100 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Trash2 size={12} />
                  Clear
                </button>
              </div>
            </div>
          </div>

          <div className="custom-scrollbar min-h-0 flex-1 overflow-y-auto bg-gradient-to-b from-[#050806]/70 via-[#040605]/85 to-[#010202] p-3 sm:h-[62vh] sm:min-h-[420px] sm:max-h-[680px] sm:flex-none sm:p-5">
            <div className="animate-fadeIn mb-4 flex items-start gap-3 sm:mb-5">
              <div className="hidden shrink-0 rounded-lg border border-emerald-900/40 bg-black/45 p-2 shadow-lg sm:block">
                <Bot className="text-emerald-300" size={18} />
              </div>

              <div className="w-full rounded-xl rounded-tl-sm border border-emerald-900/35 bg-gradient-to-br from-[#0c1412]/90 to-[#0a1110]/75 p-3 shadow-xl sm:p-4">
                <p className="mb-3 text-[13px] leading-relaxed text-slate-100/90 sm:mb-4 sm:text-sm">
                  Hello. I am <span className="font-semibold text-emerald-300">FIN-AI</span>. Ask me anything about budgeting, forecasting, and smarter spending decisions.
                </p>

                {messages.length === 0 && (
                  <div className="mt-3 border-t border-slate-800/80 pt-3 sm:mt-4 sm:pt-4">
                    <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-300 sm:mb-3">Quick Actions</h3>
                    <div className="grid grid-cols-2 gap-2">
                      {quickActions.map((action, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleQuickAction(action.query)}
                          className={`group ${idx >= 2 && !showAllActions ? "hidden sm:block" : ""} rounded-lg border border-slate-800/70 bg-gradient-to-br from-[#0e1614]/90 to-[#0b1211]/80 p-2 text-left sm:p-3 transition-all duration-200 hover:-translate-y-[1px] hover:border-emerald-800/45 hover:from-[#111a18] hover:to-[#0d1513]`}
                        >
                          <div className="flex items-center gap-2 sm:items-start sm:gap-2.5">
                            <div className="shrink-0 rounded-md bg-emerald-900/30 p-1 text-emerald-300 sm:p-1.5 transition-colors group-hover:bg-emerald-800/40 group-hover:text-emerald-100">
                              {action.icon}
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight text-slate-100 sm:mb-0.5 sm:text-xs">
                                {action.title}
                                <span className="text-emerald-300/80 opacity-0 transition-opacity group-hover:opacity-100">-&gt;</span>
                              </h4>
                              <p className="hidden text-[11px] leading-snug text-slate-400 sm:block">{action.description}</p>
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAllActions((prev) => !prev)}
                      className="mt-2 flex w-full items-center justify-center gap-1 text-[11px] font-medium text-slate-400 transition hover:text-emerald-200 sm:hidden"
                    >
                      {showAllActions ? "Show less" : "More suggestions"}
                      <ChevronDown size={14} className={`transition-transform duration-200 ${showAllActions ? "rotate-180" : ""}`} />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {messages.map((msg, idx) => (
              <div key={idx}>
                {msg.query ? (
                  <div className="animate-slideIn mb-4 flex items-start justify-end gap-3">
                    <div className="max-w-[85%] rounded-xl rounded-tr-sm border border-emerald-700/40 bg-gradient-to-br from-emerald-800/75 to-emerald-950/90 p-3.5 shadow-xl md:max-w-[75%]">
                      <p className="break-words text-sm leading-relaxed text-white/95">{msg.query}</p>
                    </div>
                    <div className="shrink-0 rounded-lg border border-slate-700/45 bg-slate-900/70 p-2 shadow-lg">
                      <User className="text-emerald-200" size={18} />
                    </div>
                  </div>
                ) : (
                  <div className="animate-slideIn mb-4 flex items-start gap-3">
                    <div className="shrink-0 rounded-lg border border-emerald-900/40 bg-black/45 p-2 shadow-lg">
                      <Bot className="text-emerald-300" size={18} />
                    </div>
                    <div className="max-w-[88%] rounded-xl rounded-tl-sm border border-emerald-900/35 bg-gradient-to-br from-[#0d1513]/90 to-[#0a1110]/80 p-4 shadow-xl md:max-w-[80%]">
                      {msg.summary && (
                        <p className="mb-2 text-sm font-semibold leading-relaxed text-emerald-100">
                          {msg.summary}
                        </p>
                      )}

                      {msg.body && (
                        <div className="mb-3 space-y-2.5">
                          {splitBodyParagraphs(msg.body).map((paragraph, paragraphIdx) => (
                            <p
                              key={`${idx}-paragraph-${paragraphIdx}`}
                              className="text-sm leading-relaxed text-slate-100/90"
                            >
                              {paragraph}
                            </p>
                          ))}
                        </div>
                      )}

                      {!msg.summary && !msg.body && (
                        <p className="mb-3 text-sm leading-relaxed text-slate-100/90">{msg.answer}</p>
                      )}

                      {Array.isArray(msg.highlights) && msg.highlights.length > 0 && (
                        <div className="mb-3 rounded-lg border border-emerald-900/35 bg-black/25 p-3">
                          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-emerald-200/80">
                            Key Takeaways
                          </p>
                          <ul className="space-y-1.5 text-sm text-slate-200/95">
                          {msg.highlights.map((point, pointIdx) => (
                            <li key={`${idx}-point-${pointIdx}`} className="flex items-start gap-2 leading-relaxed">
                              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-emerald-400/90" />
                              <span>{point}</span>
                            </li>
                          ))}
                          </ul>
                        </div>
                      )}

                      {/* {Array.isArray(msg.sources) && msg.sources.length > 0 && (
                        <div className="mt-2 border-t border-slate-700/60 pt-2.5">
                          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Sources</p>
                          <div className="flex flex-wrap gap-1.5">
                            {msg.sources.map((sourceItem, srcIdx) => (
                              <span
                                key={`${idx}-src-${srcIdx}`}
                                className="rounded-md border border-emerald-900/45 bg-black/45 px-2 py-1 text-[11px] text-emerald-100/90"
                              >
                                {renderSourceLabel(sourceItem)}
                              </span>
                            ))}
                          </div>
                        </div>
                      )} */}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isTyping && (
              <div className="animate-fadeIn mb-4 flex items-start gap-3">
                <div className="shrink-0 rounded-lg border border-emerald-900/40 bg-black/45 p-2 shadow-lg">
                  <Bot className="text-emerald-300" size={18} />
                </div>
                <div className="rounded-xl rounded-tl-sm border border-emerald-900/35 bg-gradient-to-br from-[#0d1513]/90 to-[#0a1110]/80 p-4 shadow-xl">
                  <div className="flex gap-1.5">
                    <div className="h-2 w-2 animate-bounce rounded-full bg-emerald-400/75" />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-emerald-400/75" style={{ animationDelay: "0.2s" }} />
                    <div className="h-2 w-2 animate-bounce rounded-full bg-emerald-400/75" style={{ animationDelay: "0.4s" }} />
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          <div className="border-t border-slate-800/80 bg-[#040706]/95 p-2.5 backdrop-blur-sm sm:p-4">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Ask me anything about finance..."
                  className="w-full rounded-xl border border-slate-700/70 bg-black/55 py-2.5 pl-3.5 pr-3.5 text-sm sm:py-3 sm:pl-4 sm:pr-4 text-slate-100 placeholder:text-slate-500 shadow-inner transition-all duration-200 focus:border-emerald-700/50 focus:bg-black/70 focus:outline-none"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={listening}
                />
              </div>
              <button
                type="button"
                onClick={handleSend}
                disabled={!query.trim() || listening}
                className="shrink-0 rounded-xl border border-emerald-800/45 bg-gradient-to-r from-emerald-800/90 to-teal-950/95 p-2.5 text-white sm:p-3 shadow-lg transition-all duration-200 hover:from-emerald-700/95 hover:to-teal-900/95 hover:shadow-[0_0_18px_rgba(16,185,129,0.2)] disabled:cursor-not-allowed disabled:opacity-40 active:scale-95"
              >
                <Send size={18} strokeWidth={2.5} />
              </button>
            </div>

            <p className="mt-2.5 hidden text-center text-xs text-slate-500 sm:block">
              Press <kbd className="rounded border border-slate-700/70 bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">Enter</kbd> to send
              {listening ? " | Listening..." : ""}
            </p>
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }

        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(10, 13, 12, 0.85);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(52, 211, 153, 0.22);
          border-radius: 10px;
        }

        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(52, 211, 153, 0.34);
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.45s ease-out;
        }

        .animate-slideIn {
          animation: slideIn 0.28s ease-out;
        }
      `}</style>
    </div>
  );
};

export default Chat;
