"use client";

import { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { InstructionSet, ReviewedSection, RiskLevel } from "@/types";

const riskConfig: Record<RiskLevel, { label: string; color: string; bg: string; pill: string }> = {
  HIGH: { label: "High Risk", color: "text-red-700", bg: "bg-red-50", pill: "bg-red-100 text-red-700" },
  MEDIUM: { label: "Medium", color: "text-amber-700", bg: "bg-amber-50", pill: "bg-amber-100 text-amber-700" },
  LOW: { label: "Low", color: "text-emerald-700", bg: "bg-emerald-50", pill: "bg-emerald-100 text-emerald-700" },
};

export default function DashboardPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    }>
      <DashboardContent />
    </Suspense>
  );
}

function DashboardContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [data, setData] = useState<InstructionSet | null>(null);
  const [loading, setLoading] = useState(true);
  const [rewriting, setRewriting] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fetchData = useCallback(async () => {
    if (!id) return;
    const res = await fetch(`/api/instructions?id=${id}`);
    if (res.ok) {
      setData(await res.json());
    }
    setLoading(false);
  }, [id]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function handleRewrite(sectionId: string) {
    if (!id) return;
    setRewriting(sectionId);
    await fetch("/api/rewrite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instructionSetId: id, sectionId }),
    });
    await fetchData();
    setRewriting(null);
  }

  function copyReviewLink() {
    const link = `${window.location.origin}/review/${id}`;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold mb-2">Instruction set not found</p>
          <Link href="/" className="text-sm text-primary hover:underline cursor-pointer">
            Go back to upload
          </Link>
        </div>
      </div>
    );
  }

  const summary = {
    high: data.sections.filter((s) => s.risk === "HIGH").length,
    medium: data.sections.filter((s) => s.risk === "MEDIUM").length,
    low: data.sections.filter((s) => s.risk === "LOW").length,
  };

  const reviewed = data.sections.filter((s) => s.status !== "pending").length;
  const total = data.sections.length;
  const progressPercent = total > 0 ? (reviewed / total) * 100 : 0;

  return (
    <div className="min-h-screen bg-background">
      {/* Top bar */}
      <header className="bg-card/80 backdrop-blur-md sticky top-0 z-50 border-b border-border/50">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                <path d="M9 12l2 2 4-4" />
                <path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9c1.46 0 2.84.35 4.06.97" />
              </svg>
            </div>
            <span className="text-sm font-bold">InstructReview</span>
          </Link>
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={copyReviewLink}
              className="rounded-full text-xs font-medium cursor-pointer border-border/60 hover:bg-muted transition-colors"
            >
              {copied ? "Copied!" : "Copy Review Link"}
            </Button>
            <Link href={`/review/${id}`}>
              <Button size="sm" className="rounded-full text-xs font-medium shadow-[0_2px_10px_rgba(124,92,252,0.2)] cursor-pointer">
                Open Client View
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-6 py-10">
        {/* Title */}
        <div className="mb-8 animate-fade-in-up">
          <h1 className="text-2xl font-bold tracking-tight mb-1">{data.title}</h1>
          <p className="text-sm text-muted-foreground">
            {data.clientName && <span>Client: {data.clientName} · </span>}
            {total} sections · Created {new Date(data.createdAt).toLocaleDateString()}
          </p>
        </div>

        {/* Summary Cards — Tiimo style with soft pastels */}
        <div className="grid grid-cols-4 gap-4 mb-10 animate-fade-in-up" style={{ animationDelay: "0.1s" }}>
          {/* Progress card */}
          <div className="bg-card rounded-2xl p-5 shadow-[0_1px_12px_rgba(124,92,252,0.06)] border border-border/40">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">Review Progress</p>
            <p className="text-3xl font-bold mb-3">{reviewed}<span className="text-lg text-muted-foreground font-normal">/{total}</span></p>
            <Progress value={progressPercent} className="h-2 rounded-full" />
          </div>

          {/* Risk count cards */}
          {(["HIGH", "MEDIUM", "LOW"] as RiskLevel[]).map((level) => {
            const config = riskConfig[level];
            const count = summary[level.toLowerCase() as keyof typeof summary];
            return (
              <div key={level} className={`${config.bg} rounded-2xl p-5 border border-transparent`}>
                <p className={`text-xs font-semibold uppercase tracking-wide mb-1 ${config.color}`}>
                  {config.label}
                </p>
                <p className="text-3xl font-bold">{count}</p>
                <p className="text-xs text-muted-foreground mt-1">
                  {count === 1 ? "section" : "sections"}
                </p>
              </div>
            );
          })}
        </div>

        {/* Sections List */}
        <div className="animate-fade-in-up" style={{ animationDelay: "0.2s" }}>
          <p className="text-xs font-semibold tracking-widest uppercase text-muted-foreground mb-4">
            All Sections
          </p>
          <div className="space-y-3">
            {data.sections.map((section, i) => (
              <SectionCard
                key={section.id}
                section={section}
                index={i}
                onRewrite={handleRewrite}
                rewriting={rewriting === section.id}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SectionCard({
  section,
  index,
  onRewrite,
  rewriting,
}: {
  section: ReviewedSection;
  index: number;
  onRewrite: (id: string) => void;
  rewriting: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  const config = riskConfig[section.risk];

  const statusLabel: Record<string, { text: string; style: string }> = {
    pending: { text: "Pending", style: "bg-muted text-muted-foreground" },
    approved: { text: "Approved", style: "bg-emerald-100 text-emerald-700" },
    commented: { text: "Has Feedback", style: "bg-amber-100 text-amber-700" },
    flagged: { text: "Flagged", style: "bg-red-100 text-red-700" },
  };

  const status = statusLabel[section.status] || statusLabel.pending;

  return (
    <div className="bg-card rounded-2xl shadow-[0_1px_8px_rgba(124,92,252,0.05)] border border-border/40 overflow-hidden transition-shadow hover:shadow-[0_2px_16px_rgba(124,92,252,0.1)]">
      <button
        className="w-full text-left px-5 py-4 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-muted-foreground/60 w-5">
              {String(index + 1).padStart(2, "0")}
            </span>
            <span className={`${config.pill} text-[11px] font-semibold px-2.5 py-0.5 rounded-full`}>
              {section.risk}
            </span>
            <span className="text-sm font-medium">{section.title}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className={`${status.style} text-[11px] font-medium px-2.5 py-0.5 rounded-full`}>
              {status.text}
            </span>
            <svg
              className={`w-4 h-4 text-muted-foreground/50 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </div>
        </div>
      </button>

      {expanded && (
        <div className="px-5 pb-5 space-y-4">
          <div className="bg-lavender-light/50 rounded-xl p-4">
            <p className="text-xs font-semibold text-primary/70 mb-1">AI Risk Reasoning</p>
            <p className="text-sm leading-relaxed">{section.reasoning}</p>
          </div>

          <div>
            <p className="text-xs font-semibold text-muted-foreground mb-2">Original Content</p>
            <pre className="text-sm font-mono bg-muted/30 border border-border/40 rounded-xl p-4 whitespace-pre-wrap leading-relaxed max-h-60 overflow-y-auto">
              {section.content}
            </pre>
          </div>

          {section.comment && (
            <div className="bg-amber-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-amber-700 mb-1">Client Feedback</p>
              <p className="text-sm leading-relaxed">{section.comment}</p>
            </div>
          )}

          {section.rewrittenContent && (
            <div className="bg-emerald-50 rounded-xl p-4">
              <p className="text-xs font-semibold text-emerald-700 mb-1">
                AI Rewrite {section.changeSummary && <span className="font-normal">— {section.changeSummary}</span>}
              </p>
              <pre className="text-sm font-mono whitespace-pre-wrap leading-relaxed mt-2">
                {section.rewrittenContent}
              </pre>
            </div>
          )}

          {section.comment && !section.rewrittenContent && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onRewrite(section.id)}
              disabled={rewriting}
              className="rounded-full text-xs cursor-pointer"
            >
              {rewriting ? (
                <span className="flex items-center gap-2">
                  <svg className="animate-spin h-3 w-3" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Rewriting...
                </span>
              ) : (
                "AI Rewrite from Feedback"
              )}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
