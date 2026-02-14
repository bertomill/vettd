"use client";

import { useEffect, useState, useCallback, useRef, use, forwardRef, Fragment } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { InstructionSet, ReviewedSection, RiskLevel, Highlight } from "@/types";

const riskColors: Record<RiskLevel, { bg: string; border: string; text: string; pill: string }> = {
  HIGH: { bg: "bg-red-100/80", border: "border-red-300", text: "text-red-700", pill: "bg-red-100 text-red-700" },
  MEDIUM: { bg: "bg-amber-100/70", border: "border-amber-300", text: "text-amber-700", pill: "bg-amber-100 text-amber-700" },
  LOW: { bg: "bg-emerald-100/60", border: "border-emerald-300", text: "text-emerald-700", pill: "bg-emerald-100 text-emerald-700" },
};

/* ── Render section content with inline highlights ── */
function HighlightedContent({
  content,
  highlights,
  activeHighlight,
  onHighlightClick,
}: {
  content: string;
  highlights: Highlight[];
  activeHighlight: string | null;
  onHighlightClick: (id: string) => void;
}) {
  if (!highlights || highlights.length === 0) {
    return (
      <pre className="text-[13px] font-mono whitespace-pre-wrap leading-[1.8] text-foreground/80">
        {content}
      </pre>
    );
  }

  // Sort highlights by their position in the content (first occurrence)
  const sorted = [...highlights]
    .map((h) => ({ ...h, index: content.indexOf(h.text) }))
    .filter((h) => h.index !== -1)
    .sort((a, b) => a.index - b.index);

  // Build segments: alternate between plain text and highlighted spans
  const segments: { type: "text" | "highlight"; content: string; highlight?: Highlight }[] = [];
  let cursor = 0;

  for (const h of sorted) {
    // Skip overlapping highlights
    if (h.index < cursor) continue;

    if (h.index > cursor) {
      segments.push({ type: "text", content: content.slice(cursor, h.index) });
    }
    segments.push({ type: "highlight", content: h.text, highlight: h });
    cursor = h.index + h.text.length;
  }

  if (cursor < content.length) {
    segments.push({ type: "text", content: content.slice(cursor) });
  }

  return (
    <pre className="text-[13px] font-mono whitespace-pre-wrap leading-[1.8] text-foreground/80">
      {segments.map((seg, i) => {
        if (seg.type === "text") {
          return <Fragment key={i}>{seg.content}</Fragment>;
        }

        const hl = seg.highlight!;
        const colors = riskColors[hl.risk];
        const isActive = activeHighlight === hl.id;
        const isDone = hl.status !== "pending";

        return (
          <mark
            key={hl.id}
            data-highlight-id={hl.id}
            onClick={(e) => {
              e.stopPropagation();
              onHighlightClick(hl.id);
            }}
            className={`
              relative cursor-pointer rounded-sm px-0.5 -mx-0.5 transition-all duration-200
              ${isDone
                ? "bg-emerald-100/60 border-b-2 border-emerald-400/40"
                : `${colors.bg} border-b-2 ${colors.border}`
              }
              ${isActive ? "ring-2 ring-primary/30 shadow-[0_0_8px_rgba(124,92,252,0.15)]" : "hover:brightness-95"}
            `}
            title={hl.reasoning}
          >
            {seg.content}
            {!isDone && (
              <span className={`absolute -top-1 -right-1 w-2 h-2 rounded-full ${hl.risk === "HIGH" ? "bg-red-500" : hl.risk === "MEDIUM" ? "bg-amber-500" : "bg-emerald-500"}`} />
            )}
          </mark>
        );
      })}
    </pre>
  );
}

/* ── Comment card for a highlight (Word-style) ── */
function HighlightCommentCard({
  highlight,
  onApprove,
  onComment,
  onFlag,
  submitting,
}: {
  highlight: Highlight;
  onApprove: () => void;
  onComment: (comment: string) => void;
  onFlag: () => void;
  submitting: boolean;
}) {
  const [comment, setComment] = useState("");
  const colors = riskColors[highlight.risk];
  const isDone = highlight.status !== "pending";

  return (
    <div className={`bg-white rounded-xl border shadow-[0_2px_12px_rgba(0,0,0,0.06)] overflow-hidden transition-all duration-200 ${isDone ? "border-emerald-200 opacity-70" : "border-border/60"}`}>
      {/* Risk header */}
      <div className={`px-3 py-2 ${isDone ? "bg-emerald-50" : colors.bg} border-b border-border/20`}>
        <div className="flex items-center justify-between">
          <span className={`text-[10px] font-semibold ${isDone ? "text-emerald-700" : colors.text}`}>
            {isDone
              ? (highlight.status === "approved" ? "Approved" : highlight.status === "flagged" ? "Flagged" : "Commented")
              : highlight.risk === "HIGH" ? "Needs review" : "Verify"
            }
          </span>
          {!isDone && (
            <span className={`${colors.pill} text-[9px] font-bold px-1.5 py-px rounded-full`}>
              {highlight.risk}
            </span>
          )}
        </div>
      </div>

      <div className="p-3 space-y-2">
        {/* AI reasoning */}
        <p className="text-[11px] text-muted-foreground leading-snug">
          {highlight.reasoning}
        </p>

        {/* Quoted text snippet */}
        <div className="text-[10px] font-mono bg-muted/30 rounded-md px-2 py-1.5 text-foreground/60 line-clamp-2 border-l-2 border-primary/20">
          &ldquo;{highlight.text.slice(0, 80)}{highlight.text.length > 80 ? "..." : ""}&rdquo;
        </div>

        {/* Client feedback display */}
        {highlight.comment && (
          <div className="bg-amber-50 rounded-md px-2 py-1.5 border border-amber-200/60">
            <p className="text-[10px] text-amber-900">{highlight.comment}</p>
          </div>
        )}

        {/* Actions */}
        {!isDone && (
          <>
            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Add a comment..."
              className="bg-muted/20 border-border/40 rounded-lg resize-none min-h-[48px] text-[11px] placeholder:text-muted-foreground/40 focus:ring-1 focus:ring-primary/20"
            />
            <div className="flex items-center gap-1.5">
              <button
                onClick={onFlag}
                disabled={submitting}
                className="text-[10px] text-red-500 hover:text-red-700 hover:bg-red-50 px-2 py-1 rounded-md transition-colors cursor-pointer"
              >
                Flag
              </button>
              <div className="flex-1" />
              {comment.trim() ? (
                <Button
                  size="sm"
                  onClick={() => {
                    onComment(comment);
                    setComment("");
                  }}
                  disabled={submitting}
                  className="rounded-full text-[10px] h-6 px-3 font-semibold cursor-pointer"
                >
                  {submitting ? "..." : "Comment"}
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={onApprove}
                  disabled={submitting}
                  className="rounded-full text-[10px] h-6 px-3 font-semibold bg-emerald-600 hover:bg-emerald-700 cursor-pointer"
                >
                  {submitting ? "..." : "Approve"}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ── Sidebar showing all documents ── */
function DocSidebar({
  currentId,
  open,
  onToggle,
}: {
  currentId: string;
  open: boolean;
  onToggle: () => void;
}) {
  const [docs, setDocs] = useState<InstructionSet[]>([]);

  useEffect(() => {
    fetch("/api/instructions")
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setDocs(data);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <button
        onClick={onToggle}
        className="fixed top-3 left-3 z-[60] w-8 h-8 rounded-lg bg-white/90 backdrop-blur border border-border/50 shadow-sm flex items-center justify-center hover:bg-muted transition-colors cursor-pointer"
        title={open ? "Close sidebar" : "Open sidebar"}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-muted-foreground">
          {open ? <path d="M15 18l-6-6 6-6" /> : <path d="M3 12h18M3 6h18M3 18h18" />}
        </svg>
      </button>

      <div className={`fixed top-0 left-0 h-full z-50 transition-transform duration-300 ease-in-out ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="h-full w-72 bg-white/95 backdrop-blur-md border-r border-border/40 shadow-[4px_0_24px_rgba(0,0,0,0.06)] flex flex-col">
          <div className="p-4 pt-5 border-b border-border/30">
            <Link href="/" className="flex items-center gap-2 cursor-pointer">
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-primary">
                  <path d="M9 12l2 2 4-4" />
                  <path d="M21 12c0 4.97-4.03 9-9 9s-9-4.03-9-9 4.03-9 9-9c1.46 0 2.84.35 4.06.97" />
                </svg>
              </div>
              <span className="text-sm font-bold">InstructReview</span>
            </Link>
          </div>
          <Link href="/" className="mx-3 mt-3 flex items-center gap-2 px-3 py-2 text-xs font-medium text-primary bg-primary/5 hover:bg-primary/10 rounded-lg transition-colors cursor-pointer">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New instruction set
          </Link>
          <div className="flex-1 overflow-y-auto p-3 space-y-1">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60 px-2 mb-2">Documents</p>
            {docs.length === 0 && <p className="text-xs text-muted-foreground/50 px-2">No documents yet</p>}
            {docs.map((doc) => {
              const isCurrent = doc.id === currentId;
              const totalHighlights = doc.sections.reduce((acc, s) => acc + (s.highlights?.length || 0), 0);
              const reviewedHighlights = doc.sections.reduce((acc, s) => acc + (s.highlights?.filter((h) => h.status !== "pending").length || 0), 0);
              return (
                <Link
                  key={doc.id}
                  href={`/review/${doc.id}`}
                  className={`block px-3 py-2.5 rounded-lg transition-colors cursor-pointer ${isCurrent ? "bg-primary/10 border border-primary/20" : "hover:bg-muted/60 border border-transparent"}`}
                >
                  <p className={`text-xs font-medium leading-snug line-clamp-2 ${isCurrent ? "text-primary" : "text-foreground"}`}>{doc.title}</p>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-[10px] text-muted-foreground">{reviewedHighlights}/{totalHighlights} reviewed</span>
                  </div>
                  {doc.clientName && <p className="text-[10px] text-muted-foreground/60 mt-0.5">{doc.clientName}</p>}
                </Link>
              );
            })}
          </div>
        </div>
      </div>
      {open && <div className="fixed inset-0 z-40 bg-black/10" onClick={onToggle} />}
    </>
  );
}

export default function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [data, setData] = useState<InstructionSet | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeHighlight, setActiveHighlight] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const commentPanelRef = useRef<HTMLDivElement>(null);

  const fetchData = useCallback(async () => {
    const res = await fetch(`/api/instructions?id=${id}`, { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      console.log("[REVIEW] Fetched data, highlights per section:", json.sections?.map((s: { title: string; highlights?: unknown[] }) => `${s.title}: ${s.highlights?.length ?? 0}`));
      setData(json);
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Scroll comment card into view when highlight is clicked
  useEffect(() => {
    if (!activeHighlight || !commentPanelRef.current) return;
    const card = commentPanelRef.current.querySelector(`[data-comment-for="${activeHighlight}"]`);
    if (card) card.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeHighlight]);

  const allHighlights = data?.sections.flatMap((s) => (s.highlights || []).map((h) => ({ ...h, sectionId: s.id, sectionTitle: s.title }))) || [];
  const totalHighlights = allHighlights.length;
  const reviewedHighlights = allHighlights.filter((h) => h.status !== "pending").length;
  const pendingHighlights = totalHighlights - reviewedHighlights;
  const progressPercent = totalHighlights > 0 ? (reviewedHighlights / totalHighlights) * 100 : 0;

  function scrollToNextPending() {
    const next = allHighlights.find((h) => h.status === "pending");
    if (next) {
      setActiveHighlight(next.id);
      const el = document.querySelector(`[data-highlight-id="${next.id}"]`);
      if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  function copyReviewLink() {
    navigator.clipboard.writeText(`${window.location.origin}/review/${id}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function submitHighlightFeedback(sectionId: string, highlightId: string, status: "approved" | "commented" | "flagged", comment?: string) {
    setSubmitting(highlightId);
    await fetch("/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ instructionSetId: id, sectionId, highlightId, status, comment }),
    });
    await fetchData();
    setSubmitting(null);

    // Auto-advance to next pending highlight
    setTimeout(() => {
      const updated = data?.sections.flatMap((s) => (s.highlights || []).map((h) => ({ ...h, sectionId: s.id }))) || [];
      const currentIdx = updated.findIndex((h) => h.id === highlightId);
      const next = updated.slice(currentIdx + 1).find((h) => h.status === "pending");
      if (next) {
        setActiveHighlight(next.id);
        const el = document.querySelector(`[data-highlight-id="${next.id}"]`);
        if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }, 300);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-muted-foreground">Loading document...</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg font-semibold mb-2">Review not found</p>
          <Link href="/" className="text-sm text-primary hover:underline cursor-pointer">Go back to upload</Link>
        </div>
      </div>
    );
  }

  const allDone = pendingHighlights === 0 && reviewedHighlights > 0;

  return (
    <div className="min-h-screen bg-[#F8F7FC]">
      <DocSidebar currentId={id} open={sidebarOpen} onToggle={() => setSidebarOpen(!sidebarOpen)} />

      {/* Sticky header */}
      <header className="bg-white/90 backdrop-blur-md sticky top-0 z-30 border-b border-border/40">
        <div className="max-w-[1200px] mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5 pl-8">
            <div>
              <p className="text-sm font-bold leading-none">{data.title}</p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {data.clientName ? `Review for ${data.clientName}` : "Review"} &middot; {totalHighlights} items to review
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Button variant="outline" size="sm" onClick={copyReviewLink} className="rounded-full text-[11px] font-medium h-8 cursor-pointer border-border/60">
              {copied ? "Copied!" : "Share link"}
            </Button>
            <div className="text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground">{reviewedHighlights}</span>/{totalHighlights} reviewed
            </div>
            {pendingHighlights > 0 && (
              <Button size="sm" onClick={scrollToNextPending} className="rounded-full text-[11px] font-semibold h-8 px-4 shadow-[0_2px_8px_rgba(124,92,252,0.15)] cursor-pointer">
                Next to review ({pendingHighlights})
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="ml-1"><path d="M6 9l6 6 6-6" /></svg>
              </Button>
            )}
          </div>
        </div>
        <div className="max-w-[1200px] mx-auto px-6">
          <Progress value={progressPercent} className="h-[3px] -mb-px" />
        </div>
      </header>

      {/* Two-column layout: document + comment panel */}
      <div className="max-w-[1200px] mx-auto px-6 py-8 flex gap-6">
        {/* Left: Document */}
        <main className="flex-1 min-w-0">
          {allDone && (
            <div className="mb-6 bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-center gap-4 animate-fade-in-up">
              <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-emerald-600">
                  <path d="M9 12l2 2 4-4" /><circle cx="12" cy="12" r="10" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-semibold text-emerald-900">Review complete</p>
                <p className="text-xs text-emerald-700">All highlighted items have been reviewed. Your feedback has been submitted.</p>
              </div>
            </div>
          )}

          <div className="bg-white rounded-2xl shadow-[0_1px_20px_rgba(124,92,252,0.06)] border border-border/30">
            {/* Document title */}
            <div className="px-10 pt-10 pb-6 border-b border-border/30">
              <h1 className="text-2xl font-bold tracking-tight mb-1">{data.title}</h1>
              <p className="text-xs text-muted-foreground">
                {data.sections.length} sections &middot; {totalHighlights} highlights &middot; {pendingHighlights} pending review
              </p>
            </div>

            {/* Sections with inline highlights */}
            <div className="divide-y divide-border/20">
              {data.sections.map((section) => (
                <div key={section.id} className="px-10 py-6">
                  <h2 className="text-base font-bold tracking-tight mb-3">{section.title}</h2>
                  <HighlightedContent
                    content={section.rewrittenContent || section.content}
                    highlights={section.highlights || []}
                    activeHighlight={activeHighlight}
                    onHighlightClick={(hlId) => setActiveHighlight(hlId === activeHighlight ? null : hlId)}
                  />
                </div>
              ))}
            </div>
          </div>
        </main>

        {/* Right: Comment panel (Word-style) */}
        <aside ref={commentPanelRef} className="w-72 shrink-0 space-y-3 sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto hidden lg:block">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              Review items ({pendingHighlights} pending)
            </p>
          </div>

          {allHighlights.map((hl) => (
            <div
              key={hl.id}
              data-comment-for={hl.id}
              onClick={() => {
                setActiveHighlight(hl.id);
                const el = document.querySelector(`[data-highlight-id="${hl.id}"]`);
                if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
              }}
              className={`cursor-pointer transition-all duration-200 ${activeHighlight === hl.id ? "scale-[1.02]" : "opacity-80 hover:opacity-100"}`}
            >
              <HighlightCommentCard
                highlight={hl}
                onApprove={() => submitHighlightFeedback(hl.sectionId, hl.id, "approved")}
                onComment={(comment) => submitHighlightFeedback(hl.sectionId, hl.id, "commented", comment)}
                onFlag={() => submitHighlightFeedback(hl.sectionId, hl.id, "flagged")}
                submitting={submitting === hl.id}
              />
            </div>
          ))}

          {allHighlights.length === 0 && (
            <div className="text-center py-8">
              <p className="text-xs text-muted-foreground/50">No highlights found</p>
              <p className="text-[10px] text-muted-foreground/40 mt-1">This document has no items requiring review</p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
