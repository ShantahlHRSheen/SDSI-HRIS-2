"use client";

import { AlertTriangle } from "lucide-react";
import type { ManagementDocument, MdStep, WageIncreaseRow } from "@/lib/management-documents";
import { STEP_LABEL, byNewTotal, mdSignedAt } from "@/lib/management-documents";

const money = (n: number | null | undefined) => (n == null ? "—" : (Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const peso = (n: number | null | undefined) => (n == null ? "—" : `₱${money(n)}`);
const longDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });

export type Col = { key: keyof WageIncreaseRow; label: string; strong?: boolean; highlight?: boolean; green?: boolean };
export const GROUPS: { title: string; tone: string; cols: Col[] }[] = [
  {
    title: "Before increase",
    tone: "bg-[#595959]",
    cols: [
      { key: "oldDaily", label: "Old daily basic" },
      { key: "oldMonthly", label: "Old monthly basic" },
      { key: "dailyAllowance", label: "Daily allowance" },
      { key: "monthlyAllowance", label: "Monthly allowance" },
      { key: "oldTotal", label: "Old total monthly salary", strong: true },
    ],
  },
  {
    title: "After increase",
    tone: "bg-[#1F5E3B]",
    cols: [
      { key: "mandatory", label: "Mandatory increase (minimum wage)", strong: true, green: true },
      { key: "distortion", label: "Wage distortion adj. (Pineda)", strong: true, green: true },
      { key: "accountingIncrease", label: "Accounting increase", strong: true, green: true },
      { key: "newDaily", label: "New daily basic" },
      { key: "newMonthly", label: "New monthly basic" },
      { key: "newTotal", label: "New total monthly salary", strong: true },
      { key: "salaryIncrease", label: "Total increase in monthly salary", strong: true, highlight: true },
    ],
  },
  {
    title: "Old contributions (monthly)",
    tone: "bg-[#595959]",
    cols: [
      { key: "oldMsc", label: "SSS MSC" },
      { key: "oldSssEe", label: "SSS EE" },
      { key: "oldSssEr", label: "SSS ER (incl. EC)" },
      { key: "oldPhEe", label: "PhilHealth EE" },
      { key: "oldPhEr", label: "PhilHealth ER" },
    ],
  },
  {
    title: "New contributions (monthly)",
    tone: "bg-[#1F5E3B]",
    cols: [
      { key: "newMsc", label: "SSS MSC" },
      { key: "newSssEe", label: "SSS EE" },
      { key: "newSssEr", label: "SSS ER (incl. EC)" },
      { key: "newPhEe", label: "PhilHealth EE" },
      { key: "newPhEr", label: "PhilHealth ER" },
    ],
  },
  {
    title: "Increase in contributions",
    tone: "bg-[#9C5700]",
    cols: [
      { key: "sssErIncrease", label: "Increase in SSS ER" },
      { key: "phErIncrease", label: "Increase in PhilHealth ER" },
      { key: "erIncrease", label: "Total increase in ER share", strong: true, highlight: true },
      { key: "eeIncrease", label: "Increase in EE share" },
    ],
  },
  {
    title: "Overall",
    tone: "bg-[#C00000]",
    cols: [{ key: "overallIncrease", label: "Overall increase (salary + ER share)", strong: true, highlight: true }],
  },
];

const hl = "bg-[#FFF2CC] text-[#111]";
// The daily increase (mandatory or wage distortion).
const green = "bg-[#D9EAD3] text-[#111]";

// The Cabanatuan-style salary increase computation, as signed by management.
export function WageIncreaseDocument({ doc, signatures }: { doc: ManagementDocument; signatures: Partial<Record<MdStep, string>> }) {
  const d = doc.data;
  const s = d.summary;
  const at = mdSignedAt(doc);
  const names: Record<MdStep, string | null> = { prepare: doc.prepareName, check: doc.checkName, approve: doc.approveName };

  return (
    // A white sheet in every theme, like the printed computation.
    <div className="space-y-5 rounded-xl border border-[#d4d4d4] bg-white p-4 text-[#111] sm:p-6">
      <div>
        <h2 className="text-lg font-semibold text-[#111]">{doc.title}</h2>
        <p className="text-sm text-[#444]">
          {d.wageOrder} · effective {longDate(d.effective)} · minimum wage ₱{money(d.inputs.oldMinimum)} → ₱{money(d.inputs.newMinimum)} (+₱{money(d.inputs.increase)} a day)
        </p>
        {d.toConfirm && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-[var(--status-warning,#b7791f)]/50 bg-[var(--status-warning,#b7791f)]/10 px-3 py-2 text-xs text-[#444]">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            <span>The new minimum wage (₱{money(d.inputs.newMinimum)}) and its effective date are still to be confirmed against the official wage order.</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Increase in monthly salary", value: s.salaryIncrease },
          { label: "Increase in ER share a month", value: s.erIncrease },
          { label: "Overall increase a month", value: s.overallIncrease, strong: true },
          { label: "Overall increase a year", value: s.overallIncrease * 12, strong: true },
        ].map((k) => (
          <div key={k.label} className={`rounded-xl border bg-[#fff] p-3 ${k.strong ? "border-[#1F5E3B] border-l-4" : "border-[#d4d4d4]"}`}>
            <div className="text-xs text-[#666]">{k.label}</div>
            <div className="mt-1 text-lg font-semibold text-[#111] tabular-nums">{peso(k.value)}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[#d4d4d4] bg-[#fff]">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-[#d4d4d4] text-left text-xs text-[#666]">
              <th className="px-3 py-2 font-medium">Summary ({s.employees} employees: {s.minimumWage} minimum wage, {s.aboveMinimum} above minimum, {s.fixedRate} fixed rate)</th>
              <th className="px-3 py-2 text-right font-medium">Before</th>
              <th className="px-3 py-2 text-right font-medium">After</th>
              <th className="px-3 py-2 text-right font-medium">Increase</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {[
              { label: "Total monthly salary (basic + allowance)", a: s.oldTotalSalary, b: s.newTotalSalary, c: s.salaryIncrease },
              { label: "Employer share (SSS incl. EC + PhilHealth)", a: s.oldEr, b: s.newEr, c: s.erIncrease },
              { label: "Employee share (SSS + PhilHealth)", a: s.oldEe, b: s.newEe, c: s.eeIncrease },
            ].map((r) => (
              <tr key={r.label} className="border-b border-[#e5e5e5]">
                <td className="px-3 py-2 text-[#111]">{r.label}</td>
                <td className="px-3 py-2 text-right text-[#444]">{peso(r.a)}</td>
                <td className="px-3 py-2 text-right text-[#444]">{peso(r.b)}</td>
                <td className="px-3 py-2 text-right font-semibold text-[#111]">{peso(r.c)}</td>
              </tr>
            ))}
            <tr>
              <td className="px-3 py-2 font-semibold text-[#111]">Overall increase (salary + employer share)</td>
              <td />
              <td className="px-3 py-2 text-right text-xs text-[#666]">a year: {peso(s.overallIncrease * 12)}</td>
              <td className={`px-3 py-2 text-right font-semibold ${hl}`}>{peso(s.overallIncrease)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Scrolls inside its own box so the headings (top) and the names (left) stay in view. */}
      <div className="max-h-[75vh] overflow-auto rounded-xl border border-[#d4d4d4] bg-[#fff]">
        <table className="w-max min-w-full border-separate border-spacing-0 text-xs tabular-nums">
          <thead className="sticky top-0 z-20">
            <tr>
              <th className="sticky left-0 z-30 bg-[#1F5E3B] px-2 py-1.5 text-left font-semibold text-white">Employee</th>
              <th colSpan={2} className="bg-[#1F5E3B]" />
              {GROUPS.map((g) => (
                <th key={g.title} colSpan={g.cols.length} className={`${g.tone} border-l border-white/30 px-2 py-1.5 text-center font-semibold text-white`}>
                  {g.title}
                </th>
              ))}
            </tr>
            <tr className="text-[#666]">
              <th className="sticky left-0 z-30 min-w-[190px] border-r border-b border-[#d4d4d4] bg-[#fff] px-2 py-2 text-left font-medium">Name</th>
              <th className="min-w-[150px] border-b border-[#d4d4d4] bg-[#fff] px-2 py-2 text-left font-medium">Position</th>
              <th className="min-w-[150px] border-b border-[#d4d4d4] bg-[#fff] px-2 py-2 text-left font-medium">Classification</th>
              {GROUPS.flatMap((g) =>
                g.cols.map((c) => (
                  <th key={g.title + c.key} className={`max-w-[96px] min-w-[84px] border-b border-l border-[#d4d4d4] px-2 py-2 text-right align-bottom font-medium ${c.green ? `${green} font-semibold` : "bg-[#fff]"}`}>
                    {c.label}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {byNewTotal(d.rows).map((r) => (
              <tr key={r.no}>
                <td className="sticky left-0 z-10 border-r border-b border-[#e5e5e5] bg-[#fff] px-2 py-1.5 font-medium whitespace-nowrap text-[#111]">{r.name}</td>
                <td className="border-b border-[#e5e5e5] px-2 py-1.5 whitespace-nowrap text-[#444]">{r.position}</td>
                <td className="border-b border-[#e5e5e5] px-2 py-1.5 whitespace-nowrap text-[#444]">{r.classification}</td>
                {GROUPS.flatMap((g) =>
                  g.cols.map((c) => (
                    <td key={g.title + c.key} className={`border-b border-l border-[#e5e5e5] px-2 py-1.5 text-right ${c.strong ? "font-semibold" : ""} ${c.green ? green : c.highlight ? hl : "text-[#111]"}`}>
                      {money((r[c.key] as number | null | undefined) ?? (c.key === "accountingIncrease" ? 0 : null))}
                    </td>
                  )),
                )}
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="sticky left-0 z-10 border-r border-[#e5e5e5] bg-[#fff] px-2 py-2 text-[#111]">TOTAL</td>
              <td colSpan={2} />
              {GROUPS.flatMap((g) =>
                g.cols.map((c) => (
                  <td key={g.title + c.key} className={`border-l border-[#e5e5e5] px-2 py-2 text-right ${c.green ? green : c.highlight ? hl : "text-[#111]"}`}>
                    {d.totals[c.key] == null ? "" : money(d.totals[c.key])}
                  </td>
                )),
              )}
            </tr>
          </tbody>
        </table>
      </div>

      <ol className="list-decimal space-y-1 pl-5 text-xs text-[#444]">
        {d.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ol>

      <div className="grid gap-4 rounded-xl border border-[#d4d4d4] bg-white p-4 text-[#111] sm:grid-cols-3">
        {(["prepare", "check", "approve"] as MdStep[]).map((step) => (
          <div key={step}>
            <div className="text-xs">{STEP_LABEL[step]}:</div>
            <div className="flex h-16 items-end">
              {signatures[step] && (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from Supabase Storage
                <img src={signatures[step]} alt={`${STEP_LABEL[step]} signature`} className="max-h-16 max-w-[150px] object-contain" />
              )}
            </div>
            <div className="border-t border-[#111] pt-1 text-sm font-semibold uppercase">{names[step] || (step === "prepare" ? "HR" : "—")}</div>
            <div className="text-xs italic">{d.titles?.[step] ?? ""}</div>
            <div className="text-[11px] text-[#555]">{at[step] ? `Signed ${longDate(at[step]!)}` : "Not signed yet"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
