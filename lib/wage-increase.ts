import type { WageIncreaseData, WageIncreaseRow } from "./management-documents";

// The salary increase computation (Management Documents), the same formulas
// as HR's Excel. HR edits the inputs; everything else is worked out here.
//   * Daily-paid at or below the old minimum: mandatory increase = new − old minimum.
//   * Daily-paid above it: wage distortion (Pineda) = old minimum ÷ daily rate × increase.
//   * Plus any Accounting increase a day HR enters (daily-paid).
//   * Monthly-paid: fixed rate, no change.
//   * Monthly basic of daily-paid = daily rate × 313 ÷ 12; monthly allowance
//     = daily allowance × 26 days (monthly-paid: the monthly allowance only).
//   * SSS: MSC from the monthly basic; EE 5%, ER 10% + EC (₱10 below ₱15,000
//     MSC, else ₱30). PhilHealth 5% (₱10,000 floor, ₱100,000 ceiling), halved.

export const FACTOR = 313 / 12;
export const ALLOWANCE_DAYS = 26;

// Rounds like Excel's ROUND (to 15 significant digits first, then half away
// from zero), so 729.42 × 313 ÷ 12 = 19,025.705 gives 19,025.71 as in the Excel.
const r2 = (n: number) => (Math.sign(n) * Math.round(Number(Math.abs(n * 100).toPrecision(15)))) / 100;

export function sssMsc(c: number): number {
  if (c < 5250) return 5000;
  if (c >= 34750) return 35000;
  return 5500 + Math.floor((c - 5250) / 500) * 500;
}
const sssEe = (msc: number) => r2(msc * 0.05);
const sssEr = (msc: number) => r2(msc * 0.1) + (msc < 15000 ? 10 : 30);
const phShare = (basic: number) => r2((Math.min(Math.max(basic, 10000), 100000) * 0.05) / 2);

// What HR types in for one employee.
export interface WageIncreaseInput {
  no: string;
  name: string;
  position: string;
  payType: "Daily" | "Monthly";
  // Daily-paid: the daily rate and daily allowance.
  daily: number;
  dailyAllowance: number;
  // Monthly-paid: the monthly basic and monthly allowance.
  monthly: number;
  monthlyAllowance: number;
  // Accounting increase a day, on top of the mandatory increase or wage
  // distortion (daily-paid only).
  accountingIncrease: number;
}

export const inputOf = (r: WageIncreaseRow): WageIncreaseInput => ({
  no: r.no,
  name: r.name,
  position: r.position,
  payType: r.payType,
  daily: r.payType === "Daily" ? r.oldDaily : 0,
  dailyAllowance: r.payType === "Daily" ? (r.dailyAllowance ?? 0) : 0,
  monthly: r.payType === "Monthly" ? r.oldMonthly : 0,
  monthlyAllowance: r.payType === "Monthly" ? r.monthlyAllowance : 0,
  accountingIncrease: r.payType === "Daily" ? (r.accountingIncrease ?? 0) : 0,
});

export function computeRow(x: WageIncreaseInput, oldMin: number, newMin: number): WageIncreaseRow {
  const inc = r2(newMin - oldMin);
  const monthly = x.payType === "Monthly";
  const oldDaily = monthly ? r2(x.monthly / FACTOR) : r2(x.daily);
  const oldMonthly = monthly ? r2(x.monthly) : r2(oldDaily * FACTOR);
  // Monthly-paid with an allowance: a monthly allowance only (no daily figure).
  const dailyAllowance = monthly ? (x.monthlyAllowance > 0 ? null : 0) : r2(x.dailyAllowance);
  const monthlyAllowance = monthly ? r2(x.monthlyAllowance) : r2((dailyAllowance ?? 0) * ALLOWANCE_DAYS);
  const mandatory = !monthly && oldDaily <= oldMin ? r2(newMin - oldDaily) : 0;
  const distortion = !monthly && oldDaily > oldMin ? r2((oldMin / oldDaily) * inc) : 0;
  const accountingIncrease = monthly ? 0 : r2(x.accountingIncrease ?? 0);
  const newDaily = r2(oldDaily + mandatory + distortion + accountingIncrease);
  const newMonthly = monthly ? oldMonthly : r2(newDaily * FACTOR);
  const oldTotal = r2(oldMonthly + monthlyAllowance);
  const newTotal = r2(newMonthly + monthlyAllowance);
  const oldMsc = sssMsc(oldMonthly);
  const newMsc = sssMsc(newMonthly);
  const row = {
    no: x.no,
    name: x.name,
    position: x.position,
    payType: x.payType,
    classification: monthly ? "Fixed rate (monthly) — no change" : oldDaily <= oldMin ? "Minimum wage earner" : "Above minimum wage",
    oldDaily,
    oldMonthly,
    dailyAllowance,
    monthlyAllowance,
    oldTotal,
    mandatory,
    distortion,
    accountingIncrease,
    newDaily,
    newMonthly,
    newTotal,
    salaryIncrease: r2(newTotal - oldTotal),
    oldMsc,
    oldSssEe: sssEe(oldMsc),
    oldSssEr: sssEr(oldMsc),
    oldPhEe: phShare(oldMonthly),
    oldPhEr: phShare(oldMonthly),
    newMsc,
    newSssEe: sssEe(newMsc),
    newSssEr: sssEr(newMsc),
    newPhEe: phShare(newMonthly),
    newPhEr: phShare(newMonthly),
  };
  const sssErIncrease = r2(row.newSssEr - row.oldSssEr);
  const phErIncrease = r2(row.newPhEr - row.oldPhEr);
  const erIncrease = r2(sssErIncrease + phErIncrease);
  return {
    ...row,
    sssErIncrease,
    phErIncrease,
    erIncrease,
    eeIncrease: r2(row.newSssEe + row.newPhEe - (row.oldSssEe + row.oldPhEe)),
    overallIncrease: r2(row.salaryIncrease + erIncrease),
  };
}

// Columns added up in the TOTAL row.
const TOTALED: (keyof WageIncreaseRow)[] = [
  "oldMonthly", "monthlyAllowance", "oldTotal", "mandatory", "distortion", "accountingIncrease", "newMonthly", "newTotal", "salaryIncrease",
  "oldSssEe", "oldSssEr", "oldPhEe", "oldPhEr", "newSssEe", "newSssEr", "newPhEe", "newPhEr",
  "sssErIncrease", "phErIncrease", "erIncrease", "eeIncrease", "overallIncrease",
];

// The whole document from HR's inputs (keeps the wage order, notes and titles).
export function recompute(base: WageIncreaseData, inputs: WageIncreaseInput[], oldMin: number, newMin: number): WageIncreaseData {
  const rows = inputs.map((x) => computeRow(x, oldMin, newMin));
  const totals: Partial<Record<keyof WageIncreaseRow, number>> = {};
  for (const k of TOTALED) totals[k] = r2(rows.reduce((t, r) => t + ((r[k] as number | null) ?? 0), 0));
  const t = (k: keyof WageIncreaseRow) => totals[k] ?? 0;
  return {
    ...base,
    inputs: { ...base.inputs, oldMinimum: oldMin, newMinimum: newMin, increase: r2(newMin - oldMin) },
    rows,
    totals,
    summary: {
      employees: rows.length,
      minimumWage: rows.filter((r) => r.classification === "Minimum wage earner").length,
      aboveMinimum: rows.filter((r) => r.classification === "Above minimum wage").length,
      fixedRate: rows.filter((r) => r.payType === "Monthly").length,
      oldTotalSalary: t("oldTotal"),
      newTotalSalary: t("newTotal"),
      salaryIncrease: t("salaryIncrease"),
      oldEr: r2(t("oldSssEr") + t("oldPhEr")),
      newEr: r2(t("newSssEr") + t("newPhEr")),
      erIncrease: t("erIncrease"),
      oldEe: r2(t("oldSssEe") + t("oldPhEe")),
      newEe: r2(t("newSssEe") + t("newPhEe")),
      eeIncrease: t("eeIncrease"),
      overallIncrease: t("overallIncrease"),
    },
  };
}
