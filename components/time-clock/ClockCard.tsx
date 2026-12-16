"use client";

import { useState } from "react";
import { Loader2, LogIn, LogOut, MapPin } from "lucide-react";
import { SelfieCamera } from "@/components/time-clock/SelfieCamera";
import { currentPosition, distanceM, punch, STATUS_LABEL, type OfficePin, type Punch, type PunchKind } from "@/lib/time-clock";

const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const hhmm = (t: string | null) => {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const statusTone = (s: Punch["status"]) =>
  s === "inside" ? "text-[var(--status-good)]" : s === "outside" ? "text-[var(--status-critical)]" : "text-[var(--status-warning)]";

// The employee's Clock in / Clock out: location first, then a live selfie.
export function ClockCard({
  employeeId,
  branchName,
  pin,
  today,
  onPunched,
}: {
  employeeId: string;
  branchName: string;
  pin: OfficePin | null;
  today: Punch[];
  onPunched: () => void;
}) {
  const [step, setStep] = useState<null | { kind: PunchKind; phase: "locating" } | { kind: PunchKind; phase: "camera"; pos: { lat: number; lng: number; accuracy: number } }>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Punch | null>(null);

  const last = today[0] ?? null; // newest first
  const next: PunchKind = last?.kind === "in" ? "out" : "in";
  const hasPin = pin?.lat != null && pin?.lng != null;

  async function start(kind: PunchKind) {
    setError(null);
    setDone(null);
    setStep({ kind, phase: "locating" });
    try {
      const pos = await currentPosition();
      setStep({ kind, phase: "camera", pos });
    } catch (e) {
      setStep(null);
      setError(e instanceof Error ? e.message : "Couldn't get your location.");
    }
  }

  async function taken(kind: PunchKind, pos: { lat: number; lng: number; accuracy: number }, jpeg: Blob) {
    const saved = await punch(employeeId, kind, jpeg, pos);
    setStep(null);
    setDone(saved);
    onPunched();
  }

  const away = step?.phase === "camera" && hasPin ? Math.round(distanceM(step.pos, { lat: pin!.lat!, lng: pin!.lng! })) : null;

  return (
    <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-[var(--text-primary)]">{branchName} office</div>
          <div className="text-xs text-[var(--text-muted)]">
            Office hours {hhmm(pin?.shiftStart ?? null)} – {hhmm(pin?.shiftEnd ?? null)} · clock in within {pin?.radiusM ?? 100} m of the office
          </div>
        </div>
        {!hasPin && <span className="rounded-full bg-[var(--status-warning)]/15 px-2 py-0.5 text-xs text-[var(--status-warning)]">HR hasn&rsquo;t set the office location yet</span>}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {(["in", "out"] as const).map((kind) => (
          <button
            key={kind}
            onClick={() => start(kind)}
            disabled={!!step}
            className={`flex items-center justify-center gap-2 rounded-xl px-4 py-4 text-base font-semibold disabled:opacity-50 ${
              kind === next ? "bg-[var(--series-1)] text-[var(--on-accent)]" : "border border-[var(--border-hairline)] text-[var(--text-secondary)]"
            }`}
          >
            {step?.kind === kind && step.phase === "locating" ? <Loader2 size={18} className="animate-spin" /> : kind === "in" ? <LogIn size={18} /> : <LogOut size={18} />}
            {step?.kind === kind && step.phase === "locating" ? "Getting location…" : kind === "in" ? "Clock in" : "Clock out"}
          </button>
        ))}
      </div>

      {error && <div className="mt-3 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}
      {done && (
        <div className="mt-3 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm">
          <b>{done.kind === "in" ? "Clocked in" : "Clocked out"} at {time(done.punchedAt)}</b>
          <span className={`ml-2 ${statusTone(done.status)}`}>
            · {STATUS_LABEL[done.status]}
            {done.distanceM != null ? ` (${Math.round(done.distanceM)} m away)` : ""}
          </span>
          {done.status !== "inside" && <div className="mt-1 text-xs text-[var(--text-muted)]">Saved, and flagged for HR to check.</div>}
        </div>
      )}

      <div className="mt-4">
        <div className="mb-1 text-xs font-medium text-[var(--text-muted)]">Today</div>
        {today.length === 0 ? (
          <div className="text-sm text-[var(--text-muted)]">No clock-ins yet today.</div>
        ) : (
          <ul className="space-y-1">
            {[...today].reverse().map((p) => (
              <li key={p.id} className="flex items-center gap-2 text-sm">
                <MapPin size={14} className={statusTone(p.status)} />
                <span className="w-20 font-medium text-[var(--text-primary)]">{p.kind === "in" ? "In" : "Out"} {time(p.punchedAt)}</span>
                <span className={`text-xs ${statusTone(p.status)}`}>
                  {STATUS_LABEL[p.status]}
                  {p.distanceM != null ? ` · ${Math.round(p.distanceM)} m` : ""}
                </span>
                {p.review && <span className="text-xs text-[var(--text-muted)]">· HR {p.review}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      {step?.phase === "camera" && (
        <SelfieCamera
          title={`${step.kind === "in" ? "Clock in" : "Clock out"}${away != null ? ` · ${away} m from the office` : ""}`}
          onClose={() => setStep(null)}
          onTaken={(jpeg) => taken(step.kind, step.pos, jpeg)}
        />
      )}
    </div>
  );
}
