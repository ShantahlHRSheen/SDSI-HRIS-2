"use client";

import { useCallback, useEffect, useState } from "react";
import { Gift, Loader2 } from "lucide-react";
import { useHris } from "@/lib/store";
import { GiftDraw } from "@/components/gift-exchange/GiftDraw";
import { drawGift, fetchGiftAdmin, fetchMyGiftExchanges, type GiftAdmin, type GiftView } from "@/lib/gift-exchange";
import { GiftAdminPanel } from "@/components/gift-exchange/GiftAdmin";

// Exchange gift draw ("bunutan", phase 105). Participants draw once and see
// only their own giftee; HR opens a bunutan and sees who hasn't drawn yet —
// never the pairs.
export default function ExchangeGiftPage() {
  const { currentUser } = useHris();
  const isHr = !!currentUser?.roles.includes("hr_admin");
  const [mine, setMine] = useState<GiftView[] | null | undefined>(undefined);
  const [admin, setAdmin] = useState<GiftAdmin[] | null>(null);
  const reload = useCallback(() => {
    fetchMyGiftExchanges().then(setMine);
    if (isHr) fetchGiftAdmin().then(setAdmin);
  }, [isHr]);
  useEffect(() => {
    reload();
  }, [reload]);

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 sm:p-6">
      <div className="flex items-center gap-2">
        <Gift size={22} className="text-red-500" />
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">Exchange Gift</h1>
      </div>
      {mine === undefined ? (
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 size={15} className="animate-spin" /> Loading…
        </div>
      ) : mine === null ? (
        <div className="text-sm text-[var(--text-muted)]">The exchange gift draw isn&rsquo;t set up yet — ask HR to run the latest database update.</div>
      ) : !mine.length ? (
        !isHr && <div className="rounded-xl border border-[var(--border-hairline)] p-6 text-center text-sm text-[var(--text-muted)]">You&rsquo;re not in an exchange gift draw right now.</div>
      ) : (
        mine.map((v) => <GiftDraw key={v.id} view={v} onDraw={() => drawGift(v.id)} />)
      )}
      {isHr && admin && <GiftAdminPanel list={admin} onChanged={reload} />}
    </div>
  );
}
