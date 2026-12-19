"use client";

import { AlertTriangle } from "lucide-react";
import type { ManagementDocument, MdStep, WageIncreaseRow } from "@/lib/management-documents";
import { STEP_LABEL, mdSignedAt } from "@/lib/management-documents";

const money = (n: number | null | undefined) => (n == null ? "—" : (Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const peso = (n: number | null | undefined) => (n == null ? "—" : `₱${money(n)}`);
const longDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });

type Col = { key: keyof WageIncreaseRow; label: string; strong?: boolean; highlight?: boolean };
const GROUPS: { title: string; tone: string; cols: Col[] }[] = [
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
      { key: "mandatory", label: "Mandatory increase (minimum wage)" },
      { key: "distortion", label: "Wage distortion adj. (Pineda)" },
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

// The Cabanatuan-style salary increase computation, as signed by management.
export function WageIncreaseDocument({ doc, signatures }: { doc: ManagementDocument; signatures: Partial<Record<MdStep, string>> }) {
  const d = doc.data;
  const s = d.summary;
  const at = mdSignedAt(doc);
  const names: Record<MdStep, string | null> = { prepare: doc.prepareName, check: doc.checkName, approve: doc.approveName };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">{doc.title}</h2>
        <p className="text-sm text-[var(--text-secondary)]">
          {d.wageOrder} · effective {longDate(d.effective)} · minimum wage ₱{money(d.inputs.oldMinimum)} → ₱{money(d.inputs.newMinimum)} (+₱{money(d.inputs.increase)} a day)
        </p>
        {d.toConfirm && (
          <div className="mt-2 flex items-start gap-2 rounded-lg border border-[var(--status-warning,#b7791f)]/50 bg-[var(--status-warning,#b7791f)]/10 px-3 py-2 text-xs text-[var(--text-secondary)]">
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
          <div key={k.label} className={`rounded-xl border bg-[var(--surface-1)] p-3 ${k.strong ? "border-[var(--series-1)] border-l-4" : "border-[var(--border-hairline)]"}`}>
            <div className="text-xs text-[var(--text-muted)]">{k.label}</div>
            <div className="mt-1 text-lg font-semibold text-[var(--text-primary)] tabular-nums">{peso(k.value)}</div>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)]">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[var(--text-muted)]">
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
              <tr key={r.label} className="border-b border-[var(--gridline)]">
                <td className="px-3 py-2 text-[var(--text-primary)]">{r.label}</td>
                <td className="px-3 py-2 text-right text-[var(--text-secondary)]">{peso(r.a)}</td>
                <td className="px-3 py-2 text-right text-[var(--text-secondary)]">{peso(r.b)}</td>
                <td className="px-3 py-2 text-right font-semibold text-[var(--text-primary)]">{peso(r.c)}</td>
              </tr>
            ))}
            <tr>
              <td className="px-3 py-2 font-semibold text-[var(--text-primary)]">Overall increase (salary + employer share)</td>
              <td />
              <td className="px-3 py-2 text-right text-xs text-[var(--text-muted)]">a year: {peso(s.overallIncrease * 12)}</td>
              <td className={`px-3 py-2 text-right font-semibold ${hl}`}>{peso(s.overallIncrease)}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)]">
        <table className="w-max min-w-full border-collapse text-xs tabular-nums">
          <thead>
            <tr>
              <th colSpan={3} className="sticky left-0 z-10 bg-[#1F5E3B] px-2 py-1.5 text-left font-semibold text-white">
                Employee
              </th>
              {GROUPS.map((g) => (
                <th key={g.title} colSpan={g.cols.length} className={`${g.tone} border-l border-white/30 px-2 py-1.5 text-center font-semibold text-white`}>
                  {g.title}
                </th>
              ))}
            </tr>
            <tr className="text-[var(--text-muted)]">
              <th className="sticky left-0 z-10 min-w-[190px] border-b border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-2 text-left font-medium">Name</th>
              <th className="min-w-[150px] border-b border-[var(--border-hairline)] px-2 py-2 text-left font-medium">Position</th>
              <th className="min-w-[150px] border-b border-[var(--border-hairline)] px-2 py-2 text-left font-medium">Classification</th>
              {GROUPS.flatMap((g) =>
                g.cols.map((c) => (
                  <th key={g.title + c.key} className="max-w-[96px] min-w-[84px] border-b border-l border-[var(--border-hairline)] px-2 py-2 text-right align-bottom font-medium">
                    {c.label}
                  </th>
                )),
              )}
            </tr>
          </thead>
          <tbody>
            {d.rows.map((r) => (
              <tr key={r.no} className="border-b border-[var(--gridline)]">
                <td className="sticky left-0 z-10 bg-[var(--surface-1)] px-2 py-1.5 font-medium whitespace-nowrap text-[var(--text-primary)]">{r.name}</td>
                <td className="px-2 py-1.5 whitespace-nowrap text-[var(--text-secondary)]">{r.position}</td>
                <td className="px-2 py-1.5 whitespace-nowrap text-[var(--text-secondary)]">{r.classification}</td>
                {GROUPS.flatMap((g) =>
                  g.cols.map((c) => (
                    <td key={g.title + c.key} className={`border-l border-[var(--gridline)] px-2 py-1.5 text-right ${c.strong ? "font-semibold" : ""} ${c.highlight ? hl : "text-[var(--text-primary)]"}`}>
                      {money(r[c.key] as number | null)}
                    </td>
                  )),
                )}
              </tr>
            ))}
            <tr className="font-semibold">
              <td className="sticky left-0 z-10 bg-[var(--surface-1)] px-2 py-2 text-[var(--text-primary)]">TOTAL</td>
              <td colSpan={2} />
              {GROUPS.flatMap((g) =>
                g.cols.map((c) => (
                  <td key={g.title + c.key} className={`border-l border-[var(--gridline)] px-2 py-2 text-right ${c.highlight ? hl : "text-[var(--text-primary)]"}`}>
                    {d.totals[c.key] == null ? "" : money(d.totals[c.key])}
                  </td>
                )),
              )}
            </tr>
          </tbody>
        </table>
      </div>

      <ol className="list-decimal space-y-1 pl-5 text-xs text-[var(--text-secondary)]">
        {d.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ol>

      <div className="grid gap-4 rounded-xl border border-[var(--border-hairline)] bg-white p-4 text-[#111] sm:grid-cols-3">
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
