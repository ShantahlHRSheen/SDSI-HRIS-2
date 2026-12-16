"use client";

import { useCallback, useEffect, useState } from "react";
import { CloudOff, Loader2, LogIn, LogOut, MapPin, RefreshCw } from "lucide-react";
import { SelfieCamera } from "@/components/time-clock/SelfieCamera";
import { currentPosition, distanceM, STATUS_LABEL, type Punch, type PunchKind, type PunchStatus } from "@/lib/time-clock";
import { clock, queuedPunches, syncQueued, type ClockProfile, type ClockResult, type QueuedPunch } from "@/lib/time-clock-offline";

const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const manilaDay = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date(iso));
const hhmm = (t: string | null) => {
  if (!t) return "—";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
};
export const statusTone = (s: PunchStatus) =>
  s === "inside" ? "text-[var(--status-good)]" : s === "outside" ? "text-[var(--status-critical)]" : "text-[var(--status-warning)]";

type Row = { key: string; kind: PunchKind; at: string; status: PunchStatus; distance: number | null; review?: Punch["review"]; waiting?: boolean; error?: string };

// The employee's Clock in / Clock out: location first, then a live selfie.
// Works offline: the clock-in is kept on the phone and sent when it's back
// online (lib/time-clock-offline.ts).
export function ClockCard({ profile, today, onPunched }: { profile: ClockProfile; today: Punch[]; onPunched: () => void }) {
  const pin = profile.pin;
  const [step, setStep] = useState<null | { kind: PunchKind; phase: "locating" } | { kind: PunchKind; phase: "camera"; pos: { lat: number; lng: number; accuracy: number } }>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<ClockResult | null>(null);
  const [waiting, setWaiting] = useState<QueuedPunch[]>([]);
  const [online, setOnline] = useState(true);
  const [syncNote, setSyncNote] = useState<string | null>(null);

  const refreshQueue = useCallback(async () => {
    try {
      setWaiting((await queuedPunches()).filter((q) => q.employeeId === profile.employeeId));
    } catch {
      setWaiting([]);
    }
  }, [profile.employeeId]);

  const sync = useCallback(async () => {
    if (!navigator.onLine) return;
    try {
      const { sent, left } = await syncQueued(profile.employeeId);
      if (sent) {
        setSyncNote(`Sent ${sent} clock-in${sent === 1 ? "" : "s"} saved on this phone.`);
        onPunched();
      }
      if (left && !sent) setSyncNote(null);
    } catch {
      // try again later
    }
    refreshQueue();
  }, [profile.employeeId, onPunched, refreshQueue]);

  useEffect(() => {
    const on = () => {
      setOnline(navigator.onLine);
      if (navigator.onLine) sync();
    };
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    const t = window.setInterval(sync, 60_000);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
      window.clearInterval(t);
    };
  }, [sync]);

  const todayKey = manilaDay(new Date().toISOString());
  const rows: Row[] = [
    ...today.map((p) => ({ key: p.id, kind: p.kind, at: p.punchedAt, status: p.status, distance: p.distanceM, review: p.review })),
    ...waiting
      .filter((q) => manilaDay(q.punchedAt) === todayKey)
      .map((q) => {
        const d = pin?.lat != null && pin?.lng != null ? distanceM(q, { lat: pin.lat, lng: pin.lng }) : null;
        const status: PunchStatus = d == null ? "no_pin" : d <= pin!.radiusM ? "inside" : d - q.accuracy <= pin!.radiusM ? "low_accuracy" : "outside";
        return { key: q.clientId, kind: q.kind, at: q.punchedAt, status, distance: d, waiting: true, error: q.lastError };
      }),
  ].sort((a, b) => a.at.localeCompare(b.at));
  const last = rows.at(-1) ?? null;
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
    const r = await clock(profile, kind, jpeg, pos);
    setStep(null);
    setDone(r);
    if (r.saved === "server") onPunched();
    refreshQueue();
  }

  const away = step?.phase === "camera" && hasPin ? Math.round(distanceM(step.pos, { lat: pin!.lat!, lng: pin!.lng! })) : null;
  const doneAt = done ? (done.saved === "server" ? done.punch.punchedAt : done.queued.punchedAt) : "";
  const doneKind = done ? (done.saved === "server" ? done.punch.kind : done.queued.kind) : "in";
  const doneStatus = done ? (done.saved === "server" ? done.punch.status : done.status) : "inside";
  const doneDist = done ? (done.saved === "server" ? done.punch.distanceM : done.distanceM) : null;

  return (
    <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-semibold text-[var(--text-primary)]">{profile.branchName} office</div>
          <div className="text-xs text-[var(--text-muted)]">
            Office hours {hhmm(pin?.shiftStart ?? null)} – {hhmm(pin?.shiftEnd ?? null)} · clock in within {pin?.radiusM ?? 100} m of the office
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {!online && (
            <span className="flex items-center gap-1 rounded-full bg-[var(--status-warning)]/15 px-2 py-0.5 text-xs text-[var(--status-warning)]">
              <CloudOff size={12} /> Offline — clock-ins are saved on this phone
            </span>
          )}
          {!hasPin && <span className="rounded-full bg-[var(--status-warning)]/15 px-2 py-0.5 text-xs text-[var(--status-warning)]">HR hasn&rsquo;t set the office location yet</span>}
        </div>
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
          <b>
            {doneKind === "in" ? "Clocked in" : "Clocked out"} at {time(doneAt)}
          </b>
          <span className={`ml-2 ${statusTone(doneStatus)}`}>
            · {STATUS_LABEL[doneStatus]}
            {doneDist != null ? ` (${Math.round(doneDist)} m away)` : ""}
          </span>
          {done.saved === "phone" && <div className="mt-1 text-xs text-[var(--status-warning)]">No signal — saved on this phone. It&rsquo;s sent automatically when you&rsquo;re back online.</div>}
          {doneStatus !== "inside" && <div className="mt-1 text-xs text-[var(--text-muted)]">Flagged for HR to check.</div>}
        </div>
      )}
      {syncNote && <div className="mt-2 text-xs text-[var(--status-good)]">{syncNote}</div>}

      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-[var(--text-muted)]">
          <span>Today</span>
          {waiting.length > 0 && online && (
            <button onClick={sync} className="flex items-center gap-1 text-[var(--series-1)]">
              <RefreshCw size={12} /> Send {waiting.length} saved on this phone
            </button>
          )}
        </div>
        {rows.length === 0 ? (
          <div className="text-sm text-[var(--text-muted)]">No clock-ins yet today.</div>
        ) : (
          <ul className="space-y-1">
            {rows.map((p) => (
              <li key={p.key} className="flex flex-wrap items-center gap-x-2 text-sm">
                <MapPin size={14} className={statusTone(p.status)} />
                <span className="font-medium whitespace-nowrap text-[var(--text-primary)]">
                  {p.kind === "in" ? "In" : "Out"} {time(p.at)}
                </span>
                <span className={`text-xs ${statusTone(p.status)}`}>
                  {STATUS_LABEL[p.status]}
                  {p.distance != null ? ` · ${Math.round(p.distance)} m` : ""}
                </span>
                {p.waiting && <span className="text-xs text-[var(--status-warning)]">· saved on this phone, not sent yet</span>}
                {p.error && <span className="w-full pl-6 text-xs text-[var(--status-critical)]">Not accepted: {p.error}</span>}
                {p.review && <span className="text-xs text-[var(--text-muted)]">· HR {p.review}</span>}
              </li>
            ))}
          </ul>
        )}
        {waiting.some((q) => manilaDay(q.punchedAt) !== todayKey) && (
          <div className="mt-2 text-xs text-[var(--status-warning)]">
            {waiting.filter((q) => manilaDay(q.punchedAt) !== todayKey).length} earlier clock-in(s) still saved on this phone — they&rsquo;ll be sent when you&rsquo;re online.
          </div>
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
