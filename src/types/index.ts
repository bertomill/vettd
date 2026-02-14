export type RiskLevel = "HIGH" | "MEDIUM" | "LOW";

export type ReviewStatus = "pending" | "approved" | "commented" | "flagged";

export interface Highlight {
  id: string;
  text: string;           // exact text to highlight in the content
  risk: RiskLevel;
  reasoning: string;      // why this specific phrase needs review
  status: ReviewStatus;
  comment?: string;        // client's feedback on this highlight
}

export interface Section {
  id: string;
  title: string;
  content: string;
  lineStart: number;
  lineEnd: number;
}

export interface ScoredSection extends Section {
  risk: RiskLevel;
  reasoning: string;
  flaggedItems?: string[];
  highlights?: Highlight[];
}

export interface ReviewedSection extends ScoredSection {
  status: ReviewStatus;
  comment?: string;
  rewrittenContent?: string;
  changeSummary?: string;
}

export interface InstructionSet {
  id: string;
  title: string;
  rawContent: string;
  sections: ReviewedSection[];
  createdAt: string;
  clientName?: string;
}
