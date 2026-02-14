import { NextRequest, NextResponse } from "next/server";
import { Section } from "@/types";
import { saveInstructionSet } from "@/lib/store";

function parseSections(text: string): Section[] {
  const lines = text.split("\n");
  const sections: Section[] = [];
  let currentSection: Partial<Section> | null = null;
  let contentLines: string[] = [];
  let sectionIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const isHeading =
      /^#{1,4}\s+/.test(line) ||
      /^\d+\.\s+[A-Z]/.test(line) ||
      /^[A-Z][A-Z\s]{3,}:?\s*$/.test(line.trim());

    if (isHeading) {
      if (currentSection && contentLines.length > 0) {
        sections.push({
          ...currentSection,
          content: contentLines.join("\n").trim(),
          lineEnd: i - 1,
        } as Section);
      }
      sectionIndex++;
      const title = line.replace(/^#{1,4}\s+/, "").replace(/^\d+\.\s+/, "").trim();
      currentSection = {
        id: `section-${sectionIndex}`,
        title,
        lineStart: i + 1,
      };
      contentLines = [];
    } else {
      contentLines.push(line);
    }
  }

  if (currentSection && contentLines.length > 0) {
    sections.push({
      ...currentSection,
      content: contentLines.join("\n").trim(),
      lineEnd: lines.length,
    } as Section);
  }

  // If no headings found, treat the whole thing as one section
  if (sections.length === 0) {
    sections.push({
      id: "section-1",
      title: "Full Document",
      content: text.trim(),
      lineStart: 1,
      lineEnd: lines.length,
    });
  }

  return sections;
}

export async function POST(request: NextRequest) {
  const { content, title, clientName } = await request.json();

  if (!content) {
    return NextResponse.json({ error: "Content is required" }, { status: 400 });
  }

  const sections = parseSections(content);
  const id = crypto.randomUUID();

  saveInstructionSet({
    id,
    title: title || "Untitled Instruction Set",
    rawContent: content,
    sections: sections.map((s) => ({
      ...s,
      risk: "MEDIUM" as const,
      reasoning: "",
      status: "pending" as const,
    })),
    createdAt: new Date().toISOString(),
    clientName,
  });

  return NextResponse.json({ id, sections, sectionCount: sections.length });
}
