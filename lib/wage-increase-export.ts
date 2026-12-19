import type { ManagementDocument, MdStep, WageIncreaseRow } from "./management-documents";
import { STEP_LABEL, byNewTotal, mdSignedAt } from "./management-documents";

// Excel copy of a salary increase document (Management Documents), laid out
// like HR's Excel: the computation sheet with the daily increase in green,
// a Summary sheet, and the signatures given so far. Figures are values, as
// signed in the HRIS.

type Col = { key: keyof WageIncreaseRow; label: string; green?: boolean; yellow?: boolean; bold?: boolean; total?: boolean };
const GROUPS: { title: string; color: string; cols: Col[] }[] = [
  {
    title: "BEFORE INCREASE",
    color: "FF595959",
    cols: [
      { key: "oldDaily", label: "Old daily basic" },
      { key: "oldMonthly", label: "Old monthly basic", total: true },
      { key: "dailyAllowance", label: "Daily allowance" },
      { key: "monthlyAllowance", label: "Monthly allowance", total: true },
      { key: "oldTotal", label: "OLD TOTAL MONTHLY SALARY", bold: true, total: true },
    ],
  },
  {
    title: "AFTER INCREASE",
    color: "FF1F5E3B",
    cols: [
      { key: "mandatory", label: "Mandatory increase (minimum wage)", green: true, bold: true, total: true },
      { key: "distortion", label: "Wage distortion adj. (Pineda)", green: true, bold: true, total: true },
      { key: "accountingIncrease", label: "Accounting increase (a day)", green: true, bold: true, total: true },
      { key: "newDaily", label: "New daily basic" },
      { key: "newMonthly", label: "New monthly basic", total: true },
      { key: "newTotal", label: "NEW TOTAL MONTHLY SALARY", bold: true, total: true },
      { key: "salaryIncrease", label: "TOTAL INCREASE IN MONTHLY SALARY", yellow: true, bold: true, total: true },
    ],
  },
  {
    title: "OLD CONTRIBUTIONS (monthly)",
    color: "FF595959",
    cols: [
      { key: "oldMsc", label: "SSS MSC" },
      { key: "oldSssEe", label: "SSS EE", total: true },
      { key: "oldSssEr", label: "SSS ER (incl. EC)", total: true },
      { key: "oldPhEe", label: "PhilHealth EE", total: true },
      { key: "oldPhEr", label: "PhilHealth ER", total: true },
    ],
  },
  {
    title: "NEW CONTRIBUTIONS (monthly)",
    color: "FF1F5E3B",
    cols: [
      { key: "newMsc", label: "SSS MSC" },
      { key: "newSssEe", label: "SSS EE", total: true },
      { key: "newSssEr", label: "SSS ER (incl. EC)", total: true },
      { key: "newPhEe", label: "PhilHealth EE", total: true },
      { key: "newPhEr", label: "PhilHealth ER", total: true },
    ],
  },
  {
    title: "INCREASE IN CONTRIBUTIONS",
    color: "FF9C5700",
    cols: [
      { key: "sssErIncrease", label: "Increase in SSS ER", total: true },
      { key: "phErIncrease", label: "Increase in PhilHealth ER", total: true },
      { key: "erIncrease", label: "TOTAL INCREASE IN ER SHARE", yellow: true, bold: true, total: true },
      { key: "eeIncrease", label: "Increase in EE share (SSS + PhilHealth)", total: true },
    ],
  },
  {
    title: "OVERALL",
    color: "FFC00000",
    cols: [{ key: "overallIncrease", label: "OVERALL INCREASE (salary increase + ER share increase)", yellow: true, bold: true, total: true }],
  },
];

const fill = (argb: string) => ({ type: "pattern" as const, pattern: "solid" as const, fgColor: { argb } });
const GREEN = "FFD9EAD3";
const YELLOW = "FFFFF2CC";
const TOTAL = "FFE2F0E8";
const thin = { style: "thin" as const, color: { argb: "FFBBBBBB" } };
const box = { top: thin, bottom: thin, left: thin, right: thin };
const MONEY = "#,##0.00";
const longDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });

// The signature images as PNG bytes (from their viewing links).
async function signatureBytes(urls: Partial<Record<MdStep, string>>): Promise<Partial<Record<MdStep, ArrayBuffer>>> {
  const out: Partial<Record<MdStep, ArrayBuffer>> = {};
  await Promise.all(
    (Object.keys(urls) as MdStep[]).map(async (k) => {
      try {
        const res = await fetch(urls[k]!);
        if (res.ok) out[k] = await res.arrayBuffer();
      } catch {
        // Leave that line unsigned in the file.
      }
    }),
  );
  return out;
}

export async function wageIncreaseXlsx(doc: ManagementDocument, signatureUrls: Partial<Record<MdStep, string>>): Promise<Blob> {
  const { default: ExcelJS } = await import("exceljs");
  const d = doc.data;
  const s = d.summary;
  const at = mdSignedAt(doc);
  const names: Record<MdStep, string> = { prepare: doc.prepareName ?? "", check: doc.checkName ?? "", approve: doc.approveName ?? "" };
  const sigs = await signatureBytes(signatureUrls);
  const wb = new ExcelJS.Workbook();
  const imageIds: Partial<Record<MdStep, number>> = {};
  for (const k of Object.keys(sigs) as MdStep[]) imageIds[k] = wb.addImage({ buffer: sigs[k]!, extension: "png" });

  // ---- Computation sheet ----------------------------------------------------
  const ws = wb.addWorksheet("Salary increase", { views: [{ state: "frozen", xSplit: 2, ySplit: 7 }] });
  const cols = GROUPS.flatMap((g) => g.cols);
  const lastCol = 5 + cols.length;
  ws.getCell(1, 1).value = doc.title;
  ws.getCell(1, 1).font = { bold: true, size: 13 };
  ws.getCell(2, 1).value = `${d.wageOrder} · effective ${longDate(d.effective)} · minimum wage ₱${d.inputs.oldMinimum.toFixed(2)} → ₱${d.inputs.newMinimum.toFixed(2)} (+₱${d.inputs.increase.toFixed(2)} a day)`;
  ws.getCell(3, 1).value = `Status: ${doc.status === "done" ? "Approved" : doc.status === "approve" ? "Checked, for approval" : doc.status === "check" ? "For checking" : "With HR"} · exported ${longDate(new Date().toISOString())}`;
  ws.getCell(3, 1).font = { italic: true, size: 9, color: { argb: "FF666666" } };

  const gr = 6;
  const hr = 7;
  ws.mergeCells(gr, 1, gr, 5);
  ws.getCell(gr, 1).value = "EMPLOYEE";
  for (let c = 1; c <= 5; c++) ws.getCell(gr, c).fill = fill("FF1F5E3B");
  let c0 = 6;
  for (const g of GROUPS) {
    const c1 = c0 + g.cols.length - 1;
    if (c1 > c0) ws.mergeCells(gr, c0, gr, c1);
    ws.getCell(gr, c0).value = g.title;
    for (let c = c0; c <= c1; c++) ws.getCell(gr, c).fill = fill(g.color);
    c0 = c1 + 1;
  }
  ws.getRow(gr).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.alignment = { horizontal: "center" };
    cell.border = box;
  });
  ["No.", "Employee", "Position", "Pay type", "Classification", ...cols.map((c) => c.label)].forEach((h, i) => {
    const cell = ws.getCell(hr, i + 1);
    const col = cols[i - 5];
    cell.value = h;
    cell.font = { bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = fill(col?.green ? "FF38761D" : "FF1F5E3B");
    cell.alignment = { wrapText: true, vertical: "middle", horizontal: "center" };
    cell.border = box;
  });
  ws.getRow(hr).height = 58;

  let r = hr + 1;
  for (const row of byNewTotal(d.rows)) {
    [row.no, row.name, row.position, row.payType, row.classification].forEach((v, i) => (ws.getCell(r, i + 1).value = v));
    cols.forEach((c, i) => {
      const cell = ws.getCell(r, 6 + i);
      const v = row[c.key] as number | null | undefined;
      cell.value = v === null ? "—" : (v ?? 0);
      cell.numFmt = MONEY;
      if (v === null) cell.alignment = { horizontal: "right" };
      if (c.green) cell.fill = fill(GREEN);
      if (c.yellow) cell.fill = fill(YELLOW);
      if (c.bold) cell.font = { bold: true };
    });
    for (let c = 1; c <= lastCol; c++) ws.getCell(r, c).border = box;
    r++;
  }
  ws.getCell(r, 2).value = "TOTAL";
  cols.forEach((c, i) => {
    if (!c.total) return;
    const cell = ws.getCell(r, 6 + i);
    cell.value = d.totals[c.key] ?? 0;
    cell.numFmt = MONEY;
    cell.fill = fill(c.green ? GREEN : TOTAL);
    cell.border = box;
  });
  ws.getRow(r).font = { bold: true };

  r += 2;
  ws.getCell(r, 1).value = "Notes:";
  ws.getCell(r, 1).font = { bold: true, size: 9 };
  d.notes.forEach((n, i) => {
    ws.getCell(r + 1 + i, 1).value = `${i + 1}. ${n}`;
    ws.getCell(r + 1 + i, 1).font = { size: 9 };
  });
  r += d.notes.length + 3;
  signatories(ws, r, [2, 11, 19], d.titles ?? {}, names, at, imageIds);

  ws.getColumn(1).width = 10;
  ws.getColumn(2).width = 30;
  ws.getColumn(3).width = 26;
  ws.getColumn(4).width = 9;
  ws.getColumn(5).width = 26;
  for (let c = 6; c <= lastCol; c++) ws.getColumn(c).width = c === lastCol ? 14 : 11;
  ws.pageSetup = { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };

  // ---- Summary sheet --------------------------------------------------------
  const sm = wb.addWorksheet("Summary");
  sm.getCell(1, 1).value = `Summary — ${d.branch} Branch`;
  sm.getCell(1, 1).font = { bold: true, size: 13 };
  const items: [string, number | null, ("money" | "count" | "key")?][] = [
    ["Employees", s.employees, "count"],
    ["Minimum wage earners", s.minimumWage, "count"],
    ["Above minimum (wage distortion)", s.aboveMinimum, "count"],
    ["Fixed rate (monthly, no change)", s.fixedRate, "count"],
    ["SALARY", null],
    ["Total monthly salary — before (basic + allowance)", s.oldTotalSalary],
    ["Total monthly salary — after (basic + allowance)", s.newTotalSalary],
    ["TOTAL INCREASE IN MONTHLY SALARY", s.salaryIncrease, "key"],
    ["Total increase in salary a year (× 12)", s.salaryIncrease * 12],
    ["EMPLOYER SHARE (ER)", null],
    ["Old ER total (SSS incl. EC + PhilHealth)", s.oldEr],
    ["New ER total (SSS incl. EC + PhilHealth)", s.newEr],
    ["TOTAL INCREASE IN ER SHARE a month", s.erIncrease, "key"],
    ["EMPLOYEE SHARE (EE)", null],
    ["Old EE total (SSS + PhilHealth)", s.oldEe],
    ["New EE total (SSS + PhilHealth)", s.newEe],
    ["Increase in EE share a month", s.eeIncrease],
    ["OVERALL INCREASE a month (salary increase + ER share increase)", s.overallIncrease, "key"],
    ["OVERALL INCREASE a year (× 12)", s.overallIncrease * 12, "key"],
  ];
  items.forEach(([label, value, kind], i) => {
    const row = 3 + i;
    const a = sm.getCell(row, 1);
    const b = sm.getCell(row, 2);
    a.value = label;
    if (value === null) {
      a.font = { bold: true, color: { argb: "FFFFFFFF" } };
      a.fill = fill("FF1F5E3B");
      b.fill = fill("FF1F5E3B");
      return;
    }
    b.value = Math.round(value * 100) / 100;
    b.numFmt = kind === "count" ? "0" : MONEY;
    if (kind === "key") {
      a.font = { bold: true };
      b.font = { bold: true };
      b.fill = fill(YELLOW);
    }
  });
  sm.getColumn(1).width = 70;
  sm.getColumn(2).width = 18;
  signatories(sm, 3 + items.length + 2, [1], d.titles ?? {}, names, at, imageIds, true);
  sm.pageSetup = { orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 };

  const buffer = await wb.xlsx.writeBuffer();
  return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

// Prepared / Checked / Approved by: side by side at `columns`, or stacked
// in one column.
function signatories(
  ws: import("exceljs").Worksheet,
  top: number,
  columns: number[],
  titles: Partial<Record<MdStep, string>>,
  names: Record<MdStep, string>,
  at: Record<MdStep, string | null>,
  imageIds: Partial<Record<MdStep, number>>,
  stacked = false,
) {
  (["prepare", "check", "approve"] as MdStep[]).forEach((step, i) => {
    const col = stacked ? columns[0] : columns[i];
    const row = stacked ? top + i * 7 : top;
    ws.getCell(row, col).value = `${STEP_LABEL[step]}:`;
    const name = ws.getCell(row + 3, col);
    name.value = (names[step] || "").toUpperCase();
    name.font = { bold: true };
    for (let c = col; c < col + (stacked ? 1 : 4); c++) ws.getCell(row + 3, c).border = { top: { style: "thin", color: { argb: "FF000000" } } };
    ws.getCell(row + 4, col).value = titles[step] ?? "";
    ws.getCell(row + 4, col).font = { italic: true, size: 9 };
    ws.getCell(row + 5, col).value = at[step] ? `Signed ${longDate(at[step]!)}` : "Not signed yet";
    ws.getCell(row + 5, col).font = { size: 8, color: { argb: "FF666666" } };
    const id = imageIds[step];
    if (id !== undefined && at[step]) ws.addImage(id, { tl: { col: col - 1 + 0.2, row: row + 0.15 }, ext: { width: 46, height: 58 } });
  });
}
