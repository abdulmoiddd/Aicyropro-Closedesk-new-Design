// src/lib/auditPdf.js
// Builds the free lead audit PDF in the browser. jsPDF is loaded only when the
// visitor downloads the report, so it is not part of the page load.
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://aicyro.pro").replace(/\/+$/, "");

const PRIMARY = [138, 43, 226]; // #8a2be2
const INK = [11, 2, 25]; // #0b0219
const TEXT = [50, 50, 55];
const MUTED = [110, 105, 125];
const LOSS = [214, 72, 60];
const PAPER = [246, 246, 247];

const money = (n) => "$" + Math.round(Number(n) || 0).toLocaleString("en-US");

export async function downloadAuditPdf(report) {
  const { jsPDF } = await import("jspdf");
  const doc = new jsPDF({ unit: "pt", format: "letter" });
  const W = 612;
  const H = 792;
  const M = 48;
  const CW = W - M * 2;
  let y = 0;

  const pageBreak = (needed) => {
    if (y + needed > H - 56) {
      doc.addPage();
      y = 56;
    }
  };
  const heading = (label) => {
    pageBreak(60);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...PRIMARY);
    doc.text(label.toUpperCase(), M, y);
    y += 8;
    doc.setDrawColor(...INK);
    doc.setLineWidth(1);
    doc.line(M, y, W - M, y);
    y += 22;
  };
  const para = (text, size = 11, color = TEXT, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal");
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(String(text || ""), CW);
    pageBreak(lines.length * (size + 4));
    doc.text(lines, M, y);
    y += lines.length * (size + 4) + 6;
  };

  // Header
  doc.setFillColor(...INK);
  doc.rect(0, 0, W, 132, "F");
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 0, W, 6, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.text("Your free lead audit", M, 58);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(12);
  doc.setTextColor(200, 195, 215);
  const preparedFor = [report.company, report.trade].filter(Boolean).join(" · ");
  doc.text(`Prepared for: ${preparedFor || "Your business"}`, M, 84);
  doc.text(`CloseDesk by Aicyro · ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}`, M, 104);
  y = 170;

  // 1. Coverage gap
  heading("Your coverage gap");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(34);
  doc.setTextColor(...INK);
  doc.text(`${report.coverage.gapHours} hours a week`, M, y + 10);
  y += 30;
  para("when nobody at your company can answer.", 12, MUTED);
  if (report.coverage.coveredLabel) para(`Someone can answer: ${report.coverage.coveredLabel}.`);
  if (report.coverage.afterHoursLabel) para(`At 9:30 PM with an emergency: ${report.coverage.afterHoursLabel}.`);
  para(`Leads you told us you miss in a week: ${report.coverage.missedLeads}.`);
  y += 10;

  // 2. What it's worth
  heading("What it's worth");
  pageBreak(90);
  doc.setFillColor(...PAPER);
  doc.roundedRect(M, y - 6, CW, 74, 8, 8, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(30);
  doc.setTextColor(...LOSS);
  doc.text(`${money(report.worth.monthly)} a month`, M + 16, y + 30);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.setTextColor(...MUTED);
  doc.text(`${money(report.worth.yearly)} a year, going to whoever answered.`, M + 16, y + 52);
  y += 86;
  para(
    `How we got there: ${report.coverage.missedLeads} missed leads a week x ${money(report.worth.avgTicket)} average ticket x 52 weeks, divided by 12. Your numbers, the same formula as the calculator on our homepage.`,
    10,
    MUTED
  );
  y += 10;

  // 3. Where they slip away
  if (report.channels && report.channels.length) {
    heading("Where they slip away, and the fix for each");
    report.channels.forEach((c) => {
      para(c.channel, 12, INK, true);
      para(c.fix, 11, TEXT);
      y += 4;
    });
    y += 6;
  }

  // 4. AI insights: leak -> fix
  if (report.aiInsights && report.aiInsights.length) {
    heading("Leaks we found");
    report.aiInsights.forEach((insight) => {
      const analysis = doc.splitTextToSize(insight.analysis || "", CW - 24);
      const fix = doc.splitTextToSize(insight.fix || "", CW - 24);
      const boxH = 34 + analysis.length * 14 + 18 + fix.length * 14 + 12;
      pageBreak(boxH + 16);
      doc.setDrawColor(222, 219, 230);
      doc.setLineWidth(1);
      doc.roundedRect(M, y, CW, boxH, 8, 8, "S");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...INK);
      doc.text(doc.splitTextToSize(insight.title || "", CW - 24), M + 12, y + 22);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10.5);
      doc.setTextColor(...TEXT);
      doc.text(analysis, M + 12, y + 40);
      const fy = y + 40 + analysis.length * 14 + 6;
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...PRIMARY);
      doc.text("Fix:", M + 12, fy);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(...TEXT);
      doc.text(fix, M + 12, fy + 14);
      y += boxH + 16;
    });
  }

  // Footer CTA
  pageBreak(110);
  y += 10;
  doc.setFillColor(...PRIMARY);
  doc.roundedRect(M, y, CW, 78, 10, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text("Every call gets answered. At 1 AM, at lunch, and when every line is busy.", M + 20, y + 32, { maxWidth: CW - 40 });
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.textWithLink(`See CloseDesk work: ${SITE_URL}`, M + 20, y + 58, { url: SITE_URL });

  const safeName = String(report.company || "your-business").replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "") || "your-business";
  doc.save(`CloseDesk-Lead-Audit-${safeName}.pdf`);
}
