"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, Images } from "lucide-react";
import { useHris } from "@/lib/store";
import { listBoothPhotos, photoboothLayout } from "@/lib/photobooth";

// A highlighted banner on the Bulletin Board for the Photobooth (companies
// with a photobooth layout): the layout, how many photos were shared in the
// last 2 days, and a link to take one.
export function PhotoboothBanner() {
  const { isRealAccount } = useHris();
  const layout = photoboothLayout();
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (!layout || !isRealAccount) return;
    let live = true;
    listBoothPhotos().then(
      (l) => live && setCount(l.length),
      () => live && setCount(null),
    );
    return () => {
      live = false;
    };
  }, [layout, isRealAccount]);
  if (!layout) return null;

  return (
    <div className="relative mb-4 overflow-hidden rounded-2xl border-2 border-amber-400/70 bg-gradient-to-r from-emerald-700/30 via-emerald-500/10 to-amber-400/25 p-4 shadow-lg sm:p-5">
      <div aria-hidden className="pointer-events-none absolute -top-2 right-4 hidden text-6xl opacity-20 select-none sm:block">
        📸
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element -- the photobooth layout, a static file */}
        <img src={layout.src} alt="Shantahl photobooth layout" className="w-full rounded-xl border border-white/30 shadow sm:w-44" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-bold tracking-wider text-black uppercase">New</span>
            <span className="text-base font-bold text-[var(--text-primary)] sm:text-lg">Shantahl Photobooth</span>
          </div>
          <div className="mt-0.5 text-sm font-medium text-[var(--text-primary)]">Strike a pose! Take 4 photos and get them in the Shantahl layout — download, share, or post them for everyone to see.</div>
          <div className="mt-1 flex items-center gap-1 text-xs text-[var(--text-secondary)]">
            <Images size={13} />
            {count === null ? "Photos are shared for 2 days." : count === 0 ? "No photos yet — be the first!" : `${count} photo${count === 1 ? "" : "s"} shared in the last 2 days.`}
          </div>
        </div>
        <Link href="/photobooth" className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-black shadow hover:bg-amber-300 sm:w-auto">
          <Camera size={16} /> Open Photobooth
        </Link>
      </div>
    </div>
  );
}
