import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getInstructionSet, saveInstructionSet } from "@/lib/store";
import { RiskLevel, Highlight } from "@/types";

const client = new Anthropic();

const SCORING_PROMPT = `You are a meticulous risk-scoring engine for AI agent instruction sets used by enterprises. Analyze this section and identify SPECIFIC phrases or sentences that need expert review.

Think carefully about:
1. Could incorrect information here cause legal, financial, or safety harm?
2. Are there specific numbers, thresholds, or claims that a domain expert must verify?
3. Could this section create liability if wrong?
4. Does this contain compliance-critical requirements?

For each risky phrase, classify as:
- HIGH: Irreversible factual claims, legal/financial assertions, numerical thresholds, compliance requirements, safety-critical instructions, specific rates/fees/prices, data handling rules
- MEDIUM: Process steps with specific rules, conditional logic, escalation thresholds, specific behavioral instructions
- LOW: General guidance that is mostly standard/boilerplate

IMPORTANT: The "text" field must be an EXACT substring from the section content — copy it character-for-character. Pick the most specific phrase (a sentence or key clause, not the entire paragraph). Identify 2-6 highlights per section, focusing on what matters most.

Return ONLY valid JSON:
{
  "risk": "HIGH" | "MEDIUM" | "LOW",
  "reasoning": "One sentence about the overall section risk",
  "highlights": [
    {"text": "exact phrase from content", "risk": "HIGH" | "MEDIUM" | "LOW", "reasoning": "why this specific phrase needs expert review"}
  ]
}

Section title: {{TITLE}}
Section content:
{{CONTENT}}`;

const CROSS_REFERENCE_PROMPT = `You are validating the consistency of risk scores across an entire AI instruction set. Review these scored sections and check for:

1. Are the scores internally consistent? (e.g., if one compliance section is HIGH, similar ones should be too)
2. Did we miss any HIGH-risk items that should be flagged?
3. Are there cross-section dependencies that increase risk?

Here are the sections and their current scores:
{{SECTIONS}}

Return ONLY valid JSON array with any score adjustments needed:
[{"sectionId": "section-X", "adjustedRisk": "HIGH" | "MEDIUM" | "LOW", "reason": "why the score should change"}]

If no changes needed, return an empty array: []`;

export async function POST(request: NextRequest) {
  const { instructionSetId } = await request.json();

  if (!instructionSetId) {
    return NextResponse.json({ error: "instructionSetId is required" }, { status: 400 });
  }

  const instructionSet = getInstructionSet(instructionSetId);
  if (!instructionSet) {
    return NextResponse.json({ error: "Instruction set not found" }, { status: 404 });
  }

  // Pass 1: Score each section sequentially with extended thinking
  const scoredSections = [];
  for (const section of instructionSet.sections) {
    const prompt = SCORING_PROMPT
      .replace("{{TITLE}}", section.title)
      .replace("{{CONTENT}}", section.content);

    try {
      const response = await client.messages.create({
        model: "claude-sonnet-4-5-20250929",
        max_tokens: 16000,
        thinking: {
          type: "enabled",
          budget_tokens: 15000,
        },
        messages: [{ role: "user", content: prompt }],
      });

      // Extract the text response (skip thinking blocks)
      const textBlock = response.content.find((b) => b.type === "text");
      const text = textBlock?.type === "text" ? textBlock.text : "";
      console.log(`[SCORE] Section "${section.title}" — raw text length: ${text.length}`);
      console.log(`[SCORE] Raw text preview: ${text.slice(0, 300)}`);
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        console.log(`[SCORE] Parsed risk: ${parsed.risk}, highlights: ${parsed.highlights?.length ?? 0}`);

        // Build highlights with IDs
        // Try exact match, then try finding a close substring match
        const rawHighlights: { text: string; risk: string; reasoning: string }[] = parsed.highlights || [];

        const highlights: Highlight[] = rawHighlights
          .map((h, idx) => {
            let matchText = h.text;

            // Try exact match
            if (!section.content.includes(matchText)) {
              // Try trimmed match
              matchText = matchText.trim();
              if (!section.content.includes(matchText)) {
                // Try to find the first 40 chars as a substring anchor
                const anchor = matchText.slice(0, 40);
                const anchorIdx = section.content.indexOf(anchor);
                if (anchorIdx !== -1) {
                  // Found start — extract from content up to roughly the same length
                  matchText = section.content.slice(anchorIdx, anchorIdx + h.text.length);
                } else {
                  // Still include it but it won't be inline-highlighted (will show in sidebar only)
                  matchText = h.text;
                }
              }
            }

            return {
              id: `${section.id}-hl-${idx}`,
              text: matchText,
              risk: (h.risk as RiskLevel) || "MEDIUM",
              reasoning: h.reasoning || "",
              status: "pending" as const,
            };
          });

        console.log(`[SCORE] Final highlights for "${section.title}": ${highlights.length}`);
        for (const h of highlights) {
          console.log(`  [HL] "${h.text.slice(0, 60)}..." risk=${h.risk} match=${section.content.includes(h.text)}`);
        }
        scoredSections.push({
          ...section,
          risk: (parsed.risk as RiskLevel) || "MEDIUM",
          reasoning: parsed.reasoning || "Unable to determine reasoning",
          highlights,
        });
        continue;
      }
    } catch (e) {
      console.error(`[SCORE] ERROR scoring section ${section.id}:`, e);
      console.error(`[SCORE] Error details:`, e instanceof Error ? e.message : String(e));
    }

    scoredSections.push({
      ...section,
      risk: "MEDIUM" as RiskLevel,
      reasoning: "Scoring unavailable",
      highlights: [],
    });
  }

  // Pass 2: Cross-reference validation with extended thinking
  try {
    const sectionSummary = scoredSections
      .map((s) => `[${s.id}] "${s.title}" — Risk: ${s.risk} — Reasoning: ${s.reasoning}`)
      .join("\n");

    const crossRefPrompt = CROSS_REFERENCE_PROMPT.replace("{{SECTIONS}}", sectionSummary);

    const crossRefResponse = await client.messages.create({
      model: "claude-sonnet-4-5-20250929",
      max_tokens: 16000,
      thinking: {
        type: "enabled",
        budget_tokens: 12000,
      },
      messages: [{ role: "user", content: crossRefPrompt }],
    });

    const crossRefText = crossRefResponse.content.find((b) => b.type === "text");
    const text = crossRefText?.type === "text" ? crossRefText.text : "";
    const jsonMatch = text.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      const adjustments = JSON.parse(jsonMatch[0]);
      for (const adj of adjustments) {
        const section = scoredSections.find((s) => s.id === adj.sectionId);
        if (section && adj.adjustedRisk) {
          section.risk = adj.adjustedRisk as RiskLevel;
          section.reasoning = `${section.reasoning} [Cross-ref: ${adj.reason}]`;
        }
      }
    }
  } catch (e) {
    console.error("Cross-reference validation error:", e);
  }

  const totalHighlights = scoredSections.reduce((acc, s) => acc + (s.highlights?.length || 0), 0);
  console.log(`[SCORE] Total sections: ${scoredSections.length}, Total highlights: ${totalHighlights}`);
  instructionSet.sections = scoredSections;
  saveInstructionSet(instructionSet);

  const summary = {
    high: scoredSections.filter((s) => s.risk === "HIGH").length,
    medium: scoredSections.filter((s) => s.risk === "MEDIUM").length,
    low: scoredSections.filter((s) => s.risk === "LOW").length,
  };

  return NextResponse.json({
    id: instructionSetId,
    sections: scoredSections,
    summary,
  });
}
