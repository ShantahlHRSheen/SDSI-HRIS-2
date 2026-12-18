"use client";

import { useCallback, useEffect, useState } from "react";
import { Gift, Printer } from "lucide-react";
import { useHris } from "@/lib/store";
import { currentCompany } from "@/lib/companies";
import { Modal } from "@/components/Modal";
import { formatDate } from "@/lib/helpers";
import { ThirteenthMonthSlip, ThirteenthMonthVlPage } from "@/components/thirteenth-month/ThirteenthMonthSlip";
import { PrintPage, PrintStack } from "@/components/vouchers/PrintStack";
import { DownloadPdfButton, PdfPage } from "@/components/pdf/DownloadPdfButton";
import { useVoucherSignatures, validSignoff } from "@/components/vouchers/VoucherSignatures";
import { fetchReleasedThirteenthMonthSlips, fetchThirteenthMonthSignoffs, type ReleasedThirteenthMonthSlip } from "@/lib/supabase/thirteenth-month";
import type { VoucherSignoff } from "@/lib/supabase/voucher-signoffs";
import type { VoucherSignatureSet } from "@/components/vouchers/VoucherSheet";

const peso = (n: number) => n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// The employee's own 13th month pay slips, once HR has released them (shown
// on My Payslips) — or HR's initial computation, shown before the release and
// marked as not yet released. Real accounts only. `onLoaded` gets the years shown.
export function MyThirteenthMonthSlips({ onLoaded }: { onLoaded?: (years: number[]) => void } = {}) {
  const { isRealAccount, currentEmployee } = useHris();
  const employeeId = currentEmployee?.id;
  const [slips, setSlips] = useState<ReleasedThirteenthMonthSlip[]>([]);
  const [signoffs, setSignoffs] = useState<VoucherSignoff[]>([]);
  const signatures = useVoucherSignatures();

  useEffect(() => {
    if (!isRealAccount || !employeeId) return;
    let live = true;
    (async () => {
      const mine = (await fetchReleasedThirteenthMonthSlips({ employeeId })).sort((a, b) => b.year - a.year);
      const signed = (await Promise.all(mine.map((s) => fetchThirteenthMonthSignoffs(s.year)))).flat().filter((x) => x.voucherKey === employeeId);
      if (!live) return;
      setSlips(mine);
      setSignoffs(signed);
      onLoaded?.(mine.map((s) => s.year));
    })();
    return () => {
      live = false;
    };
  }, [isRealAccount, employeeId, onLoaded]);

  const [viewing, setViewing] = useState<number | null>(null);
  const [printing, setPrinting] = useState(false);
  const stopPrinting = useCallback(() => setPrinting(false), []);
  const open = slips.find((s) => s.year === viewing) ?? null;

  if (!slips.length) return null;

  const signaturesFor = (s: ReleasedThirteenthMonthSlip): VoucherSignatureSet => {
    // The initial computation carries no signatures.
    if (s.slip.initial) return {};
    const mine = signoffs.filter((x) => x.periodId === String(s.year));
    const checked = validSignoff(mine, s.employeeId, "checked", s.total);
    const checked2 = currentCompany().thirteenthMonthSecondCheckerRole ? validSignoff(mine, s.employeeId, "checked2", s.total) : null;
    const released = validSignoff(mine, s.employeeId, "released", s.total);
    return {
      prepared: signatures.urls["prepared-by"],
      checked: checked ? { url: signatures.urls[currentCompany().thirteenthMonthCheckedSignature ?? "thirteenth-checked-by"], at: checked.signedAt } : undefined,
      checked2: checked2 ? { url: signatures.urls[currentCompany().thirteenthMonthSecondCheckedSignature ?? "thirteenth-checked-by"], at: checked2.signedAt } : undefined,
      released: released ? { url: signatures.urls["released-by"], at: released.signedAt } : undefined,
    };
  };

  return (
    <div className="mt-6">
      <h2 className="mb-2 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
        <Gift size={16} className="text-[var(--series-1)]" /> 13th Month Pay
      </h2>
      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[var(--text-muted)]">
                <th className="px-3 py-2 font-medium">Year</th>
                <th className="px-3 py-2 font-medium">13th month</th>
                <th className="px-3 py-2 font-medium">Total (with VL credits)</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2 font-medium">Action</th>
              </tr>
            </thead>
            <tbody>
              {slips.map((s) => (
                <tr key={s.year} className="border-b border-[var(--gridline)] last:border-0">
                  <td className="px-3 py-2 text-[var(--text-primary)]">{s.year}</td>
                  <td className="tabular px-3 py-2 text-[var(--text-secondary)]">₱{peso(s.slip.thirteenthMonth)}</td>
                  <td className="tabular px-3 py-2 font-medium text-[var(--text-primary)]">₱{peso(s.total)}</td>
                  <td className="px-3 py-2 text-xs">
                    {s.slip.initial ? (
                      <span className="rounded-full bg-[var(--status-warning)]/15 px-2 py-0.5 font-medium text-[var(--status-warning)]">Initial computation · not yet released</span>
                    ) : (
                      <span className="tabular text-[var(--text-secondary)]">Released {formatDate(s.releasedAt.slice(0, 10))}</span>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <button onClick={() => setViewing(s.year)} className="rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
                      Preview / Download
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={!!open} onClose={() => setViewing(null)} title={open ? `13th month pay — ${open.year}` : ""} wide>
        {open && (
          <div>
            {open.slip.initial && (
              <div className="mb-3 rounded-lg border border-[var(--status-warning)]/40 bg-[var(--status-warning)]/10 px-3 py-2 text-sm text-[var(--text-primary)]">
                <b>Initial computation — not yet released.</b> This is HR&rsquo;s initial computation of your {open.year} 13th month pay, shared for your information. It may still
                change; HR will release the official slip.
              </div>
            )}
            <div className="mb-3 flex items-start justify-end gap-2">
              <button onClick={() => setPrinting(true)} className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
                <Printer size={14} /> Print
              </button>
              <DownloadPdfButton filename={`13th-Month-Pay-${open.year}${open.slip.initial ? "-initial" : ""}.pdf`}>
                <PdfPage>
                  <ThirteenthMonthSlip row={open.slip} signatures={signaturesFor(open)} />
                </PdfPage>
                {open.slip.vlRecord && (
                  <PdfPage>
                    <ThirteenthMonthVlPage row={open.slip} />
                  </PdfPage>
                )}
              </DownloadPdfButton>
            </div>
            <div className="overflow-x-auto rounded-lg bg-white p-3">
              <div className="min-w-[560px]">
                <ThirteenthMonthSlip row={open.slip} signatures={signaturesFor(open)} />
                {open.slip.vlRecord && (
                  <div className="mt-4">
                    <ThirteenthMonthVlPage row={open.slip} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>
      {printing && open && (
        <PrintStack onDone={stopPrinting}>
          <PrintPage>
            <ThirteenthMonthSlip row={open.slip} signatures={signaturesFor(open)} />
          </PrintPage>
          {open.slip.vlRecord && (
            <PrintPage>
              <ThirteenthMonthVlPage row={open.slip} />
            </PrintPage>
          )}
        </PrintStack>
      )}
    </div>
  );
}
