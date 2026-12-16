"use client";

import { useEffect, useState } from "react";
import { Check, ExternalLink, X } from "lucide-react";
import { Modal } from "@/components/Modal";
import { fullName } from "@/lib/helpers";
import { reportSaveError } from "@/lib/save-errors";
import { mapsLink, reviewPunch, selfieUrls, STATUS_LABEL, type Punch } from "@/lib/time-clock";
import { statusTone } from "@/components/time-clock/ClockCard";
import type { Employee } from "@/lib/types";

const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));

// HR / management: the punches of a day range, with selfies; HR approves or
// rejects flagged ones.
export function PunchLog({ punches, employees, canReview, reviewer, onChanged }: { punches: Punch[]; employees: Employee[]; canReview: boolean; reviewer: string; onChanged: () => void }) {
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [open, setOpen] = useState<Punch | null>(null);
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const byId = new Map(employees.map((e) => [e.id, e]));

  const paths = punches.map((p) => p.selfiePath).filter((x): x is string => !!x);
  const key = paths.join("|");
  useEffect(() => {
    let live = true;
    selfieUrls(key ? key.split("|") : []).then((u) => live && setUrls(u));
    return () => {
      live = false;
    };
  }, [key]);

  const flagged = (p: Punch) => p.status !== "inside" || (p.clockDriftS != null && Math.abs(p.clockDriftS) > 120);
  const shown = onlyFlagged ? punches.filter(flagged) : punches;

  async function review(p: Punch, r: "approved" | "rejected" | null) {
    try {
      await reviewPunch(p.id, r, "", reviewer);
      setOpen(null);
      onChanged();
    } catch (e) {
      reportSaveError("Couldn't save the review", e);
    }
  }

  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-xs text-[var(--text-secondary)]">
        <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} className="accent-[var(--series-1)]" />
        Flagged only (outside the office, weak GPS, no office pin, or the phone&rsquo;s clock was off)
      </label>
      {shown.length === 0 ? (
        <div className="text-sm text-[var(--text-muted)]">No clock-ins for these dates.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[var(--text-muted)]">
                <th className="px-2 py-2 font-medium">Selfie</th>
                <th className="px-2 py-2 font-medium">Employee</th>
                <th className="px-2 py-2 font-medium">Time</th>
                <th className="px-2 py-2 font-medium">Status</th>
                <th className="px-2 py-2 font-medium">Review</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const e = byId.get(p.employeeId);
                const url = p.selfiePath ? urls[p.selfiePath] : undefined;
                return (
                  <tr key={p.id} className="cursor-pointer border-b border-[var(--gridline)] last:border-0 hover:bg-[var(--gridline)]/30" onClick={() => setOpen(p)}>
                    <td className="px-2 py-1.5">
                      {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
                      {url ? <img src={url} alt="" className="h-10 w-10 rounded-md object-cover" /> : <div className="h-10 w-10 rounded-md bg-[var(--gridline)]" />}
                    </td>
                    <td className="px-2 py-1.5 text-[var(--text-primary)]">{e ? fullName(e) : p.employeeId}</td>
                    <td className="px-2 py-1.5 whitespace-nowrap text-[var(--text-secondary)]">
                      {p.kind === "in" ? "In" : "Out"} · {time(p.punchedAt)}
                      {p.offline && <span className="block text-xs text-[var(--status-warning)]">Offline · sent {p.syncedAt ? time(p.syncedAt) : ""}</span>}
                      {p.clockDriftS != null && Math.abs(p.clockDriftS) > 120 && (
                        <span className="block text-xs text-[var(--status-critical)]">Phone clock off by {Math.round(Math.abs(p.clockDriftS) / 60)} min</span>
                      )}
                    </td>
                    <td className={`px-2 py-1.5 text-xs ${statusTone(p.status)}`}>
                      {STATUS_LABEL[p.status]}
                      {p.distanceM != null ? ` · ${Math.round(p.distanceM)} m` : ""}
                      {p.accuracyM != null ? <span className="text-[var(--text-muted)]"> (±{Math.round(p.accuracyM)} m)</span> : null}
                    </td>
                    <td className="px-2 py-1.5 text-xs text-[var(--text-secondary)]">
                      {p.review ? (p.review === "approved" ? "Approved" : "Rejected") : p.status !== "inside" || (p.clockDriftS != null && Math.abs(p.clockDriftS) > 120) ? "To check" : ""}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open ? `${byId.get(open.employeeId) ? fullName(byId.get(open.employeeId)!) : ""} — clock ${open.kind}` : ""}>
        {open && (
          <div className="space-y-3 text-sm">
            {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
            {open.selfiePath && urls[open.selfiePath] && <img src={urls[open.selfiePath]} alt="Selfie" className="mx-auto max-h-[360px] rounded-lg" />}
            <div className="text-[var(--text-secondary)]">
              {time(open.punchedAt)} {open.offline ? `(saved on the phone with no signal; sent ${open.syncedAt ? time(open.syncedAt) : ""})` : "(server time)"} · <span className={statusTone(open.status)}>{STATUS_LABEL[open.status]}</span>
              {open.distanceM != null ? ` · ${Math.round(open.distanceM)} m from the office` : ""}
              {open.accuracyM != null ? ` · GPS ±${Math.round(open.accuracyM)} m` : ""}
              {open.clockDriftS != null && Math.abs(open.clockDriftS) > 120 ? ` · the phone's clock was ${Math.round(Math.abs(open.clockDriftS) / 60)} min ${open.clockDriftS > 0 ? "ahead" : "behind"} when sent` : ""}
            </div>
            {open.lat != null && open.lng != null && (
              <a href={mapsLink(open.lat, open.lng)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[var(--series-1)] hover:underline">
                <ExternalLink size={13} /> Where they clocked in (Google Maps)
              </a>
            )}
            {canReview && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--border-hairline)] pt-3">
                <button onClick={() => review(open, "approved")} className="flex items-center gap-1.5 rounded-lg bg-[var(--status-good)] px-3 py-1.5 text-sm font-medium text-white">
                  <Check size={14} /> Approve
                </button>
                <button onClick={() => review(open, "rejected")} className="flex items-center gap-1.5 rounded-lg bg-[var(--status-critical)] px-3 py-1.5 text-sm font-medium text-white">
                  <X size={14} /> Reject
                </button>
                {open.review && (
                  <button onClick={() => review(open, null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
                    Clear review
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
