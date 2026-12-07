"use client";

import { useEffect, useRef, useState } from "react";
import { Gift, Loader2, PartyPopper, Sparkles } from "lucide-react";
import { properName } from "@/lib/proper-name";
import type { GiftView } from "@/lib/gift-exchange";

// A participant's name: proper case, but anything in brackets kept as typed
// ("Sarah (OJT - Cosmetics)").
export const giftName = (n: string) => {
  const i = n.indexOf("(");
  return i < 0 ? properName(n) : `${properName(n.slice(0, i).trim())} ${n.slice(i)}`;
};

// One participant's bunutan: draw once (a short shuffle, then the reveal),
// their giftee, and the names already drawn (not by whom).
export function GiftDraw({ view, onDraw }: { view: GiftView; onDraw: () => Promise<GiftView> }) {
  const [v, setV] = useState(view);
  const [rolling, setRolling] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => void (timer.current && clearInterval(timer.current)), []);

  async function draw() {
    setError(null);
    setRolling(true);
    const others = v.names.filter((n) => n !== v.me);
    let i = 0;
    timer.current = setInterval(() => setShown(others[i++ % Math.max(others.length, 1)] ?? ""), 90);
    try {
      const [res] = await Promise.all([onDraw(), new Promise((r) => setTimeout(r, 2200))]);
      setV(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't draw. Please try again.");
    } finally {
      if (timer.current) clearInterval(timer.current);
      setRolling(false);
      setShown(null);
    }
  }

  const waiting = v.names.filter((n) => !v.drawnNames.includes(n));
  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-red-500/15 text-red-500">
          <Gift size={22} />
        </div>
        <div className="min-w-0">
          <div className="text-lg font-semibold text-[var(--text-primary)]">{v.title}</div>
          {v.note && <div className="mt-0.5 text-sm whitespace-pre-line text-[var(--text-secondary)]">{v.note}</div>}
          <div className="mt-0.5 text-xs text-[var(--text-muted)]">
            {v.total} participants · {v.drawnNames.length} drawn so far
          </div>
        </div>
      </div>

      <div className="my-5 rounded-xl border border-dashed border-[var(--border-hairline)] bg-[var(--gridline)]/15 px-4 py-6 text-center">
        {v.drawn && v.giftee ? (
          <>
            <div className="flex items-center justify-center gap-1.5 text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">
              <PartyPopper size={14} className="text-amber-400" /> Your nabunot, {giftName(v.me).split(" ")[0]}
            </div>
            <div className="mt-2 text-3xl font-bold text-[var(--series-1)]">{giftName(v.giftee)}</div>
            <div className="mt-2 text-xs text-[var(--text-muted)]">Keep it a secret! Only you can see this.</div>
          </>
        ) : rolling ? (
          <>
            <div className="text-xs font-medium tracking-wide text-[var(--text-muted)] uppercase">Bumubunot…</div>
            <div className="mt-2 h-9 text-3xl font-bold text-[var(--text-secondary)]">{shown ? giftName(shown) : ""}</div>
          </>
        ) : (
          <>
            <div className="text-sm text-[var(--text-secondary)]">Hi {giftName(v.me).split(" ")[0]}! Tap to draw who you&rsquo;ll give a gift to.</div>
            <button onClick={draw} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-500 px-6 py-3 text-base font-semibold text-white shadow hover:bg-red-600">
              <Sparkles size={18} /> Bunot!
            </button>
            <div className="mt-2 text-[11px] text-[var(--text-muted)]">You can draw only once. You won&rsquo;t get yourself.</div>
          </>
        )}
        {rolling && <Loader2 size={16} className="mx-auto mt-2 animate-spin text-[var(--text-muted)]" />}
        {error && <div className="mt-3 text-xs text-[var(--status-critical)]">{error}</div>}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <NameList title={`Nabunot na (${v.drawnNames.length})`} names={v.drawnNames} tone="done" />
        <NameList title={`Hindi pa nabubunot (${waiting.length})`} names={waiting} tone="wait" />
      </div>
    </div>
  );
}

function NameList({ title, names, tone }: { title: string; names: string[]; tone: "done" | "wait" }) {
  return (
    <div className="rounded-xl border border-[var(--border-hairline)] p-3">
      <div className="mb-2 text-xs font-semibold text-[var(--text-secondary)]">{title}</div>
      {!names.length ? (
        <div className="text-xs text-[var(--text-muted)]">—</div>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {names.map((n) => (
            <span key={n} className={`rounded-full px-2 py-0.5 text-[11px] ${tone === "done" ? "bg-[var(--status-good)]/15 text-[var(--status-good)]" : "bg-[var(--gridline)]/40 text-[var(--text-secondary)]"}`}>
              {giftName(n)}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
