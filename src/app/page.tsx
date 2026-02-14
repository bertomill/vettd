"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { SAMPLES } from "@/lib/sample-data";
import { AuroraBackground } from "@/components/ui/aurora-background";
import { WobbleCard } from "@/components/ui/wobble-card";

/* ── Scanning animation that shows AI reading through lines ── */
function ScanningOverlay({
  content,
  step,
}: {
  content: string;
  step: "parsing" | "scoring";
}) {
  const lines = content.split("\n");
  const [activeLine, setActiveLine] = useState(0);
  const [scoredLines, setScoredLines] = useState<Map<number, "high" | "medium" | "low">>(new Map());
  const scrollRef = useRef<HTMLDivElement>(null);
  const [passCount, setPassCount] = useState(1);

  // Advance the scanner through lines
  useEffect(() => {
    const speed = step === "parsing" ? 60 : 90;
    const interval = setInterval(() => {
      setActiveLine((prev) => {
        const next = prev + 1;
        if (next >= lines.length) {
          if (step === "scoring") setPassCount((p) => Math.min(p + 1, 3));
          return 0;
        }
        return next;
      });
    }, speed);
    return () => clearInterval(interval);
  }, [lines.length, step]);

  // In scoring phase, randomly "score" lines with color flashes
  useEffect(() => {
    if (step !== "scoring") return;
    const interval = setInterval(() => {
      setScoredLines((prev) => {
        const next = new Map(prev);
        const randomLine = Math.floor(Math.random() * lines.length);
        const hash = randomLine * 2654435761;
        const mod = hash % 3;
        const risk = mod === 0 ? "high" : mod === 1 ? "medium" : "low";
        next.set(randomLine, risk);
        return next;
      });
    }, 150);
    return () => clearInterval(interval);
  }, [step, lines.length]);

  // Auto-scroll to keep active line visible
  useEffect(() => {
    if (!scrollRef.current) return;
    const lineEl = scrollRef.current.querySelector(`[data-line="${activeLine}"]`) as HTMLElement;
    if (lineEl) {
      lineEl.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [activeLine]);

  const getLineStyle = useCallback(
    (i: number) => {
      if (step === "scoring" && scoredLines.has(i)) {
        const risk = scoredLines.get(i)!;
        if (risk === "high") return { bg: "bg-red-500/10", border: "border-l-red-500", badge: "HIGH", badgeColor: "bg-red-500/20 text-red-700" };
        if (risk === "medium") return { bg: "bg-amber-500/8", border: "border-l-amber-500", badge: "MED", badgeColor: "bg-amber-500/20 text-amber-700" };
        return { bg: "bg-emerald-500/8", border: "border-l-emerald-500", badge: "LOW", badgeColor: "bg-emerald-500/20 text-emerald-700" };
      }
      return null;
    },
    [step, scoredLines]
  );

  const highCount = [...scoredLines.values()].filter((r) => r === "high").length;
  const medCount = [...scoredLines.values()].filter((r) => r === "medium").length;
  const lowCount = [...scoredLines.values()].filter((r) => r === "low").length;

  return (
    <div className="flex-1 min-h-0 flex flex-col rounded-xl overflow-hidden bg-white border border-border/60 shadow-sm relative">
      {/* Top bar */}
      <div className="flex items-center justify-between px-3 py-2 bg-muted/40 border-b border-border/40 shrink-0">
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            <div className="w-2 h-2 rounded-full bg-red-400/60" />
            <div className="w-2 h-2 rounded-full bg-amber-400/60" />
            <div className="w-2 h-2 rounded-full bg-emerald-400/60" />
          </div>
          <span className="text-[10px] text-muted-foreground/50 font-mono ml-2">
            {step === "parsing" ? "instruction-parser.ai" : `risk-analyzer.ai — pass ${passCount}/3`}
          </span>
        </div>
        {step === "scoring" && (
          <div className="flex items-center gap-2">
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-red-100 text-red-600">{highCount} HIGH</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-amber-100 text-amber-600">{medCount} MED</span>
            <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-600">{lowCount} LOW</span>
          </div>
        )}
      </div>

      {/* Scrollable code area */}
      <div ref={scrollRef} className="flex-1 min-h-0 overflow-hidden relative bg-white">
        {/* Scan beam */}
        <div
          className="absolute left-0 right-0 h-10 pointer-events-none z-10 transition-all duration-75"
          style={{
            top: `${(activeLine / Math.max(lines.length, 1)) * 100}%`,
            background:
              step === "parsing"
                ? "linear-gradient(180deg, transparent, rgba(124,92,252,0.12), transparent)"
                : "linear-gradient(180deg, transparent, rgba(124,92,252,0.08), transparent)",
          }}
        />

        <div className="py-2">
          {lines.map((line, i) => {
            const isActive = i === activeLine;
            const style = getLineStyle(i);
            const isHeading = line.startsWith("#") || /^\d+\.\s+[A-Z]/.test(line);

            return (
              <div
                key={i}
                data-line={i}
                className={`
                  flex items-center gap-0 px-1 py-px transition-all duration-150 border-l-2
                  ${isActive ? "bg-primary/8 border-l-primary" : style ? `${style.bg} ${style.border}` : "border-l-transparent"}
                `}
              >
                <span className="text-[10px] text-muted-foreground/30 w-7 shrink-0 text-right tabular-nums select-none font-mono">
                  {i + 1}
                </span>
                <div className="w-px h-3.5 bg-border/30 mx-1.5 shrink-0" />
                <span
                  className={`text-[11px] font-mono leading-snug truncate flex-1 ${
                    isActive
                      ? "text-foreground"
                      : isHeading
                      ? "text-primary/70 font-semibold"
                      : style
                      ? "text-foreground/60"
                      : "text-foreground/30"
                  }`}
                >
                  {line || "\u00A0"}
                </span>
                {style && (
                  <span className={`text-[8px] font-bold font-mono px-1 py-px rounded shrink-0 ml-1 ${style.badgeColor}`}>
                    {style.badge}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Fade overlay at bottom */}
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-white to-transparent pointer-events-none" />
      </div>

      {/* Bottom status bar */}
      <div className="flex items-center gap-3 px-3 py-2 bg-muted/40 border-t border-border/40 shrink-0">
        <div className="relative w-3.5 h-3.5">
          <span className="absolute inset-0 rounded-full bg-primary/30 animate-ping" />
          <span className="relative block w-3.5 h-3.5 rounded-full bg-primary" />
        </div>
        <span className="text-[11px] font-medium text-foreground/70">
          {step === "parsing"
            ? `Parsing structure — line ${activeLine + 1} of ${lines.length}`
            : `Deep analysis pass ${passCount}/3 — ${scoredLines.size} of ${lines.length} lines scored`}
        </span>
        {step === "scoring" && (
          <div className="ml-auto flex items-center gap-1">
            <span className="text-[9px] text-muted-foreground/50 font-mono">extended thinking</span>
            <div className="flex gap-0.5">
              {[0, 1, 2].map((j) => (
                <div
                  key={j}
                  className="w-1 h-3 rounded-full bg-primary/50"
                  style={{
                    animation: `pulse 1s ease-in-out ${j * 0.15}s infinite`,
                  }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<"idle" | "parsing" | "scoring">("idle");

  async function handleSubmit() {
    if (!content.trim()) return;
    setLoading(true);
    setStep("parsing");

    try {
      const parseRes = await fetch("/api/parse", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, title: title || "Untitled", clientName }),
      });
      const parseData = await parseRes.json();

      setStep("scoring");
      await fetch("/api/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ instructionSetId: parseData.id }),
      });

      router.push(`/review/${parseData.id}`);
    } catch (err) {
      console.error(err);
      setLoading(false);
      setStep("idle");
    }
  }

  function loadSample(id: string) {
    const sample = SAMPLES.find((s) => s.id === id);
    if (sample) {
      setContent(sample.content);
      setTitle(sample.title);
      setClientName(sample.clientName);
    }
  }

  return (
    <AuroraBackground className="!h-screen overflow-hidden">
      {/* Fixed viewport — no page scroll */}
      <div className="relative z-10 h-full w-full max-w-6xl mx-auto px-6 py-6 flex flex-col">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 flex-1 min-h-0 overflow-hidden">
          {/* Left — Brand + Hero Image + How it works */}
          <div className="animate-fade-in-up space-y-6 overflow-hidden">
            {/* Brand */}
            <div className="flex items-center gap-3">
              <Image
                src="/vettd-logo.png"
                alt="Vettd"
                width={40}
                height={40}
                className="shrink-0"
              />
              <div>
                <h1 className="text-2xl font-bold tracking-tight">Vettd</h1>
                <p className="text-muted-foreground text-sm">
                  AI risk scoring surfaces only what clients need to review.
                </p>
              </div>
            </div>

            {/* Hero Image */}
            <div
              className="rounded-2xl overflow-hidden shadow-[0_4px_30px_rgba(124,92,252,0.12)]"
            >
              <Image
                src="/hero.png"
                alt="AI-powered document review — flowing pages transforming into approvals"
                width={1280}
                height={720}
                className="w-full h-auto"
                priority
              />
            </div>

            {/* How it works — wobble cards */}
            <div className="grid grid-cols-3 gap-3">
              <WobbleCard
                containerClassName="bg-[#7C5CFC]"
                className="!px-4 !py-5 !sm:px-5"
              >
                <div className="flex flex-col items-start gap-1">
                  <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">Step 1</span>
                  <h3 className="text-sm font-semibold text-white">Upload</h3>
                  <p className="text-[11px] text-white/70 leading-snug">
                    Paste instructions. AI parses into sections.
                  </p>
                </div>
              </WobbleCard>
              <WobbleCard
                containerClassName="bg-[#D97706]"
                className="!px-4 !py-5 !sm:px-5"
              >
                <div className="flex flex-col items-start gap-1">
                  <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">Step 2</span>
                  <h3 className="text-sm font-semibold text-white">Score</h3>
                  <p className="text-[11px] text-white/70 leading-snug">
                    Each section gets a risk score.
                  </p>
                </div>
              </WobbleCard>
              <WobbleCard
                containerClassName="bg-[#059669]"
                className="!px-4 !py-5 !sm:px-5"
              >
                <div className="flex flex-col items-start gap-1">
                  <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">Step 3</span>
                  <h3 className="text-sm font-semibold text-white">Review</h3>
                  <p className="text-[11px] text-white/70 leading-snug">
                    Client approves or comments inline.
                  </p>
                </div>
              </WobbleCard>
            </div>
          </div>

          {/* Right — Upload Card */}
          <div
            className="animate-fade-in-up bg-card rounded-2xl shadow-[0_2px_20px_rgba(124,92,252,0.08)] p-6 flex flex-col gap-4 min-h-0 overflow-hidden"
            style={{ animationDelay: "0.1s" }}
          >
            <div className="grid grid-cols-[2fr_1fr] gap-3">
              <div>
                <label className="block text-xs font-medium mb-1.5 text-foreground/70">
                  Instruction Set Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Customer Support Agent v2.4"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-muted/50 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all"
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1.5 text-foreground/70">
                  Client Name
                </label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Sarah Chen"
                  className="w-full px-3 py-2 rounded-xl border border-border bg-muted/50 text-sm placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 transition-all"
                />
              </div>
            </div>

            <div className="flex flex-col flex-1 min-h-0">
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-foreground/70">
                  {loading ? (step === "parsing" ? "Parsing sections..." : "AI scoring risk...") : "Paste Instruction Set"}
                </label>
                {!loading && (
                  <div className="flex items-center gap-1">
                    {SAMPLES.map((s) => (
                      <button
                        key={s.id}
                        onClick={() => loadSample(s.id)}
                        className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-muted hover:bg-primary/10 hover:text-primary text-muted-foreground transition-colors cursor-pointer"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              {loading && step !== "idle" ? (
                <ScanningOverlay content={content} step={step as "parsing" | "scoring"} />
              ) : (
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste your AI agent instruction set here..."
                  className="flex-1 min-h-0 overflow-y-auto font-mono text-sm leading-relaxed bg-muted/30 border-border rounded-xl resize-none focus:ring-2 focus:ring-primary/20 focus:border-primary/30 placeholder:text-muted-foreground/40"
                />
              )}
              {!loading && (
                <p className="text-[11px] text-muted-foreground mt-1.5 ml-1 shrink-0">
                  {content
                    ? `${content.split("\n").length} lines · ${content.length.toLocaleString()} characters`
                    : "Supports markdown headings, numbered sections, and plain text"}
                </p>
              )}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <Button
                onClick={handleSubmit}
                disabled={loading || !content.trim()}
                className="rounded-full px-6 font-semibold text-sm shadow-[0_4px_14px_rgba(124,92,252,0.25)] hover:shadow-[0_6px_20px_rgba(124,92,252,0.35)] transition-all cursor-pointer"
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                    {step === "parsing" ? "Parsing sections..." : "AI scoring risk..."}
                  </span>
                ) : (
                  "Analyze & Score"
                )}
              </Button>
              {loading && (
                <p className="text-xs text-muted-foreground animate-pulse-soft">
                  This may take a moment
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </AuroraBackground>
  );
}
