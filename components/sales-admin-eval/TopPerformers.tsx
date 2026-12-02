"use client";

import { Award, Briefcase, Crown, Medal, ScrollText, Trophy } from "lucide-react";
import type { AwardEntry } from "@/lib/award-certificate-set";
import { jobItems, saeHeads, type SaeScores, type SalesAdminEvaluation } from "@/lib/sales-admin-eval";

// The top employee for each KPI (Job Performance item), for Sales, for
// Behavior, for Job Performance and overall — among the completed
// evaluations shown — with the award suggested for each.

export const KPI_AWARDS: Record<string, string> = {
  "Communication with superiors": "Excellent Communicator Award",
  "Time management": "On-Time Achiever Award",
  Productivity: "Productivity Champion Award",
  "Accuracy of works": "Precision & Accuracy Award",
  "Extra Effort": "Above and Beyond Award",
  "Quality of work done": "Quota Crusher Award",
  Accomplishment: "Goal Achiever Award",
  "Learning and growth strategies": "Growth Mindset Award",
  // Managers (phase 99).
  Leadership: "Leadership Excellence Award",
  "Decision making": "Sound Judgment Award",
  "Planning and organizing": "Master Planner Award",
  "Developing people": "People Developer Award",
  "Communication and coordination": "Bridge Builder Award",
  "Accountability for results": "Results Champion Award",
};
export const CATEGORY_AWARDS = {
  sales: "Top Seller Award",
  behavior: "Model Employee Award",
  job: "Outstanding Performer Award",
  overall: { "Year-end Evaluation": "Employee of the Year", "Monthly Evaluation": "Employee of the Month", default: "Top Performer Award" } as Record<string, string>,
};

// Managers (the Managerial evaluation form, phase 99) have their own awards,
// apart from the other employees'.
export const MANAGER_AWARDS = {
  behavior: "Model Leader Award",
  job: "Outstanding Manager Award",
  overall: { "Year-end Evaluation": "Manager of the Year", "Monthly Evaluation": "Manager of the Month", default: "Top Manager Award" } as Record<string, string>,
};
const MANAGER_KRAS = new Set(["Leadership", "Decision making", "Planning and organizing", "Developing people", "Communication and coordination", "Accountability for results"]);
export type AwardGroup = "staff" | "managerial";

export interface TopRow {
  e: SalesAdminEvaluation;
  s: SaeScores;
  w: { behavior: number; job: number; sales: number };
  department: string;
}

interface Pick {
  key: string;
  award: string;
  what: string;
  winners: TopRow[];
  score: string;
  big?: boolean;
  // For the certificate's wording, e.g. "an overall score of 97.95".
  detail: (r: TopRow) => string;
}

const fmt = (n: number) => (Math.round(n * 100) / 100).toFixed(2);

// Everyone with the highest `value`: when two or more tie, they all get the
// award (co-winners), listed by overall score.
function best(rows: TopRow[], value: (r: TopRow) => number | null): { winners: TopRow[]; v: number } | null {
  const scored = rows.map((r) => ({ r, v: value(r) })).filter((x): x is { r: TopRow; v: number } => x.v !== null);
  if (!scored.length) return null;
  const top = Math.max(...scored.map((x) => x.v));
  const winners = scored
    .filter((x) => Math.abs(x.v - top) < 1e-9)
    .map((x) => x.r)
    .sort((a, b) => b.s.total - a.s.total || a.e.employeeName.localeCompare(b.e.employeeName))
    .filter((r, i, all) => all.findIndex((x) => x.e.employeeId === r.e.employeeId) === i);
  return { winners, v: top };
}

// A head-rated Job Performance item, averaged across the heads (0–3).
function kpiRating(r: TopRow, kra: string): number | null {
  const i = jobItems(r.e.form).findIndex((x) => x.kra === kra);
  if (i < 0) return null;
  const xs = saeHeads(r.e)
    .map((h) => h?.job?.[i])
    .filter((x): x is number => typeof x === "number");
  return xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : null;
}

// The awards among the completed evaluations: Top 1–3, the category winners
// and each KPI's — for the cards and the certificates.
export function performanceAwards(rows: TopRow[], purpose: string, group: AwardGroup = "staff") {
  const mgr = group === "managerial";
  const done = rows.filter((r) => r.e.status === "done" && (r.e.form === "managerial") === mgr);
  const names = mgr ? MANAGER_AWARDS : CATEGORY_AWARDS;
  const k = (key: string) => (mgr ? `mgr-${key}` : key);
  const picks: Pick[] = [];
  // The overall award's name follows the evaluations shown (all Year-end: Employee of the Year).
  const purposes = new Set(done.map((r) => r.e.purpose));
  const overallName = names.overall[purpose || (purposes.size === 1 ? [...purposes][0] : "")] ?? names.overall.default;
  const add = (key: string, award: string, what: string, b: ReturnType<typeof best>, score: (v: number, r: TopRow) => string, detail: (r: TopRow) => string, big = false) => {
    if (b) picks.push({ key: k(key), award, what, winners: b.winners, score: score(b.v, b.winners[0]), big, detail });
  };
  const overallDetail = (r: TopRow) => `an overall score of ${fmt(r.s.total)}`;
  // Category winners (as % of each form's weight, so both forms compare).
  if (done.length) {
    add("overall", overallName, "Highest overall score", best(done, (r) => r.s.total), (v) => `${fmt(v)} / 100`, overallDetail, true);
    add("behavior", names.behavior, "Highest in Behavior", best(done, (r) => (r.w.behavior ? (r.s.behavior / r.w.behavior) * 100 : null)), (_, r) => `${fmt(r.s.behavior)} / ${r.w.behavior}`, (r) => `a Behavior score of ${fmt(r.s.behavior)} out of ${r.w.behavior}`, true);
    add("job", names.job, "Highest in Job Performance", best(done, (r) => (r.w.job ? (r.s.job / r.w.job) * 100 : null)), (_, r) => `${fmt(r.s.job)} / ${r.w.job}`, (r) => `a Job Performance score of ${fmt(r.s.job)} out of ${r.w.job}`, true);
    if (done.some((r) => r.w.sales > 0)) add("sales", CATEGORY_AWARDS.sales, "Highest in Sales", best(done, (r) => (r.w.sales ? r.s.sales : null)), (v) => `${fmt(v)} / 80`, (r) => `a Sales score of ${fmt(r.s.sales)} out of 80`);
    // Each KPI the shown evaluations use.
    // Managers: only the three awards above (no KPI awards).
    for (const kra of mgr ? [] : Object.keys(KPI_AWARDS).filter((x) => !MANAGER_KRAS.has(x))) {
      const b = best(done, (r) => kpiRating(r, kra));
      const v = b ? Math.round(b.v * 100) / 100 : 0;
      add(`kpi-${kra}`, KPI_AWARDS[kra], kra, b, () => `${v} / 3`, () => (v === 3 ? "a perfect rating of 3 out of 3" : `a rating of ${v} out of 3`));
    }
  }
  // Top 1, 2 and 3 by overall score (each employee once, by their best);
  // tied employees share a place.
  const bestOf = new Map<string, TopRow>();
  for (const r of done) {
    const cur = bestOf.get(r.e.employeeId);
    if (!cur || r.s.total > cur.s.total) bestOf.set(r.e.employeeId, r);
  }
  // (Top 1–3: the other employees only.)
  const levels = mgr ? [] : [...new Set([...bestOf.values()].map((r) => Math.round(r.s.total * 100) / 100))].sort((a, b) => b - a).slice(0, 3);
  const podium = levels.map((lv) => [...bestOf.values()].filter((r) => Math.round(r.s.total * 100) / 100 === lv).sort((a, b) => a.e.employeeName.localeCompare(b.e.employeeName)));
  const winner = (r: TopRow, detail: string) => ({ employeeId: r.e.employeeId, name: r.e.employeeName, detail });
  const entries: AwardEntry[] = [
    ...podium.map((ws, i) => ({ key: `top-${i + 1}`, award: `Top ${i + 1}`, winners: ws.map((w) => winner(w, overallDetail(w))) })),
    ...picks.map((p) => ({ key: p.key, award: p.award, winners: p.winners.map((w) => winner(w, p.detail(w))) })),
  ];
  return { done, picks, podium, entries };
}

// A small "Certificate" button on an award card.
export function CertButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="ml-auto flex shrink-0 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-1.5 py-0.5 text-[11px] text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40" title="Certificate (PDF)">
      <ScrollText size={12} /> Certificate
    </button>
  );
}

export function TopPerformers({ rows, purpose, onCertificate, group = "staff" }: { rows: TopRow[]; purpose: string; onCertificate?: (entry: AwardEntry) => void; group?: AwardGroup }) {
  const { done, picks, podium, entries } = performanceAwards(rows, purpose, group);
  if (!done.length) return null;
  const entryOf = (key: string) => entries.find((x) => x.key === key);
  const medal = ["text-amber-400", "text-slate-300", "text-orange-400"];

  const card = (p: Pick) => {
    const co = p.winners.length > 1;
    return (
      <div key={p.key} className={`rounded-xl border p-3 ${p.big ? "border-[var(--series-1)]/50 bg-[var(--series-1)]/5" : "border-[var(--border-hairline)] bg-[var(--surface-1)]"}`}>
        <div className="flex items-start gap-2">
          {p.key === "overall" ? <Crown size={18} className="mt-0.5 shrink-0 text-amber-400" /> : p.big ? <Trophy size={17} className="mt-0.5 shrink-0 text-amber-400" /> : <Award size={16} className="mt-0.5 shrink-0 text-[var(--series-1)]" />}
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[var(--text-primary)]">{p.award}</div>
            <div className="text-[11px] text-[var(--text-muted)]">
              {p.what}
              {co && <span className="ml-1 rounded-full bg-amber-400/15 px-1.5 py-px font-medium text-amber-500">Tie · {p.winners.length} co-winners</span>}
            </div>
          </div>
          {onCertificate && <CertButton onClick={() => onCertificate(entryOf(p.key)!)} />}
        </div>
        <div className="mt-2 flex items-end justify-between gap-2">
          <div className="min-w-0 space-y-1">
            {p.winners.map((w) => (
              <div key={w.e.id} className="min-w-0">
                <div className="truncate font-medium text-[var(--text-primary)]">{w.e.employeeName}</div>
                <div className="truncate text-[11px] text-[var(--text-muted)]">{w.department}</div>
              </div>
            ))}
          </div>
          <div className="shrink-0 text-sm font-bold text-[var(--text-primary)] tabular-nums">{p.score}</div>
        </div>
      </div>
    );
  };

  return (
    <div className="mb-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--gridline)]/10 p-3">
      <div className="mb-2 flex items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
        {group === "managerial" ? (
          <>
            <Briefcase size={16} className="text-amber-400" /> Managerial awards
            <span className="text-xs font-normal text-[var(--text-muted)]">— among the {done.length} completed managerial evaluation{done.length === 1 ? "" : "s"} shown</span>
          </>
        ) : (
          <>
            <Trophy size={16} className="text-amber-400" /> Top performers &amp; suggested awards
            <span className="text-xs font-normal text-[var(--text-muted)]">— among the {done.length} completed evaluation{done.length === 1 ? "" : "s"} shown (managers are awarded separately)</span>
          </>
        )}
      </div>
      <div className="mb-2 grid gap-2 sm:grid-cols-3">
        {podium.map((ws, i) => (
          <div key={i} className={`rounded-xl border p-3 ${i === 0 ? "border-amber-400/60 bg-amber-400/10" : "border-[var(--border-hairline)] bg-[var(--surface-1)]"}`}>
            <div className="flex items-center gap-2">
              <Medal size={18} className={`shrink-0 ${medal[i]}`} />
              <div className="text-sm font-semibold text-[var(--text-primary)]">Top {i + 1}</div>
              {ws.length > 1 && <span className="rounded-full bg-amber-400/15 px-1.5 py-px text-[11px] font-medium text-amber-500">Tie · {ws.length}</span>}
              <div className="ml-auto text-sm font-bold text-[var(--text-primary)] tabular-nums">{fmt(ws[0].s.total)}</div>
              {onCertificate && <CertButton onClick={() => onCertificate(entryOf(`top-${i + 1}`)!)} />}
            </div>
            <div className="mt-2 space-y-1">
              {ws.map((w) => (
                <div key={w.e.employeeId} className="min-w-0">
                  <div className="truncate font-medium text-[var(--text-primary)]">{w.e.employeeName}</div>
                  <div className="truncate text-[11px] text-[var(--text-muted)]">{w.department}</div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mb-2 grid gap-2 sm:grid-cols-3">{picks.filter((p) => p.big).map(card)}</div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{picks.filter((p) => !p.big).map(card)}</div>
    </div>
  );
}
