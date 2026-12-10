import { z } from "zod";

export const INPUT_TYPES = ["link", "message", "email", "phone", "screenshot"] as const;
export type InputType = (typeof INPUT_TYPES)[number];

export const VERDICTS = ["safe", "suspicious", "scam"] as const;
export type Verdict = (typeof VERDICTS)[number];

/** Request body for POST /api/check */
export const CheckRequest = z
  .object({
    type: z.enum(INPUT_TYPES),
    content: z.string().max(10_000, "Text is too long (10,000 characters max).").optional().default(""),
    image: z
      .object({
        mimeType: z.enum(["image/jpeg", "image/png", "image/webp"]),
        data: z.string().min(1), // base64, no data: prefix
      })
      .optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "screenshot" && !v.image) {
      ctx.addIssue({ code: "custom", message: "Attach a screenshot to check.", path: ["image"] });
    }
    if (v.type !== "screenshot" && !v.content.trim()) {
      ctx.addIssue({ code: "custom", message: "Paste something to check.", path: ["content"] });
    }
  });
export type CheckRequest = z.infer<typeof CheckRequest>;

/* ---------- LLM output schemas ---------- */

export const AnalystResult = z.object({
  verdict: z.enum(VERDICTS),
  risk_score: z.number().int().min(0).max(100),
  confidence: z.number().min(0).max(1),
  summary: z.string().describe("One or two calm, plain-language sentences explaining the verdict."),
  signals: z
    .array(
      z.object({
        kind: z.enum(["red", "green"]),
        title: z.string().describe("Short label, max 8 words."),
        detail: z.string().describe("One plain sentence a non-technical person understands."),
        weight: z.number().int().min(1).max(5).describe("How much this signal matters, 5 = most."),
      }),
    )
    .describe("Red flags and green signals, most important first."),
  flagged_phrases: z
    .array(z.string())
    .describe("Exact substrings copied verbatim from the input text that are red flags. Empty if none."),
  matched_patterns: z
    .array(z.string())
    .describe("Known scam patterns this matches, e.g. 'OTP theft', 'Fake prize', 'Delivery fee SMS'."),
  extracted_text: z.string().describe("For screenshots: the text you can read in the image. Otherwise empty."),
  extracted_urls: z.array(z.string()).describe("URLs or domains visible in a screenshot. Otherwise empty."),
  extracted_phones: z.array(z.string()).describe("Phone numbers visible in a screenshot. Otherwise empty."),
});
export type AnalystResult = z.infer<typeof AnalystResult>;

export const AuditResult = z.object({
  agrees: z.boolean(),
  final_verdict: z.enum(VERDICTS),
  final_score: z.number().int().min(0).max(100),
  notes: z
    .array(z.string())
    .describe("Short notes on anything the first analysis got wrong, overstated or missed. Empty if it is sound."),
});
export type AuditResult = z.infer<typeof AuditResult>;

export const ActionResult = z.object({
  bangla_explanation: z.string().describe("Explanation in simple Bangla (Bengali script), 3-5 sentences."),
  next_steps: z
    .array(z.object({ action: z.string(), detail: z.string() }))
    .describe("3-5 concrete next steps, most important first."),
  report_draft: z.string().describe("A short report the user can send to the right authority or company."),
  report_targets: z.array(z.string()).describe("Who to send the report to."),
});
export type ActionResult = z.infer<typeof ActionResult>;

/** Second AI call: independent review + guidance, in one request to save quota. */
export const ReviewResult = AuditResult.extend(ActionResult.shape);
export type ReviewResult = z.infer<typeof ReviewResult>;

/* ---------- Evidence (computed by code, never by the model) ---------- */

export type Finding = { kind: "red" | "green" | "info"; label: string; detail: string };

export type UrlEvidence = {
  input: string;
  href: string | null;
  protocol: string | null;
  hostname: string | null;
  registrableDomain: string | null;
  subdomain: string | null;
  tld: string | null;
  path: string;
  /** The part of the URL to highlight as risky, if any */
  riskyPart: string | null;
  domainAgeDays: number | null;
  registeredOn: string | null;
  registrar: string | null;
  rdapChecked: boolean;
  findings: Finding[];
};

export type PhoneEvidence = {
  input: string;
  valid: boolean;
  e164: string | null;
  country: string | null;
  type: string | null;
  operator: string | null;
  findings: Finding[];
};

export type EmailEvidence = {
  from: string | null;
  fromDomain: string | null;
  displayName: string | null;
  replyTo: string | null;
  domainAgeDays: number | null;
  findings: Finding[];
};

export type Evidence = {
  urls: UrlEvidence[];
  phones: PhoneEvidence[];
  email: EmailEvidence | null;
};

export type CheckResult = {
  id: string;
  createdAt: string;
  input: { type: InputType; content: string; hadImage: boolean };
  verdict: Verdict;
  score: number;
  confidence: number;
  summary: string;
  signals: AnalystResult["signals"];
  flaggedPhrases: string[];
  matchedPatterns: string[];
  extractedText: string;
  evidence: Evidence;
  audit: { agrees: boolean; analystVerdict: Verdict; analystScore: number; notes: string[] };
  action: ActionResult | null;
  model: string;
  saved: boolean;
};

export function toGeminiSchema(schema: z.ZodType): unknown {
  const json = z.toJSONSchema(schema) as Record<string, unknown>;
  delete json.$schema;
  return json;
}
