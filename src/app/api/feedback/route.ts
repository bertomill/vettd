import { NextRequest, NextResponse } from "next/server";
import { getInstructionSet, saveInstructionSet } from "@/lib/store";
import { ReviewStatus } from "@/types";

export async function POST(request: NextRequest) {
  const { instructionSetId, sectionId, highlightId, status, comment } = await request.json();

  if (!instructionSetId || !status) {
    return NextResponse.json(
      { error: "instructionSetId and status are required" },
      { status: 400 }
    );
  }

  const instructionSet = getInstructionSet(instructionSetId);
  if (!instructionSet) {
    return NextResponse.json({ error: "Instruction set not found" }, { status: 404 });
  }

  // Per-highlight feedback
  if (highlightId && sectionId) {
    const section = instructionSet.sections.find((s) => s.id === sectionId);
    if (!section) {
      return NextResponse.json({ error: "Section not found" }, { status: 404 });
    }
    const highlight = section.highlights?.find((h) => h.id === highlightId);
    if (!highlight) {
      return NextResponse.json({ error: "Highlight not found" }, { status: 404 });
    }
    highlight.status = status as ReviewStatus;
    if (comment) highlight.comment = comment;

    // Update section status based on highlights
    const allHighlights = section.highlights || [];
    const allReviewed = allHighlights.every((h) => h.status !== "pending");
    if (allReviewed && allHighlights.length > 0) {
      const hasComments = allHighlights.some((h) => h.status === "commented");
      const hasFlagged = allHighlights.some((h) => h.status === "flagged");
      section.status = hasFlagged ? "flagged" : hasComments ? "commented" : "approved";
    }

    saveInstructionSet(instructionSet);
    return NextResponse.json({ success: true, section });
  }

  // Legacy per-section feedback
  if (sectionId) {
    const sectionIndex = instructionSet.sections.findIndex((s) => s.id === sectionId);
    if (sectionIndex === -1) {
      return NextResponse.json({ error: "Section not found" }, { status: 404 });
    }

    instructionSet.sections[sectionIndex] = {
      ...instructionSet.sections[sectionIndex],
      status: status as ReviewStatus,
      comment: comment || instructionSet.sections[sectionIndex].comment,
    };

    // Also mark all highlights as the same status
    const highlights = instructionSet.sections[sectionIndex].highlights || [];
    for (const h of highlights) {
      if (h.status === "pending") {
        h.status = status as ReviewStatus;
      }
    }

    saveInstructionSet(instructionSet);
    return NextResponse.json({ success: true, section: instructionSet.sections[sectionIndex] });
  }

  return NextResponse.json({ error: "sectionId is required" }, { status: 400 });
}
