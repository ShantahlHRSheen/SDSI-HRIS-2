"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import { BadgeCheck, Clock, Loader2, ShieldX } from "lucide-react";
import { chooseCompany, COMPANIES, currentCompanyId, isCompanyId, isCompanyReady } from "@/lib/companies";
import { verifyCertificate, type CertificateCheck } from "@/lib/award-certificate-set";
import { properName } from "@/lib/proper-name";

// Public verification of an award certificate's QR code (phase 103): no
// sign-in. Shows only what the certificate itself says, and whether it's
// genuine and fully signed.

const date = (x: string | null) => (x ? new Date(x).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "Asia/Manila" }) : "");

function VerifyPage() {
  const params = useParams<{ set: string; n: string }>();
  const search = useSearchParams();
  const co = search.get("co");
  const [state, setState] = useState<{ loading: boolean; check: CertificateCheck | null; error: string | null }>({ loading: true, check: null, error: null });

  useEffect(() => {
    // The certificate's company database.
    if (co && isCompanyId(co) && isCompanyReady(co) && co !== currentCompanyId()) {
      chooseCompany(co);
      window.location.reload();
      return;
    }
    const n = Number(params.n);
    const ok = !!params.set && Number.isInteger(n) && n >= 1;
    (ok ? verifyCertificate(decodeURIComponent(params.set), n) : Promise.resolve(null)).then(
      (check) => setState({ loading: false, check, error: null }),
      () => setState({ loading: false, check: null, error: "Couldn't check the certificate right now. Please try again later." }),
    );
  }, [co, params.set, params.n]);

  const company = COMPANIES[co && isCompanyId(co) ? co : currentCompanyId()];
  const c = state.check;
  const code = `${String(params.set ?? "").slice(0, 8).toUpperCase()}-${params.n}`;

  return (
    <main className="flex min-h-screen items-center justify-center bg-[var(--surface-0,var(--surface-1))] p-4">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-6 shadow-xl">
        <div className="mb-4 text-center">
          <div className="text-xs font-semibold tracking-[0.2em] text-[var(--text-muted)] uppercase">Certificate verification</div>
          <div className="mt-1 text-sm text-[var(--text-secondary)]">{company.name}</div>
        </div>
        {state.loading ? (
          <div className="flex items-center justify-center gap-2 py-8 text-sm text-[var(--text-muted)]">
            <Loader2 size={16} className="animate-spin" /> Checking…
          </div>
        ) : state.error ? (
          <div className="py-6 text-center text-sm text-[var(--status-critical)]">{state.error}</div>
        ) : !c ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <ShieldX size={44} className="text-[var(--status-critical)]" />
            <div className="text-lg font-semibold text-[var(--text-primary)]">Not a valid certificate</div>
            <p className="text-sm text-[var(--text-secondary)]">No certificate No. {code} was issued by {company.name}, or it has been withdrawn.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-2 text-center">
              {c.valid ? <BadgeCheck size={48} className="text-[var(--status-good)]" /> : <Clock size={44} className="text-amber-500" />}
              <div className={`text-lg font-semibold ${c.valid ? "text-[var(--status-good)]" : "text-amber-500"}`}>{c.valid ? "Genuine certificate" : "Not yet fully signed"}</div>
              {!c.valid && <p className="text-xs text-[var(--text-secondary)]">This certificate exists but hasn&rsquo;t been signed by all its signatories yet, so it isn&rsquo;t valid yet.</p>}
            </div>
            <div className="rounded-xl border border-[var(--border-hairline)] p-4 text-center">
              <div className="text-xs text-[var(--text-muted)]">Awarded to</div>
              <div className="text-xl font-bold text-[var(--text-primary)]">{properName(c.name)}</div>
              <div className="mt-2 text-xs text-[var(--text-muted)]">Award</div>
              <div className="font-semibold text-[var(--text-primary)]">{/^Top [123]$/.test(c.award) ? `${c.award} Performer` : c.award}</div>
              <div className="mt-2 text-xs text-[var(--text-muted)]">For</div>
              <div className="font-medium text-[var(--text-primary)]">{c.period}</div>
            </div>
            <div className="space-y-1 text-xs text-[var(--text-secondary)]">
              <div>
                Signed by <b className="text-[var(--text-primary)]">{c.hrName ?? "HR Manager"}</b>, HR Manager{c.hrSignedAt ? ` — ${date(c.hrSignedAt)}` : " — not yet signed"}
              </div>
              {!c.solo && (
                <div>
                  Signed by <b className="text-[var(--text-primary)]">{c.vcName ?? c.vcTitle ?? "Vice Chairperson"}</b>, {c.vcTitle ?? "Vice Chairperson"}
                  {c.vcSignedAt ? ` — ${date(c.vcSignedAt)}` : " — not yet signed"}
                </div>
              )}
              <div className="pt-1 text-[var(--text-muted)]">Certificate No. {code}</div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

export default function Page() {
  return (
    <Suspense>
      <VerifyPage />
    </Suspense>
  );
}
