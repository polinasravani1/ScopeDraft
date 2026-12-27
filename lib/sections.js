// The proposal sections, in the order they appear on screen and in the PDF.
export const SECTIONS = [
  { key: "understanding", title: "Understanding of your need" },
  { key: "scope", title: "Scope of work" },
  { key: "deliverables", title: "Deliverables" },
  { key: "timeline", title: "Timeline" },
  { key: "fees", title: "Fees and payment terms" },
  { key: "fromClient", title: "What we need from you" },
  { key: "outOfScope", title: "Out of scope" },
  { key: "nextSteps", title: "Next steps" },
];

export const SERVICE_TYPES = [
  "Fractional CFO",
  "Debt or capital advisory",
  "M&A diligence",
  "Growth strategy",
  "PMO design",
  "Other",
];

export const TBC = "To be confirmed";

// Replace em and en dashes with plain punctuation.
export function cleanDashes(text) {
  return String(text ?? "")
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\u2013/g, "-");
}

export function countTbc(sections) {
  return sections.reduce(
    (n, s) => n + (s.body.match(/to be confirmed/gi) || []).length,
    0
  );
}
