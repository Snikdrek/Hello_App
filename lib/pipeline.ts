import type { Part } from "@google/genai";
import { gatherEvidence, evidenceForPrompt } from "@/lib/evidence";
import { callJSON } from "@/lib/gemini";
import { ANALYST_SYSTEM, REVIEW_SYSTEM } from "@/lib/prompts";
import {
  AnalystResult, ReviewResult,
  type ActionResult, type AuditResult, type CheckRequest, type CheckResult, type Evidence, type Verdict,
} from "@/lib/schemas";

export const STEPS = [
  { id: "evidence", label: "Checking links, domains and numbers" },
  { id: "analyse", label: "Reading the content for scam patterns" },
  { id: "audit", label: "Getting an independent second opinion" },
  { id: "guide", label: "Writing guidance in English and Bangla" },
] as const;
export type StepId = (typeof STEPS)[number]["id"];
export type StepEvent = { type: "step"; id: StepId; status: "active" | "done" | "skipped"; note?: string };

const TYPE_LABEL: Record<CheckRequest["type"], string> = {
  link: "a link", message: "a text/SMS/chat message", email: "an email", phone: "a phone number", screenshot: "a screenshot",
};

function verdictFor(score: number): Verdict {
  return score >= 70 ? "scam" : score > 30 ? "suspicious" : "safe";
}

export async function runCheck(req: CheckRequest, emit: (e: StepEvent) => void): Promise<Omit<CheckResult, "id" | "createdAt" | "saved">> {
  const text = req.content.trim();

  // 1. Evidence computed by code (facts, not model output)
  emit({ type: "step", id: "evidence", status: "active" });
  let evidence: Evidence = await gatherEvidence(req.type, text);
  emit({ type: "step", id: "evidence", status: "done" });

  // 2. Analyst (vision when there's a screenshot)
  emit({ type: "step", id: "analyse", status: "active" });
  const parts: Part[] = [];
  if (req.image) parts.push({ inlineData: { mimeType: req.image.mimeType, data: req.image.data } });
  parts.push({
    text: `The user submitted ${TYPE_LABEL[req.type]}.\n\nINPUT:\n"""\n${text || "(see attached screenshot)"}\n"""\n\nVERIFIED EVIDENCE:\n${evidenceForPrompt(evidence)}`,
  });
  const analyst = await callJSON({ schema: AnalystResult, system: ANALYST_SYSTEM, parts, timeoutMs: 28_000 });
  const a = analyst.data;

  // Screenshots: now verify what the model read in the image
  if (req.image && (a.extracted_urls.length || a.extracted_phones.length || a.extracted_text)) {
    evidence = await gatherEvidence(req.type, a.extracted_text, { urls: a.extracted_urls, phones: a.extracted_phones });
  }
  emit({ type: "step", id: "analyse", status: "done" });

  // 3 + 4 in one call (saves free-tier quota): an independent reviewer checks
  // the analysis against the evidence, then writes guidance for its final verdict.
  emit({ type: "step", id: "audit", status: "active" });
  emit({ type: "step", id: "guide", status: "active" });
  const shared = `INPUT (${TYPE_LABEL[req.type]}):\n"""\n${text || a.extracted_text || "(screenshot)"}\n"""\n\nVERIFIED EVIDENCE:\n${evidenceForPrompt(evidence)}`;

  let audit: AuditResult | null = null;
  let action: ActionResult | null = null;
  try {
    const r = await callJSON({
      schema: ReviewResult,
      system: REVIEW_SYSTEM,
      parts: [{ text: `${shared}\n\nFIRST ANALYSIS (JSON):\n${JSON.stringify({ verdict: a.verdict, risk_score: a.risk_score, confidence: a.confidence, summary: a.summary, signals: a.signals, matched_patterns: a.matched_patterns })}` }],
      timeoutMs: 26_000,
      temperature: 0.2,
    });
    const { agrees, final_verdict, final_score, notes, ...guide } = r.data;
    audit = { agrees, final_verdict, final_score, notes };
    action = guide;
    emit({ type: "step", id: "audit", status: "done" });
    emit({ type: "step", id: "guide", status: "done" });
  } catch {
    emit({ type: "step", id: "audit", status: "skipped", note: "Second opinion unavailable" });
    emit({ type: "step", id: "guide", status: "skipped", note: "Guidance unavailable" });
  }

  const finalScore = audit ? audit.final_score : a.risk_score;
  const finalVerdict = audit ? audit.final_verdict : a.verdict;
  // Keep verdict and score consistent even if a model drifts
  const verdict = verdictFor(finalScore) === finalVerdict ? finalVerdict : verdictFor(finalScore);

  const sourceText = text || a.extracted_text;
  const flagged = a.flagged_phrases.filter((p) => p.trim().length > 1 && sourceText.includes(p)).slice(0, 6);

  return {
    input: { type: req.type, content: text, hadImage: Boolean(req.image) },
    verdict,
    score: finalScore,
    confidence: a.confidence,
    summary: a.summary,
    signals: [...a.signals].sort((x, y) => y.weight - x.weight),
    flaggedPhrases: flagged,
    matchedPatterns: a.matched_patterns.slice(0, 6),
    extractedText: a.extracted_text,
    evidence,
    audit: { agrees: audit?.agrees ?? true, analystVerdict: a.verdict, analystScore: a.risk_score, notes: audit?.notes ?? [] },
    action,
    model: analyst.model,
  };
}
