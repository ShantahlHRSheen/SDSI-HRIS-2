"use client";

import type { ManagementDocument, MdStep } from "@/lib/management-documents";
import { STEP_LABEL, byNewTotal, mdSignedAt } from "@/lib/management-documents";
import { GROUPS, type Col } from "./WageIncreaseDocument";

const money = (n: number | null | undefined) => (n == null ? "—" : (Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
const peso = (n: number) => `₱${money(n)}`;
const longDate = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00` : iso).toLocaleDateString("en-PH", { year: "numeric", month: "long", day: "numeric" });

const cell = "border border-[#bbb] px-1 py-0";
const HL = "#FFF2CC";
const GREEN = "#D9EAD3";

// The printed salary increase (A4 landscape, .md-print in globals.css): the
// 33-column table in two parts so it stays readable — Part 1 before and
// after the increase, Part 2 the contributions and the overall increase.
export function WageIncreasePrint({ doc, signatures }: { doc: ManagementDocument; signatures: Partial<Record<MdStep, string>> }) {
  const d = doc.data;
  const s = d.summary;
  const rows = byNewTotal(d.rows);
  const at = mdSignedAt(doc);
  const names: Record<MdStep, string | null> = { prepare: doc.prepareName, check: doc.checkName, approve: doc.approveName };

  const part = (title: string, groups: typeof GROUPS, withDetails: boolean) => {
    const cols: Col[] = groups.flatMap((g) => g.cols);
    return (
      <div className="mt-3">
        <div className="mb-1 text-[9px] font-bold">{title}</div>
        <table className="w-full border-collapse text-[7.5px] leading-[1.35] tabular-nums">
          <thead>
            <tr>
              <th colSpan={withDetails ? 3 : 1} className={`${cell} bg-[#1F5E3B] text-left text-white`}>
                Employee
              </th>
              {groups.map((g) => (
                <th key={g.title} colSpan={g.cols.length} className={`${cell} text-center text-white`} style={{ background: g.tone.match(/#[0-9A-Fa-f]{6}/)?.[0] }}>
                  {g.title}
                </th>
              ))}
            </tr>
            <tr>
              <th className={`${cell} text-left`}>Name</th>
              {withDetails && <th className={`${cell} text-left`}>Position</th>}
              {withDetails && <th className={`${cell} text-left`}>Classification</th>}
              {cols.map((c) => (
                <th key={c.key} className={`${cell} text-right align-bottom`} style={c.green ? { background: GREEN } : undefined}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.no} style={{ breakInside: "avoid" }}>
                <td className={`${cell} font-semibold whitespace-nowrap`}>{r.name}</td>
                {withDetails && <td className={`${cell} whitespace-nowrap`}>{r.position}</td>}
                {withDetails && <td className={`${cell} whitespace-nowrap`}>{r.classification}</td>}
                {cols.map((c) => (
                  <td key={c.key} className={`${cell} text-right ${c.strong ? "font-semibold" : ""}`} style={c.green ? { background: GREEN } : c.highlight ? { background: HL } : undefined}>
                    {money((r[c.key] as number | null | undefined) ?? (c.key === "accountingIncrease" ? 0 : null))}
                  </td>
                ))}
              </tr>
            ))}
            <tr className="font-bold">
              <td className={cell} colSpan={withDetails ? 3 : 1}>
                TOTAL
              </td>
              {cols.map((c) => (
                <td key={c.key} className={`${cell} text-right`} style={c.green ? { background: GREEN } : c.highlight ? { background: HL } : { background: "#E2F0E8" }}>
                  {d.totals[c.key] == null ? "" : money(d.totals[c.key])}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    );
  };

  return (
    <div className="md-print bg-white text-[#111]">
      <div className="text-[13px] font-bold">{doc.title}</div>
      <div className="text-[9px]">
        {d.wageOrder} · effective {longDate(d.effective)} · minimum wage {peso(d.inputs.oldMinimum)} → {peso(d.inputs.newMinimum)} (+{peso(d.inputs.increase)} a day) · {s.employees} employees ({s.minimumWage} minimum wage, {s.aboveMinimum} above minimum, {s.fixedRate} fixed rate)
      </div>

      <table className="mt-2 border-collapse text-[9px] tabular-nums">
        <thead>
          <tr className="bg-[#1F5E3B] text-white">
            <th className={`${cell} text-left`}>Summary (a month)</th>
            <th className={`${cell} text-right`}>Before</th>
            <th className={`${cell} text-right`}>After</th>
            <th className={`${cell} text-right`}>Increase</th>
          </tr>
        </thead>
        <tbody>
          {[
            { label: "Total monthly salary (basic + allowance)", a: s.oldTotalSalary, b: s.newTotalSalary, c: s.salaryIncrease },
            { label: "Employer share (SSS incl. EC + PhilHealth)", a: s.oldEr, b: s.newEr, c: s.erIncrease },
            { label: "Employee share (SSS + PhilHealth)", a: s.oldEe, b: s.newEe, c: s.eeIncrease },
          ].map((r) => (
            <tr key={r.label}>
              <td className={`${cell} pr-6`}>{r.label}</td>
              <td className={`${cell} text-right`}>{peso(r.a)}</td>
              <td className={`${cell} text-right`}>{peso(r.b)}</td>
              <td className={`${cell} text-right font-semibold`}>{peso(r.c)}</td>
            </tr>
          ))}
          <tr className="font-bold">
            <td className={cell}>Overall increase (salary + employer share)</td>
            <td className={cell} />
            <td className={`${cell} text-right font-normal`}>a year: {peso(s.overallIncrease * 12)}</td>
            <td className={`${cell} text-right`} style={{ background: HL }}>
              {peso(s.overallIncrease)}
            </td>
          </tr>
        </tbody>
      </table>

      {part("Part 1 — Salary before and after the increase", GROUPS.slice(0, 2), true)}
      <div style={{ breakBefore: "page" }} />
      {part("Part 2 — SSS and PhilHealth contributions, and the overall increase", GROUPS.slice(2), false)}

      <ol className="mt-1.5 list-decimal pl-4 text-[7.5px] leading-tight">
        {d.notes.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ol>

      <div className="mt-2 grid grid-cols-3 gap-8 text-[9px] leading-tight" style={{ breakInside: "avoid" }}>
        {(["prepare", "check", "approve"] as MdStep[]).map((step) => (
          <div key={step}>
            <div>{STEP_LABEL[step]}:</div>
            <div className="flex h-10 items-end">
              {signatures[step] && (
                // eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL from Supabase Storage
                <img src={signatures[step]} alt="" className="max-h-10 max-w-[120px] object-contain" />
              )}
            </div>
            <div className="border-t border-[#111] pt-0.5 font-bold uppercase">{names[step] || "—"}</div>
            <div className="italic">{d.titles?.[step] ?? ""}</div>
            <div className="text-[8px] text-[#555]">{at[step] ? `Signed ${longDate(at[step]!)}` : "Not signed yet"}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
