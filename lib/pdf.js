// Builds a clean A4 PDF of the proposal in the browser.
// Leaves out the buttons and the "Check before sending" list.

const NAVY = [11, 37, 69];
const TEXT = [34, 34, 34];
const MUTED = [100, 110, 125];
const ACCENT = [14, 124, 134];

// The built-in PDF font only covers basic Latin characters.
function safe(text) {
  return String(text ?? "")
    .replace(/\u20B9\s*/g, "INR ")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, ", ")
    .replace(/\u2013/g, "-")
    .replace(/\u2022/g, "-")
    .replace(/[^\x09\x0A\x0D\x20-\x7E\u00A0-\u00FF]/g, "");
}

export function formatDate(iso) {
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export async function downloadPdf(proposal) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageW = doc.internal.pageSize.getWidth();
  const pageH = doc.internal.pageSize.getHeight();
  const margin = 20;
  const width = pageW - margin * 2;
  const bottom = pageH - 22;
  let y = margin + 4;

  const ensure = (h) => {
    if (y + h > bottom) {
      doc.addPage();
      y = margin;
    }
  };

  // Header
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...NAVY);
  doc.splitTextToSize(safe(proposal.firm), width).forEach((line) => {
    doc.text(line, margin, y);
    y += 8;
  });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(13);
  doc.setTextColor(...TEXT);
  doc.splitTextToSize(safe(`Proposal for ${proposal.client}`), width).forEach((line) => {
    doc.text(line, margin, y);
    y += 6.5;
  });

  doc.setFontSize(10.5);
  doc.setTextColor(...MUTED);
  doc.text(safe(`${proposal.serviceType}  |  ${formatDate(proposal.date)}`), margin, y);
  y += 5;

  doc.setDrawColor(...ACCENT);
  doc.setLineWidth(0.8);
  doc.line(margin, y, margin + 30, y);
  y += 10;

  // Sections
  const lineH = 5.6;
  for (const section of proposal.sections) {
    ensure(18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...NAVY);
    doc.text(safe(section.title), margin, y);
    y += 7;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(11);
    doc.setTextColor(...TEXT);

    const paragraphs = safe(section.body).split(/\n/);
    for (const raw of paragraphs) {
      const p = raw.trim();
      if (!p) {
        y += 2;
        continue;
      }
      const bullet = /^[-*]\s+/.test(p);
      const text = bullet ? p.replace(/^[-*]\s+/, "") : p;
      const indent = bullet ? 5 : 0;
      const lines = doc.splitTextToSize(text, width - indent);
      lines.forEach((line, i) => {
        ensure(lineH);
        if (bullet && i === 0) doc.text("-", margin + 1, y);
        doc.text(line, margin + indent, y);
        y += lineH;
      });
      y += 1.2;
    }
    y += 6;
  }

  // Footer with page numbers
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...MUTED);
    doc.text(safe(`${proposal.firm}  |  Proposal for ${proposal.client}`), margin, pageH - 12, {
      maxWidth: width - 25,
    });
    doc.text(`Page ${i} of ${pages}`, pageW - margin, pageH - 12, { align: "right" });
  }

  const slug = safe(proposal.client).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "client";
  doc.save(`Proposal-${slug}.pdf`);
}
