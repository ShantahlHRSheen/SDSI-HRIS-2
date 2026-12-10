"use client";

import { CalendarCheck2, Coins } from "lucide-react";
import { balanceFor, creditsPerPeriod, paidLeaveEligibleFrom, type PeriodBalance } from "@/lib/leave-policy";
import type { LeaveRequest, LeaveType } from "@/lib/types";

// The employee's Vacation and Sick Leave for the year, both halves:
// January–June (no longer usable once July comes — unused Vacation Leave is
// converted to cash) and July–December (what's available now).
const n = (x: number) => (Math.round(x * 100) / 100).toString();

export function MyVlSlYear({ employeeId, leaveTypes, requests, today }: { employeeId: string; leaveTypes: LeaveType[]; requests: LeaveRequest[]; today: string }) {
  const year = today.slice(0, 4);
  const secondHalf = Number(today.slice(5, 7)) >= 7;
  const types = ["lt-vl", "lt-sl"].map((id) => leaveTypes.find((t) => t.id === id)).filter((t): t is LeaveType => !!t);
  if (!types.length) return null;

  const rows = types.map((lt) => {
    // Leave taken before the HRIS comes in as a lower balance (HR's leave
    // balance sheet), so it's shown as used out of the full half-year credits.
    const base = creditsPerPeriod(lt);
    const show = (b: PeriodBalance) => { const total = Math.max(b.credits, base); return { credits: total, used: total - b.remaining, remaining: b.remaining }; };
    const h1 = show(balanceFor(requests, employeeId, lt, `${year}-06-30`));
    const h2 = show(balanceFor(requests, employeeId, lt, `${year}-12-31`));
    const from = paidLeaveEligibleFrom(employeeId, lt.id);
    return { lt, h1, h2, from };
  });

  const half = (label: string, b: { credits: number; used: number; remaining: number }, current: boolean, past: boolean, lt: LeaveType, from: string | null, end: string) => {
    const notYet = from && end < from;
    return (
      <div className={`rounded-lg border p-3 ${current ? "border-[var(--series-1)]/60 bg-[var(--series-1)]/5" : "border-[var(--border-hairline)]"}`}>
        <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
          {label}
          {current && <span className="rounded-full bg-[var(--series-1)] px-1.5 py-px text-[10px] font-semibold text-[var(--on-accent)]">Now</span>}
        </div>
        {notYet ? (
          <div className="text-xs text-[var(--text-muted)]">No paid credits yet (1 year of service)</div>
        ) : (
          <>
            <div className="flex items-baseline gap-1.5">
              <span className={`text-2xl font-semibold ${past ? "text-[var(--text-muted)]" : "text-[var(--text-primary)]"}`}>{n(b.remaining)}</span>
              <span className="text-xs text-[var(--text-muted)]">
                {past ? "unused" : "available"} · {n(b.used)} used of {n(b.credits)}
              </span>
            </div>
            {past && b.remaining > 0 && (
              <div className="mt-1 flex items-start gap-1 text-[11px] text-amber-600">
                {lt.id === "lt-vl" ? (
                  <>
                    <Coins size={12} className="mt-px shrink-0" /> Can&rsquo;t be used anymore — converted to cash (monetized Vacation Leave)
                  </>
                ) : (
                  <>Can&rsquo;t be used anymore — not carried over to Jul–Dec</>
                )}
              </div>
            )}
            {past && b.remaining <= 0 && <div className="mt-1 text-[11px] text-[var(--text-muted)]">All used</div>}
            {!past && !current && <div className="mt-1 text-[11px] text-[var(--text-muted)]">Starts July 1</div>}
          </>
        )}
      </div>
    );
  };

  return (
    <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
      <div className="mb-3 flex items-center gap-1.5 text-sm font-medium text-[var(--text-primary)]">
        <CalendarCheck2 size={16} className="text-[var(--series-1)]" /> My Vacation &amp; Sick Leave {year}
      </div>
      <div className="space-y-3">
        {rows.map(({ lt, h1, h2, from }) => (
          <div key={lt.id} className="grid items-stretch gap-2 sm:grid-cols-[140px_1fr_1fr]">
            <div className="self-center text-sm font-medium text-[var(--text-primary)]">{lt.name}</div>
            {half(`Jan–Jun ${year}`, h1, !secondHalf, secondHalf, lt, from, `${year}-06-30`)}
            {half(`Jul–Dec ${year}`, h2, secondHalf, false, lt, from, `${year}-12-31`)}
          </div>
        ))}
      </div>
    </div>
  );
}
