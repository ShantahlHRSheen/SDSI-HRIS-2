import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

// Award certificates (landscape letter), one page per awardee: the company
// letterhead, the award, its wording, the date given and the two signatories.

export interface Certificate {
  name: string; // the awardee
  award: string; // e.g. "Employee of the Year"
  year: string; // e.g. "2026"
  // Optional detail for the wording, e.g. "an overall score of 97.95".
  detail?: string;
}

export interface CertificateOptions {
  companyName: string;
  letterhead: Uint8Array | null;
  dateGiven: string; // YYYY-MM-DD
  signatories: { name: string; title: string }[];
}

// What each award is for ("…in recognition of …").
const WORDING: Record<string, string> = {
  "Top 1": "for ranking FIRST among all employees in the {year} performance evaluation{detail}, demonstrating outstanding dedication, excellence and commitment to the company's success.",
  "Top 2": "for ranking SECOND among all employees in the {year} performance evaluation{detail}, demonstrating exceptional dedication and consistent excellence in their work.",
  "Top 3": "for ranking THIRD among all employees in the {year} performance evaluation{detail}, demonstrating remarkable dedication and strong performance throughout the year.",
  "Employee of the Year": "for achieving the highest overall performance evaluation for {year}{detail}, and for setting the standard of excellence, integrity and dedication for the entire company.",
  "Employee of the Month": "for achieving the highest overall performance evaluation of the month{detail}, and for setting an excellent example for everyone.",
  "Top Performer Award": "for achieving the highest overall performance evaluation{detail}, and for setting an excellent example for everyone.",
  "Model Employee Award": "for exemplary conduct and the highest rating in Behavior in {year}{detail} — faithfully following company policies, showing professionalism and being a role model to colleagues.",
  "Outstanding Performer Award": "for the highest rating in Job Performance in {year}{detail}, consistently delivering quality work and going beyond what is expected.",
  "Top Seller Award": "for the highest sales performance in {year}{detail}, and for driving the company's growth through hard work and determination.",
  "Excellent Communicator Award": "for communicating effectively and respectfully with superiors and colleagues throughout {year}, keeping everyone informed and working together.",
  "On-Time Achiever Award": "for consistently finishing assigned tasks on time throughout {year}, showing excellent time management and reliability.",
  "Productivity Champion Award": "for making the most of every working hour throughout {year}, showing outstanding productivity and focus.",
  "Precision & Accuracy Award": "for consistently accurate and careful work throughout {year}, upholding the highest standards of quality.",
  "Above and Beyond Award": "for going above and beyond in {year}, giving extra effort to meet and exceed targets.",
  "Quota Crusher Award": "for consistently achieving the monthly quota throughout {year} through excellent work.",
  "Goal Achiever Award": "for accomplishing all of the requirements throughout {year}, showing dedication and drive to achieve every goal.",
  "Growth Mindset Award": "for an outstanding willingness to learn, improve and adapt to new processes and tools throughout {year}.",
  "Leadership Excellence Award": "for outstanding leadership in {year} — leading, motivating and guiding the team toward the company's goals.",
  "Sound Judgment Award": "for sound, timely and responsible decision-making throughout {year}.",
  "Master Planner Award": "for excellent planning and organizing in {year}, setting clear plans, priorities and deadlines for the department.",
  "People Developer Award": "for coaching, training and developing the people under them throughout {year}.",
  "Bridge Builder Award": "for excellent communication and coordination with management, other departments and staff throughout {year}.",
  "Results Champion Award": "for achieving the department's targets in {year} and taking full ownership of the results.",
  "Best in Attendance Award": "for the highest attendance rate among all employees in {year}{detail}, showing exemplary commitment and reliability.",
  "Most Punctual Award": "for being the most punctual employee in {year}{detail}, consistently reporting to work on time and setting an example of discipline.",
  "Early Bird Award": "for consistently being the earliest to arrive at work in {year}{detail}, showing exceptional dedication and readiness to serve.",
};

export function certificateWording(c: Certificate): string {
  const t = WORDING[c.award] ?? "in recognition of outstanding performance and valuable contribution to the company in {year}{detail}.";
  return t.replace(/\{year\}/g, c.year).replace(/\{detail\}/g, c.detail ? `, with ${c.detail}` : "");
}

const GOLD = rgb(0.72, 0.55, 0.18);
const DARK = rgb(0.12, 0.14, 0.2);
const MUTED = rgb(0.35, 0.37, 0.42);

const clean = (t: string) =>
  t
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

function ordinal(n: number): string {
  const s = ["th", "st", "nd", "rd"], v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function wrap(font: PDFFont, text: string, size: number, maxW: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of clean(text).split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && font.widthOfTextAtSize(next, size) > maxW) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

export async function buildCertificatesPdf(certs: Certificate[], opts: CertificateOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.setTitle(certs.length === 1 ? `${certs[0].award} - ${certs[0].name}` : "Award certificates");
  const serif = await doc.embedFont(StandardFonts.TimesRoman);
  const serifBold = await doc.embedFont(StandardFonts.TimesRomanBold);
  const serifItalic = await doc.embedFont(StandardFonts.TimesRomanItalic);
  const serifBoldItalic = await doc.embedFont(StandardFonts.TimesRomanBoldItalic);
  const sans = await doc.embedFont(StandardFonts.HelveticaBold);
  const banner = opts.letterhead ? await doc.embedPng(opts.letterhead).catch(() => null) : null;
  const W = 792, H = 612;
  const d = new Date(`${opts.dateGiven}T00:00:00Z`);
  const given = `Given this ${ordinal(d.getUTCDate())} day of ${d.toLocaleDateString("en-US", { month: "long", timeZone: "UTC" })} ${d.getUTCFullYear()}.`;

  const center = (page: PDFPage, t: string, y: number, size: number, font: PDFFont, color = DARK, spacing = 0) => {
    const s = clean(t);
    let sz = size;
    const width = (x: number) => font.widthOfTextAtSize(s, x) + spacing * Math.max(s.length - 1, 0);
    while (sz > 8 && width(sz) > W - 160) sz -= 0.5;
    if (!spacing) {
      page.drawText(s, { x: (W - width(sz)) / 2, y, size: sz, font, color });
      return;
    }
    let x = (W - width(sz)) / 2;
    for (const ch of s) {
      page.drawText(ch, { x, y, size: sz, font, color });
      x += font.widthOfTextAtSize(ch, sz) + spacing;
    }
  };

  for (const c of certs) {
    const page = doc.addPage([W, H]);
    // Borders: a thick gold frame, a thin inner line, and corner diamonds.
    page.drawRectangle({ x: 18, y: 18, width: W - 36, height: H - 36, borderColor: GOLD, borderWidth: 5 });
    page.drawRectangle({ x: 30, y: 30, width: W - 60, height: H - 60, borderColor: GOLD, borderWidth: 0.8 });
    for (const [cx, cy] of [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]])
      page.drawRectangle({ x: cx, y: cy - 8, width: 11, height: 11, color: GOLD, rotate: degrees(45) });

    let y = H - 48;
    if (banner) {
      const bw = 380;
      const bh = (banner.height / banner.width) * bw;
      page.drawImage(banner, { x: (W - bw) / 2, y: y - bh, width: bw, height: bh });
      y -= bh + 34;
    } else {
      center(page, opts.companyName.toUpperCase(), y - 14, 14, sans, MUTED, 1.5);
      y -= 44;
    }
    center(page, "CERTIFICATE", y - 34, 44, serifBold, DARK, 6);
    center(page, "OF RECOGNITION", y - 60, 15, sans, GOLD, 4);
    y -= 100;
    center(page, "This certificate is proudly presented to", y, 14, serifItalic, MUTED);
    y -= 48;
    center(page, c.name, y, 38, serifBoldItalic, DARK);
    page.drawLine({ start: { x: W / 2 - 220, y: y - 10 }, end: { x: W / 2 + 220, y: y - 10 }, thickness: 0.8, color: GOLD });
    y -= 46;
    center(page, c.award.toUpperCase(), y, 24, serifBold, GOLD, 1.5);
    y -= 28;
    for (const ln of wrap(serif, certificateWording(c), 13, 560)) {
      center(page, ln, y, 13, serif, DARK);
      y -= 18;
    }
    y -= 8;
    center(page, given, y, 12, serifItalic, MUTED);

    // Seal between the signatures.
    const sx = W / 2, sy = 112;
    page.drawCircle({ x: sx, y: sy, size: 34, color: GOLD });
    page.drawCircle({ x: sx, y: sy, size: 29, borderColor: rgb(1, 1, 1), borderWidth: 1 });
    const yr = clean(c.year);
    page.drawText(yr, { x: sx - sans.widthOfTextAtSize(yr, 13) / 2, y: sy - 5, size: 13, font: sans, color: rgb(1, 1, 1) });
    const aw = "AWARD";
    page.drawText(aw, { x: sx - sans.widthOfTextAtSize(aw, 6.5) / 2, y: sy + 10, size: 6.5, font: sans, color: rgb(1, 1, 1) });

    // Signatories, left and right of the seal.
    const slots = opts.signatories.slice(0, 2);
    slots.forEach((s, i) => {
      const cx = slots.length === 1 ? W / 2 : i === 0 ? 215 : W - 215;
      const lineY = 112;
      page.drawLine({ start: { x: cx - 110, y: lineY }, end: { x: cx + 110, y: lineY }, thickness: 0.8, color: DARK });
      const n = clean(s.name.toUpperCase());
      page.drawText(n, { x: cx - serifBold.widthOfTextAtSize(n, 12) / 2, y: lineY - 15, size: 12, font: serifBold, color: DARK });
      const t = clean(s.title);
      page.drawText(t, { x: cx - serifItalic.widthOfTextAtSize(t, 11) / 2, y: lineY - 29, size: 11, font: serifItalic, color: MUTED });
    });
  }
  return doc.save();
}
