import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getInstructionSet, saveInstructionSet } from "@/lib/store";

const client = new Anthropic();

const REWRITE_PROMPT = `You are an expert AI instruction writer. A subject matter expert has reviewed a section of an AI agent's instruction set and provided feedback.

Rewrite the section incorporating their feedback. Maintain the same tone and format as the original. Only change what the feedback asks for.

Original section title: {{TITLE}}
Original content:
{{CONTENT}}

Client feedback:
{{FEEDBACK}}

Return ONLY valid JSON:
{"rewrittenContent": "the full rewritten section", "changeSummary": "brief description of what changed"}`;

export async function POST(request: NextRequest) {
  const { instructionSetId, sectionId } = await request.json();

  if (!instructionSetId || !sectionId) {
    return NextResponse.json(
      { error: "instructionSetId and sectionId are required" },
      { status: 400 }
    );
  }

  const instructionSet = getInstructionSet(instructionSetId);
  if (!instructionSet) {
    return NextResponse.json({ error: "Instruction set not found" }, { status: 404 });
  }

  const section = instructionSet.sections.find((s) => s.id === sectionId);
  if (!section) {
    return NextResponse.json({ error: "Section not found" }, { status: 404 });
  }

  if (!section.comment) {
    return NextResponse.json({ error: "No feedback to rewrite from" }, { status: 400 });
  }

  const prompt = REWRITE_PROMPT
    .replace("{{TITLE}}", section.title)
    .replace("{{CONTENT}}", section.content)
    .replace("{{FEEDBACK}}", section.comment);

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 2000,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);

    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      const sectionIndex = instructionSet.sections.findIndex((s) => s.id === sectionId);
      instructionSet.sections[sectionIndex] = {
        ...section,
        rewrittenContent: parsed.rewrittenContent,
        changeSummary: parsed.changeSummary,
      };
      saveInstructionSet(instructionSet);

      return NextResponse.json({
        success: true,
        rewrittenContent: parsed.rewrittenContent,
        changeSummary: parsed.changeSummary,
      });
    }

    return NextResponse.json({ error: "Failed to parse rewrite response" }, { status: 500 });
  } catch (e) {
    console.error("Rewrite error:", e);
    return NextResponse.json({ error: "Rewrite failed" }, { status: 500 });
  }
}
