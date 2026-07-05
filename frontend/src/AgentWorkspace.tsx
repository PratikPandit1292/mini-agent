import React, { useState, useRef, useEffect } from "react";
import {
  Calculator,
  BookOpen,
  Clock,
  CloudSun,
  DollarSign,
  Circle,
  Copy,
  ExternalLink,
  Send,
  Sun,
  CloudRain,
  Cloud,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ToolName = "calculator" | "wikipedia" | "time" | "weather" | "currency";

interface CalculatorData {
  expression: string;
  result: string;
}

interface WikipediaData {
  title: string;
  extract: string;
  url: string;
}

interface TimeData {
  city: string;
  time: string;
  date: string;
  isDaytime: boolean;
}

interface WeatherData {
  city: string;
  tempC: number;
  condition: "sunny" | "cloudy" | "rainy";
  humidity: number;
}

interface CurrencyData {
  amount: number;
  from: string;
  to: string;
  converted: number;
  rate: number;
  trend: number[]; // 7-point sparkline, relative values
}

interface ToolCall {
  tool: ToolName;
  data: CalculatorData | WikipediaData | TimeData | WeatherData | CurrencyData;
}

interface Message {
  id: string;
  role: "user" | "agent";
  text?: string;
  toolCalls?: ToolCall[];
}

type AgentStatus = "idle" | "processing";

// ---------------------------------------------------------------------------
// Mock data — sample conversation showing every tool card
// ---------------------------------------------------------------------------

const MOCK_MESSAGES: Message[] = [
  { id: "m1", role: "user", text: "What's 1847 * 32, and pull up something on Alan Turing" },
  {
    id: "m2",
    role: "agent",
    text: "1847 times 32 is 59,104. Here's a summary on Alan Turing below.",
    toolCalls: [
      { tool: "calculator", data: { expression: "1847 * 32", result: "59104" } },
      {
        tool: "wikipedia",
        data: {
          title: "Alan Turing",
          extract:
            "English mathematician, computer scientist, and logician, widely considered the father of theoretical computer science. Formalized the concepts of algorithm and computation with the Turing machine.",
          url: "https://en.wikipedia.org/wiki/Alan_Turing",
        },
      },
    ],
  },
  { id: "m3", role: "user", text: "What's the weather and time in Tokyo, and convert 500 USD to JPY" },
  {
    id: "m4",
    role: "agent",
    text: "It's evening in Tokyo with clear skies. Here's the exchange breakdown for your conversion.",
    toolCalls: [
      { tool: "time", data: { city: "Tokyo", time: "9:42 PM", date: "5 July 2026", isDaytime: false } },
      { tool: "weather", data: { city: "Tokyo", tempC: 26, condition: "sunny", humidity: 58 } },
      {
        tool: "currency",
        data: {
          amount: 500,
          from: "USD",
          to: "JPY",
          converted: 74850,
          rate: 149.7,
          trend: [148.2, 148.6, 149.1, 148.9, 149.4, 149.6, 149.7],
        },
      },
    ],
  },
];

const TOOLS: { name: ToolName; label: string; icon: React.ReactNode }[] = [
  { name: "calculator", label: "Calculator", icon: <Calculator size={16} /> },
  { name: "wikipedia", label: "Wikipedia", icon: <BookOpen size={16} /> },
  { name: "time", label: "World clock", icon: <Clock size={16} /> },
  { name: "weather", label: "Weather", icon: <CloudSun size={16} /> },
  { name: "currency", label: "Currency", icon: <DollarSign size={16} /> },
];

// ---------------------------------------------------------------------------
// Tool cards
// ---------------------------------------------------------------------------

function CalculatorCard({ data }: { data: CalculatorData }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="relative overflow-hidden rounded-xl border border-white/5 bg-zinc-900/60 p-4">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "16px 16px",
        }}
      />
      <div className="relative flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Calculator</p>
          <p className="mt-2 font-mono text-sm text-zinc-400">{data.expression}</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-400">{data.result}</p>
        </div>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(data.result);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="flex items-center gap-1.5 rounded-md border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-zinc-300 transition hover:bg-white/10"
        >
          <Copy size={13} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
    </div>
  );
}

function WikipediaCard({ data }: { data: WikipediaData }) {
  return (
    <div className="flex gap-4 rounded-xl border border-white/5 bg-zinc-900/60 p-4">
      <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-lg border border-white/5 bg-gradient-to-br from-indigo-500/10 to-sky-500/10 text-zinc-600">
        <BookOpen size={24} />
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Wikipedia</p>
        <p className="mt-1 text-sm font-semibold text-zinc-100">{data.title}</p>
        <p className="mt-1 text-sm leading-relaxed text-zinc-400 line-clamp-6">{data.extract}</p>
        <a
          href={data.url}
          target="_blank"
          rel="noreferrer"
          className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300"
        >
          Read article <ExternalLink size={12} />
        </a>
      </div>
    </div>
  );
}

function TimeCard({ data }: { data: TimeData }) {
  return (
    <div className="rounded-xl border border-white/5 bg-zinc-900/60 p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{data.city}</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-zinc-100">{data.time}</p>
          <p className="text-xs text-zinc-500">{data.date}</p>
        </div>
        <Clock size={18} className="text-zinc-600" />
      </div>
      <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
        <div
          className="h-full rounded-full"
          style={{
            width: "100%",
            background: data.isDaytime
              ? "linear-gradient(to right, #fbbf24, #f59e0b)"
              : "linear-gradient(to right, #1e3a8a, #4338ca)",
          }}
        />
      </div>
      <p className="mt-1.5 text-[11px] text-zinc-500">{data.isDaytime ? "Daytime" : "Night"}</p>
    </div>
  );
}

function WeatherCard({ data }: { data: WeatherData }) {
  const styles = {
    sunny: { grad: "from-orange-400/25 to-amber-500/10", icon: <Sun size={22} className="text-amber-400" /> },
    cloudy: { grad: "from-slate-400/20 to-slate-600/10", icon: <Cloud size={22} className="text-slate-300" /> },
    rainy: { grad: "from-slate-600/25 to-indigo-900/20", icon: <CloudRain size={22} className="text-indigo-300" /> },
  }[data.condition];

  return (
    <div
      className={`rounded-xl border border-white/5 bg-gradient-to-br ${styles.grad} p-4 backdrop-blur-sm`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">{data.city}</p>
          <p className="mt-1 text-2xl font-semibold text-zinc-100">{data.tempC}°C</p>
          <p className="text-xs capitalize text-zinc-400">{data.condition}</p>
        </div>
        {styles.icon}
      </div>
      <p className="mt-3 text-[11px] text-zinc-400">Humidity {data.humidity}%</p>
    </div>
  );
}

function Sparkline({ points }: { points: number[] }) {
  const min = Math.min(...points);
  const max = Math.max(...points);
  const range = max - min || 1;
  const w = 100;
  const h = 28;
  const step = w / (points.length - 1);
  const path = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${i * step} ${h - ((p - min) / range) * h}`)
    .join(" ");

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-24" preserveAspectRatio="none">
      <path d={path} fill="none" stroke="#34d399" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function CurrencyCard({ data }: { data: CurrencyData }) {
  return (
    <div className="rounded-xl border border-white/5 bg-zinc-900/60 p-4">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Currency conversion</p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-white/5 bg-black/20 p-3">
          <p className="text-[11px] text-zinc-500">{data.from}</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-100">
            {data.amount.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
          <p className="text-[11px] text-emerald-400">{data.to}</p>
          <p className="mt-1 font-mono text-xl font-semibold text-emerald-400">
            {data.converted.toLocaleString()}
          </p>
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between">
        <p className="text-[11px] text-zinc-500">
          1 {data.from} = {data.rate} {data.to}
        </p>
        <Sparkline points={data.trend} />
      </div>
    </div>
  );
}

function ToolCard({ call }: { call: ToolCall }) {
  switch (call.tool) {
    case "calculator":
      return <CalculatorCard data={call.data as CalculatorData} />;
    case "wikipedia":
      return <WikipediaCard data={call.data as WikipediaData} />;
    case "time":
      return <TimeCard data={call.data as TimeData} />;
    case "weather":
      return <WeatherCard data={call.data as WeatherData} />;
    case "currency":
      return <CurrencyCard data={call.data as CurrencyData} />;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------------

function Sidebar({ status }: { status: AgentStatus }) {
  return (
    <aside className="flex w-60 flex-shrink-0 flex-col border-r border-white/5 bg-zinc-950/80 p-4">
      <div className="mb-6 flex items-center gap-2 px-1">
        <div className="h-6 w-6 rounded-md bg-gradient-to-br from-indigo-500 to-sky-500" />
        <span className="text-sm font-semibold text-zinc-100">mini-agent</span>
      </div>

      <p className="mb-2 px-1 text-[11px] font-medium uppercase tracking-wider text-zinc-600">
        Active tools
      </p>
      <div className="flex flex-col gap-0.5">
        {TOOLS.map((t) => (
          <div
            key={t.name}
            className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-zinc-400 transition hover:bg-white/5 hover:text-zinc-200"
          >
            <span className="text-zinc-500">{t.icon}</span>
            {t.label}
          </div>
        ))}
      </div>

      <div className="mt-auto rounded-lg border border-white/5 bg-white/[0.03] p-3">
        <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-zinc-600">
          Agent status
        </p>
        <div className="flex items-center gap-2">
          <Circle
            size={8}
            className={status === "processing" ? "animate-pulse fill-amber-400 text-amber-400" : "fill-emerald-400 text-emerald-400"}
          />
          <span className="text-sm font-medium text-zinc-300">
            {status === "processing" ? "Processing..." : "Idle"}
          </span>
        </div>
      </div>
    </aside>
  );
}

// ---------------------------------------------------------------------------
// Main workspace
// ---------------------------------------------------------------------------

const TOOL_NAME_MAP: Record<string, ToolName> = {
  calculator: "calculator",
  get_weather: "weather",
  get_current_time: "time",
  wikipedia_search: "wikipedia",
  convert_currency: "currency",
};

interface RawToolLog {
  tool: string;
  input: Record<string, unknown>;
  result: Record<string, unknown>;
}

export default function AgentWorkspace() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [status, setStatus] = useState<AgentStatus>("idle");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  const sendMessage = async () => {
    if (!input.trim() || status === "processing") return;

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setStatus("processing");

    try {
      const res = await fetch("http://127.0.0.1:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input }),
      });
      const data = await res.json();

      const toolCalls: ToolCall[] = (data.tool_logs as RawToolLog[]).map((log) => ({
        tool: TOOL_NAME_MAP[log.tool] ?? "calculator",
        data: log.result as never,
      }));

      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "agent", text: data.final_answer, toolCalls },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { id: crypto.randomUUID(), role: "agent", text: "Connection error — is the backend running on port 8000?" },
      ]);
    } finally {
      setStatus("idle");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") sendMessage();
  };

  return (
    <div className="flex h-screen w-full bg-slate-950 text-zinc-100">
      <Sidebar status={status} />

      <main className="relative flex flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-white/5 px-6 py-4">
          <div>
            <h1 className="text-sm font-semibold text-zinc-100">Agent workspace</h1>
            <p className="text-xs text-zinc-500">llama-3.1-8b-instant via groq</p>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center text-sm text-zinc-600">
              Ask something that needs a real tool — try "weather and time in Tokyo, convert 500 USD to JPY"
            </div>
          )}

          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[640px] ${msg.role === "user" ? "" : "w-full"}`}>
                {msg.text && (
                  <div
                    className={
                      msg.role === "user"
                        ? "rounded-2xl rounded-tr-sm bg-indigo-500/15 border border-indigo-400/20 px-4 py-2.5 text-sm text-zinc-100"
                        : "mb-3 text-sm leading-relaxed text-zinc-300"
                    }
                  >
                    {msg.text}
                  </div>
                )}

                {msg.toolCalls && msg.toolCalls.length > 0 && (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {msg.toolCalls.map((call, i) => (
                      <div key={i} className={call.tool === "calculator" || call.tool === "currency" ? "sm:col-span-2" : ""}>
                        <ToolCard call={call} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {status === "processing" && (
            <div className="text-sm text-zinc-500">Agent is thinking...</div>
          )}
        </div>

        <div className="border-t border-white/5 bg-slate-950/80 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 focus-within:border-indigo-400/40">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask the agent something..."
              disabled={status === "processing"}
              className="flex-1 bg-transparent text-sm text-zinc-100 placeholder-zinc-600 outline-none disabled:opacity-50"
            />
            <button
              onClick={sendMessage}
              disabled={status === "processing"}
              className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500 text-white transition hover:bg-indigo-400 disabled:opacity-50"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}