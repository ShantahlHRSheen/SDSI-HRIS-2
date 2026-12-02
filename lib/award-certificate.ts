import fontkit from "@pdf-lib/fontkit";
import QRCode from "qrcode";
import { properName } from "./proper-name";
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";

// Award certificates (landscape letter), one page per awardee, in the
// company's certificate design: green and gold waves, the Shantahl logo, the
// award in bold capitals, the awardee's name in script, the wording, and the
// two signatories.

export interface Certificate {
  name: string; // the awardee
  award: string; // e.g. "Employee of the Year"
  period: string; // e.g. "2026" or "June 2026"
  // Optional detail for the wording, e.g. "an overall score of 97.95".
  detail?: string;
  // A special award's own wording (phase 102), in place of the standard one.
  wording?: string;
  // A certificate in a signed set (phase 103): its QR code's link and number.
  verify?: { url: string; code: string };
}

export interface CertificateAssets {
  logo: Uint8Array | null; // green logo on transparent
  titleFont: Uint8Array | null; // bold condensed (Anton)
  nameFont: Uint8Array | null; // script (Great Vibes)
}

export interface CertificateOptions extends CertificateAssets {
  // With `signature` (a PNG), the e-signature is placed over the name.
  signatories: { name: string; title: string; signature?: Uint8Array | null }[];
}

// The fonts (SIL Open Font License, public/fonts) and the green logo.
let assets: Promise<CertificateAssets> | null = null;
export function loadCertificateAssets(): Promise<CertificateAssets> {
  const get = (url: string) =>
    fetch(url)
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((b) => (b ? new Uint8Array(b) : null))
      .catch(() => null);
  assets ??= Promise.all([get("/brand/shantahl-logo-green.png"), get("/fonts/Anton-Regular.ttf"), get("/fonts/GreatVibes-Regular.ttf")]).then(([logo, titleFont, nameFont]) => ({ logo, titleFont, nameFont }));
  return assets;
}

export { properName };

// The title on the certificate.
export const certificateTitle = (award: string) => (/^Top [123]$/.test(award) ? `${award} Performer` : award);

const RANK: Record<string, string> = { "Top 1": "FIRST", "Top 2": "SECOND", "Top 3": "THIRD" };
const CORE = "Your commitment to excellence, consistent demonstration of the Company's core values, and exemplary work performance";

// Why each award was given ({detail} → ", with an overall score of 97.95").
const REASON: Record<string, string> = {
  "Employee of the Year": `${CORE} earned you the highest overall performance evaluation for the year{detail}.`,
  "Employee of the Month": `${CORE} earned you the highest overall performance evaluation for the month{detail}.`,
  "Top Performer Award": `${CORE} earned you the highest overall performance evaluation{detail}.`,
  "Manager of the Year": "Your strong leadership, sound management, and dedication to your team and to the Company earned you the highest overall managerial performance evaluation for the year{detail}.",
  "Manager of the Month": "Your strong leadership, sound management, and dedication to your team and to the Company earned you the highest overall managerial performance evaluation for the month{detail}.",
  "Top Manager Award": "Your strong leadership, sound management, and dedication to your team and to the Company earned you the highest overall managerial performance evaluation{detail}.",
  "Model Leader Award": "Your exemplary conduct, punctuality, and professionalism as a leader set the example for your team, earning you the highest rating in Behavior among the managers{detail}.",
  "Outstanding Manager Award": "Your excellent leadership, decisions, and results earned you the highest rating in Job Performance among the managers{detail}.",
  "Model Employee Award": "Your exemplary conduct, faithful observance of the Company's policies, and professionalism earned you the highest rating in Behavior{detail}.",
  "Outstanding Performer Award": "Your consistently excellent work, going beyond what is expected, earned you the highest rating in Job Performance{detail}.",
  "Top Seller Award": "Your hard work and determination delivered the highest sales performance{detail}, driving the Company's growth.",
  "Excellent Communicator Award": "Your effective and respectful communication with your superiors and colleagues earned you the highest rating in Communication{detail}.",
  "On-Time Achiever Award": "Your reliability in finishing every assigned task on time earned you the highest rating in Time Management{detail}.",
  "Productivity Champion Award": "Your focus in making the most of every working hour earned you the highest rating in Productivity{detail}.",
  "Precision & Accuracy Award": "Your careful and accurate work earned you the highest rating in Accuracy of Works{detail}.",
  "Above and Beyond Award": "Your extra effort to meet and exceed every target earned you the highest rating in Extra Effort{detail}.",
  "Quota Crusher Award": "Your consistent achievement of the monthly quota earned you the highest rating in Quality of Work Done{detail}.",
  "Goal Achiever Award": "Your drive in accomplishing all of the requirements earned you the highest rating in Accomplishment{detail}.",
  "Growth Mindset Award": "Your willingness to learn, improve and adapt to new processes and tools earned you the highest rating in Learning and Growth{detail}.",
  "Leadership Excellence Award": "Your leadership in motivating and guiding your team toward the Company's goals earned you the highest rating in Leadership{detail}.",
  "Sound Judgment Award": "Your sound, timely and responsible decisions earned you the highest rating in Decision Making{detail}.",
  "Master Planner Award": "Your clear plans, priorities and deadlines for your department earned you the highest rating in Planning and Organizing{detail}.",
  "People Developer Award": "Your coaching, training and development of the people under you earned you the highest rating in Developing People{detail}.",
  "Bridge Builder Award": "Your excellent communication and coordination with management, other departments and staff earned you the highest rating in Communication and Coordination{detail}.",
  "Results Champion Award": "Your achievement of your department's targets and full ownership of the results earned you the highest rating in Accountability for Results{detail}.",
  "Best in Attendance Award": "Your exemplary commitment and reliability gave you the highest attendance rate among all employees{detail}.",
  "Most Punctual Award": "You had the fewest lates among all employees{detail}, consistently reporting to work on time and setting an example of discipline for everyone.",
  "Early Bird Award": "You were consistently the earliest to arrive at work{detail}, showing exceptional dedication and readiness to serve.",
};

export function certificateReason(c: Certificate): string {
  const own = c.wording?.trim();
  if (own) return /[.!?]$/.test(own) ? own : `${own}.`;
  const t = RANK[c.award]
    ? `${CORE} placed you ${RANK[c.award]} among all employees in the performance evaluation{detail}.`
    : (REASON[c.award] ?? `${CORE} have set you apart{detail}.`);
  return t.replace(/\{detail\}/g, c.detail ? `, with ${c.detail}` : "");
}

const GREEN = rgb(0.13, 0.52, 0.22);
const DARK_GREEN = rgb(0.04, 0.36, 0.15);
const GOLD = rgb(0.93, 0.76, 0.33);
const CREAM = rgb(0.96, 0.93, 0.8);
const INK = rgb(0.1, 0.1, 0.1);

const clean = (t: string) =>
  t
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, "-")
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");

type Seg = { t: string; bold?: boolean };

export async function buildCertificatesPdf(certs: Certificate[], opts: CertificateOptions): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  doc.setTitle(certs.length === 1 ? `${certificateTitle(certs[0].award)} - ${certs[0].name}` : "Award certificates");
  const sans = await doc.embedFont(StandardFonts.Helvetica);
  const sansBold = await doc.embedFont(StandardFonts.HelveticaBold);
  const title = opts.titleFont ? await doc.embedFont(opts.titleFont, { subset: true }).catch(() => null) : null;
  const script = opts.nameFont ? await doc.embedFont(opts.nameFont, { subset: true }).catch(() => null) : null;
  const titleFont = title ?? (await doc.embedFont(StandardFonts.HelveticaBold));
  const nameFont = script ?? (await doc.embedFont(StandardFonts.TimesRomanBoldItalic));
  const logo = opts.logo ? await doc.embedPng(opts.logo).catch(() => null) : null;
  const sigs = await Promise.all(opts.signatories.map((s) => (s.signature ? doc.embedPng(s.signature).catch(() => null) : Promise.resolve(null))));
  const W = 792, H = 612;

  const centered = (page: PDFPage, t: string, y: number, size: number, font: PDFFont, color = INK, maxW = 640) => {
    const s = clean(t);
    let sz = size;
    while (sz > 8 && font.widthOfTextAtSize(s, sz) > maxW) sz -= 0.5;
    page.drawText(s, { x: (W - font.widthOfTextAtSize(s, sz)) / 2, y, size: sz, font, color });
  };
  // A centered paragraph with bold parts; returns the y below it.
  const paragraph = (page: PDFPage, segs: Seg[], y: number, size: number, maxW: number, lead: number): number => {
    const words = segs.flatMap((sg) => clean(sg.t).split(/\s+/).filter(Boolean).map((w) => ({ w, f: sg.bold ? sansBold : sans })));
    const lines: (typeof words)[] = [];
    let cur: typeof words = [];
    const width = (ws: typeof words) => ws.reduce((t, x, i) => t + x.f.widthOfTextAtSize(x.w, size) + (i ? sans.widthOfTextAtSize(" ", size) : 0), 0);
    for (const w of words) {
      if (cur.length && width([...cur, w]) > maxW) {
        lines.push(cur);
        cur = [w];
      } else cur.push(w);
    }
    if (cur.length) lines.push(cur);
    for (const ln of lines) {
      let x = (W - width(ln)) / 2;
      // Runs of words in the same font, drawn as one text each.
      const runs: { t: string; f: PDFFont }[] = [];
      for (const w of ln) {
        const last = runs[runs.length - 1];
        if (last && last.f === w.f) last.t += ` ${w.w}`;
        else runs.push({ t: w.w, f: w.f });
      }
      for (const [i, r] of runs.entries()) {
        if (i) x += sans.widthOfTextAtSize(" ", size);
        page.drawText(r.t, { x, y, size, font: r.f, color: INK });
        x += r.f.widthOfTextAtSize(r.t, size);
      }
      y -= lead;
    }
    return y;
  };

  for (const c of certs) {
    const page = doc.addPage([W, H]);
    const svg = (d: string, color = GREEN) => page.drawSvgPath(d, { x: 0, y: H, color, borderWidth: 0 });
    const line = (d: string, color = GOLD, w = 3) => page.drawSvgPath(d, { x: 0, y: H, borderColor: color, borderWidth: w });

    // Thin gold frame, under the waves.
    page.drawRectangle({ x: 34, y: 30, width: W - 68, height: H - 60, borderColor: GOLD, borderWidth: 1.2 });

    // Top-left waves.
    svg("M0,0 L360,0 C250,34 130,86 0,170 Z", CREAM);
    line("M0,140 C120,74 240,30 330,0", GOLD, 4);
    svg("M0,0 L290,0 C190,26 95,64 0,118 Z", GREEN);
    svg("M0,0 L205,0 C135,18 65,44 0,80 Z", DARK_GREEN);
    // Top-right waves.
    svg("M792,0 L430,0 C560,22 690,40 792,96 Z", CREAM);
    line("M470,0 C600,24 710,44 792,86", GOLD, 4);
    svg("M792,0 L520,0 C620,18 715,30 792,62 Z", GREEN);
    // Bottom waves.
    svg("M0,612 L0,548 C210,600 440,556 792,505 L792,612 Z", CREAM);
    line("M0,566 C230,612 460,566 792,528", GOLD, 4);
    svg("M0,612 L0,585 C240,622 470,580 792,548 L792,612 Z", GREEN);
    svg("M300,612 C470,590 640,572 792,566 L792,612 Z", DARK_GREEN);

    // Logo.
    let y = H - 48;
    if (logo) {
      const lw = 190;
      const lh = (logo.height / logo.width) * lw;
      page.drawImage(logo, { x: (W - lw) / 2, y: y - lh, width: lw, height: lh });
      y -= lh + 52;
    } else {
      centered(page, "Shantahl Direct Sales Inc.", y - 30, 26, nameFont, GREEN);
      y -= 80;
    }
    centered(page, certificateTitle(c.award).toUpperCase(), y, 44, titleFont, INK, 620);
    y -= 28;
    centered(page, "Is Proudly Presented To", y, 11, sans);
    y -= 56;
    // The script runs words together: wider spaces between them.
    centered(page, properName(c.name).split(/\s+/).join("   "), y, 52, nameFont, INK, 600);
    y -= 42;
    y = paragraph(page, [{ t: certificateReason(c) }, { t: " This has earned you the distinction of " }, { t: certificateTitle(c.award), bold: true }, { t: " for " }, { t: `${c.period.toUpperCase()}.`, bold: true }], y, 10.5, 560, 16);
    y -= 10;
    y = paragraph(page, [{ t: "Your hard work and positive attitude inspire others and contribute significantly to the continued success of our organization." }], y, 10.5, 560, 16);
    y -= 10;
    paragraph(page, [{ t: "Congratulations, and thank you for your exceptional service!" }], y, 10.5, 560, 16);

    // QR code for verification (phase 103), bottom right.
    if (c.verify) {
      const qr = QRCode.create(c.verify.url, { errorCorrectionLevel: "M" });
      const n = qr.modules.size;
      const size = 62;
      const m = size / (n + 2); // one-module quiet zone
      const qx = W - 118, qy = 150;
      page.drawRectangle({ x: qx, y: qy, width: size, height: size, color: rgb(1, 1, 1) });
      for (let r = 0; r < n; r++)
        for (let col = 0; col < n; col++)
          if (qr.modules.get(r, col)) page.drawRectangle({ x: qx + (col + 1) * m, y: qy + size - (r + 2) * m, width: m + 0.05, height: m + 0.05, color: INK });
      const l1 = "Scan to verify";
      const l2 = `No. ${c.verify.code}`;
      page.drawText(l1, { x: qx + size / 2 - sans.widthOfTextAtSize(l1, 6.5) / 2, y: qy - 9, size: 6.5, font: sans, color: INK });
      page.drawText(l2, { x: qx + size / 2 - sans.widthOfTextAtSize(l2, 6) / 2, y: qy - 17, size: 6, font: sans, color: INK });
    }

    // Signatories: name over the line, title (bold) under it.
    const slots = opts.signatories.slice(0, 2);
    slots.forEach((s, i) => {
      const cx = slots.length === 1 ? W / 2 : i === 0 ? W / 2 - 150 : W / 2 + 150;
      const lineY = 138;
      const img = sigs[i];
      if (img) {
        const sc = Math.min(130 / img.width, 46 / img.height);
        page.drawImage(img, { x: cx - (img.width * sc) / 2, y: lineY + 2, width: img.width * sc, height: img.height * sc });
      }
      const n = clean(s.name.toUpperCase());
      page.drawText(n, { x: cx - sans.widthOfTextAtSize(n, 11) / 2, y: lineY + 8, size: 11, font: sans, color: INK });
      page.drawLine({ start: { x: cx - 85, y: lineY }, end: { x: cx + 85, y: lineY }, thickness: 0.8, color: INK });
      const t = clean(s.title.toUpperCase());
      page.drawText(t, { x: cx - sansBold.widthOfTextAtSize(t, 11) / 2, y: lineY - 17, size: 11, font: sansBold, color: INK });
    });
  }
  return doc.save();
}
