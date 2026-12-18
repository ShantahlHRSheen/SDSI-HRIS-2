"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { Gift, Loader2 } from "lucide-react";
import { chooseCompany, currentCompanyId, isCompanyId, isCompanyReady } from "@/lib/companies";
import { GiftDraw } from "@/components/gift-exchange/GiftDraw";
import { drawGiftByToken, fetchGiftByToken, type GiftView } from "@/lib/gift-exchange";

// The exchange gift draw for someone outside the HRIS (phase 105): their
// private link, no sign-in. Shows only their own giftee.
function BunutanPage() {
  const params = useParams<{ token: string }>();
  const co = useSearchParams().get("co");
  const token = decodeURIComponent(String(params.token ?? ""));
  const [state, setState] = useState<{ loading: boolean; view: GiftView | null; error: string | null }>({ loading: true, view: null, error: null });

  useEffect(() => {
    if (co && isCompanyId(co) && isCompanyReady(co) && co !== currentCompanyId()) {
      chooseCompany(co);
      window.location.reload();
      return;
    }
    fetchGiftByToken(token).then(
      (view) => setState({ loading: false, view, error: null }),
      () => setState({ loading: false, view: null, error: "Couldn't open the bunutan right now. Please try again later." }),
    );
  }, [co, token]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--surface-0,var(--surface-1))] p-4">
      <div className="w-full max-w-lg">
        {state.loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--text-muted)]">
            <Loader2 size={16} className="animate-spin" /> Opening…
          </div>
        ) : state.error ? (
          <div className="py-6 text-center text-sm text-[var(--status-critical)]">{state.error}</div>
        ) : !state.view ? (
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-6 text-center">
            <Gift size={40} className="text-[var(--text-muted)]" />
            <div className="text-lg font-semibold text-[var(--text-primary)]">This bunutan link isn&rsquo;t valid</div>
            <p className="text-sm text-[var(--text-secondary)]">It may have been deleted. Please ask HR for your link.</p>
          </div>
        ) : (
          <GiftDraw view={state.view} onDraw={() => drawGiftByToken(token)} />
        )}
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <BunutanPage />
    </Suspense>
  );
}
