import { parsePhoneNumberFromString } from "libphonenumber-js/max";
import type { Finding, PhoneEvidence } from "@/lib/schemas";

const BD_OPERATORS: Record<string, string> = {
  "13": "Grameenphone", "17": "Grameenphone", "14": "Banglalink", "19": "Banglalink",
  "18": "Robi", "16": "Airtel (Robi)", "15": "Teletalk",
};

export function analysePhone(raw: string): PhoneEvidence {
  const findings: Finding[] = [];
  const cleaned = raw.replace(/[^\d+]/g, "");
  const p = parsePhoneNumberFromString(cleaned, "BD");
  if (!p) {
    if (/^\d{3,6}$/.test(cleaned)) {
      findings.push({ kind: "info", label: "Short code", detail: "This is a short service number. Real banks and operators use them, but check the number on the company's official website." });
    } else {
      findings.push({ kind: "red", label: "Not a valid phone number", detail: "This number doesn't match any real numbering plan." });
    }
    return { input: raw, valid: false, e164: null, country: null, type: null, operator: null, findings };
  }
  const valid = p.isValid();
  const type = p.getType() ?? null;
  let operator: string | null = null;
  if (p.country === "BD") {
    const nsn = p.nationalNumber.toString();
    operator = BD_OPERATORS[nsn.slice(0, 2)] ?? null;
  }
  if (!valid) findings.push({ kind: "red", label: "Not a valid phone number", detail: "The number has the wrong length or prefix for its country." });
  if (p.country && p.country !== "BD") {
    findings.push({ kind: "info", label: `Foreign number (${p.country})`, detail: "Calls or messages from abroad claiming to be a local bank, courier or operator are a common scam sign." });
  }
  if (type === "PREMIUM_RATE") findings.push({ kind: "red", label: "Premium-rate number", detail: "Calling or texting this number can cost a lot of money." });
  if (type === "MOBILE" && p.country === "BD") {
    findings.push({ kind: "info", label: "Personal mobile number", detail: "Banks, bKash and Nagad don't contact customers from ordinary personal mobile numbers asking for PINs or OTPs." });
  }
  return { input: raw, valid, e164: p.number, country: p.country ?? null, type, operator, findings };
}
