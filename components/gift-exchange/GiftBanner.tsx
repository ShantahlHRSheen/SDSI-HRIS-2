"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CheckCircle2, Gift, Sparkles } from "lucide-react";
import { fetchMyGiftExchanges, type GiftView } from "@/lib/gift-exchange";
import { giftName } from "./GiftDraw";

// A highlighted banner on the Bulletin Board for each exchange gift draw the
// signed-in employee is in (phase 105): their status and a link to draw.
export function GiftBanner() {
  const [list, setList] = useState<GiftView[] | null>(null);
  useEffect(() => {
    let live = true;
    fetchMyGiftExchanges().then((x) => live && setList(x));
    return () => {
      live = false;
    };
  }, []);
  if (!list?.length) return null;
  return (
    <div className="mb-4 space-y-3">
      {list.map((g) => {
        const pct = g.total ? Math.round((g.drawnNames.length / g.total) * 100) : 0;
        return (
          <div key={g.id} className="relative overflow-hidden rounded-2xl border-2 border-red-500/60 bg-gradient-to-r from-red-600/25 via-red-500/10 to-emerald-600/25 p-4 shadow-lg sm:p-5">
            <div aria-hidden className="pointer-events-none absolute -top-3 right-4 text-6xl opacity-20 select-none">
              🎄
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-full bg-red-500 text-white shadow sm:flex">
                <Gift size={24} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold tracking-wider text-white uppercase">Bunutan</span>
                  <span className="text-base font-bold text-[var(--text-primary)] sm:text-lg">{g.title}</span>
                </div>
                {g.note && <div className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">{g.note}</div>}
                <div className="mt-1 text-xs text-[var(--text-secondary)]">
                  {g.drawn ? (
                    <span className="inline-flex items-center gap-1 text-[var(--status-good)]">
                      <CheckCircle2 size={13} /> You&rsquo;ve drawn your nabunot, {giftName(g.me).split(" ")[0]} — keep it a secret!
                    </span>
                  ) : (
                    <>Hi {giftName(g.me).split(" ")[0]}! You haven&rsquo;t drawn yet. </>
                  )}{" "}
                  {g.drawnNames.length} of {g.total} drawn so far.
                </div>
                <div className="mt-2 h-1.5 w-full max-w-sm overflow-hidden rounded-full bg-[var(--gridline)]/50">
                  <div className="h-full rounded-full bg-red-500" style={{ width: `${pct}%` }} />
                </div>
              </div>
              <Link href="/exchange-gift" className={`inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl sm:w-auto px-5 py-2.5 text-sm font-semibold shadow ${g.drawn ? "border border-[var(--border-hairline)] bg-[var(--surface-1)] text-[var(--text-primary)]" : "bg-red-500 text-white hover:bg-red-600"}`}>
                <Sparkles size={16} /> {g.drawn ? "See my nabunot" : "Bunot na!"}
              </Link>
            </div>
          </div>
        );
      })}
    </div>
  );
}
