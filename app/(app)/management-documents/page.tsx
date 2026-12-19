"use client";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, Download, FileSignature, Loader2, Pencil, Printer, Send, Signature, Undo2 } from "lucide-react";
import { useHris } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Modal } from "@/components/Modal";
import { MySignature } from "@/components/leave/LeaveApplication";
import { WageIncreaseDocument } from "@/components/management-documents/WageIncreaseDocument";
import { EditWageIncrease } from "@/components/management-documents/EditWageIncrease";
import { wageIncreaseXlsx } from "@/lib/wage-increase-export";
import { WageIncreasePrint } from "@/components/management-documents/WageIncreasePrint";
import { PrintStack } from "@/components/vouchers/PrintStack";
import {
  STEP_LABEL,
  fetchManagementDocuments,
  managementDocumentsOn,
  mdMyStep,
  mdSignatureUrls,
  recallManagementDocument,
  returnManagementDocument,
  sendManagementDocument,
  signManagementDocument,
  type ManagementDocument,
  type MdStep,
} from "@/lib/management-documents";

const primary = "flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-2 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40";
const secondary = "flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40 disabled:opacity-40";
const peso = (n: number) => `₱${(Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const STATUS: Record<ManagementDocument["status"], { label: string; tone: string }> = {
  hr: { label: "With HR", tone: "bg-[var(--gridline)]/60 text-[var(--text-secondary)]" },
  check: { label: "For checking", tone: "bg-[var(--series-2,#2b6cb0)]/15 text-[var(--text-primary)]" },
  approve: { label: "For approval", tone: "bg-[var(--series-1)]/15 text-[var(--text-primary)]" },
  done: { label: "Approved", tone: "bg-[var(--status-good,#2f855a)]/15 text-[var(--status-good,#2f855a)]" },
};

function waitingOn(d: ManagementDocument): string {
  if (d.status === "hr") return "HR to sign and send";
  if (d.status === "check") return `${d.checkName ?? "Checker"} to check`;
  if (d.status === "approve") return `${d.approveName ?? "Approver"} to approve`;
  return "Fully signed";
}

// Computations HR prepares for upper management to review and sign
// (supabase/migrate_phase115_management_documents.sql).
export default function ManagementDocumentsPage() {
  const { currentUser, currentEmployee, isRealAccount } = useHris();
  const isHr = !!currentUser?.roles.includes("hr_admin");
  const me = currentEmployee?.id;
  const [items, setItems] = useState<ManagementDocument[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);
  const [signing, setSigning] = useState<{ doc: ManagementDocument; step: MdStep } | null>(null);
  const [signatures, setSignatures] = useState<Partial<Record<MdStep, string>>>({});
  const [editing, setEditing] = useState(false);
  const [recalling, setRecalling] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [printing, setPrinting] = useState(false);
  const stopPrinting = useCallback(() => setPrinting(false), []);

  const reload = useCallback(() => {
    if (!isRealAccount) return;
    fetchManagementDocuments().then(
      (list) => (setItems(list), setError(null)),
      (err: unknown) => (setItems([]), setError(err instanceof Error ? err.message : "Couldn't load the documents.")),
    );
  }, [isRealAccount]);
  useEffect(() => reload(), [reload]);

  const open = items?.find((d) => d.id === openId) ?? null;
  useEffect(() => {
    if (!open) return;
    let live = true;
    mdSignatureUrls(open).then((u) => live && setSignatures(u), () => live && setSignatures({}));
    return () => {
      live = false;
    };
  }, [open]);

  if (!isRealAccount || !managementDocumentsOn()) {
    return (
      <div>
        <PageHeader title="Management Documents" subtitle="Computations for upper management to review and sign." />
        <EmptyState icon={FileSignature} title="Not available here" description="Sign in with your employee account." />
      </div>
    );
  }

  const list = items ?? [];
  const mine = list.filter((d) => mdMyStep(d, me, isHr));

  async function recall(d: ManagementDocument) {
    if (!confirm("Take this document back to edit it? The signatures on it are cleared, and it has to be signed again.")) return;
    setRecalling(true);
    setActionError(null);
    try {
      await recallManagementDocument(d.id);
      reload();
      setEditing(true);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Couldn't take it back.");
    } finally {
      setRecalling(false);
    }
  }

  async function exportXlsx(d: ManagementDocument) {
    setExporting(true);
    setActionError(null);
    try {
      const blob = await wageIncreaseXlsx(d, signatures);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${d.title.replace(/[\\/:*?"<>|]/g, "-")}.xlsx`;
      a.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Couldn't export.");
    } finally {
      setExporting(false);
    }
  }

  if (open && editing && isHr && open.status === "hr") {
    return <EditWageIncrease key={open.id} doc={open} onClose={() => setEditing(false)} onSaved={reload} />;
  }

  if (open) {
    const step = mdMyStep(open, me, isHr);
    return (
      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <button onClick={() => (setOpenId(null), setActionError(null))} className={secondary}>
            <ArrowLeft size={15} /> All documents
          </button>
          <div className="flex items-center gap-2">
            <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[open.status].tone}`}>{STATUS[open.status].label}</span>
            <button onClick={() => setPrinting(true)} disabled={printing} className={secondary}>
              <Printer size={15} /> Print
            </button>
            <button onClick={() => exportXlsx(open)} disabled={exporting} className={secondary}>
              {exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />} Export Excel
            </button>
            {isHr && open.status === "hr" && (
              <button onClick={() => (setActionError(null), setEditing(true))} className={secondary}>
                <Pencil size={15} /> Edit
              </button>
            )}
            {isHr && (open.status === "check" || open.status === "approve") && (
              <button onClick={() => recall(open)} disabled={recalling} className={secondary}>
                {recalling ? <Loader2 size={15} className="animate-spin" /> : <Pencil size={15} />} Take back to edit
              </button>
            )}
            {step && (
              <button onClick={() => setSigning({ doc: open, step })} className={primary}>
                {step === "prepare" ? <Send size={15} /> : <Signature size={15} />} {step === "prepare" ? "Sign & send" : `Sign as ${STEP_LABEL[step]}`}
              </button>
            )}
          </div>
        </div>
        {actionError && <div className="mb-4 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{actionError}</div>}
        {open.returnedNote && open.status === "hr" && (
          <div className="mb-4 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">
            Returned by {open.returnedBy}: {open.returnedNote}
          </div>
        )}
        <WageIncreaseDocument doc={open} signatures={signatures} />
        {printing && (
          <PrintStack onDone={stopPrinting}>
            <WageIncreasePrint doc={open} signatures={signatures} />
          </PrintStack>
        )}
        {signing && <SignModal doc={signing.doc} step={signing.step} onClose={() => setSigning(null)} onChanged={reload} />}
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Management Documents" subtitle="Computations HR prepares for upper management: prepared by HR, checked, then approved. Confidential." />
      {error && <div className="mb-4 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}

      {mine.length > 0 && (
        <div className="mb-4 rounded-xl border-2 border-[var(--series-1)]/40 bg-[var(--surface-1)] p-4">
          <div className="mb-3 text-sm font-semibold text-[var(--text-primary)]">Waiting for your signature ({mine.length})</div>
          <div className="space-y-2">
            {mine.map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[var(--gridline)]/20 px-3 py-2 text-sm">
                <span className="font-medium text-[var(--text-primary)]">{d.title}</span>
                <button onClick={() => setOpenId(d.id)} className={primary}>
                  Review & sign
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {items === null && !error && (
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 size={15} className="animate-spin" /> Loading…
        </div>
      )}
      {items && !list.length && !error && <EmptyState icon={FileSignature} title="No documents yet" description="Documents HR sends to upper management show here." />}
      {list.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)]">
          <table className="w-full min-w-[680px] text-sm">
            <thead>
              <tr className="border-b border-[var(--border-hairline)] text-left text-xs text-[var(--text-muted)]">
                <th className="px-3 py-2 font-medium">Document</th>
                <th className="px-3 py-2 text-right font-medium">Overall increase a month</th>
                <th className="px-3 py-2 font-medium">Status</th>
                <th className="px-3 py-2" />
              </tr>
            </thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.id} className="border-b border-[var(--gridline)] last:border-0">
                  <td className="px-3 py-2">
                    <div className="font-medium text-[var(--text-primary)]">{d.title}</div>
                    <div className="text-xs text-[var(--text-muted)]">{waitingOn(d)}</div>
                  </td>
                  <td className="px-3 py-2 text-right text-[var(--text-primary)] tabular-nums">{peso(d.data.summary.overallIncrease)}</td>
                  <td className="px-3 py-2">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS[d.status].tone}`}>{STATUS[d.status].label}</span>
                  </td>
                  <td className="px-3 py-2 text-right">
                    <button onClick={() => setOpenId(d.id)} className={`${secondary} ml-auto px-2 py-1 text-xs`}>
                      Open
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SignModal({ doc, step, onClose, onChanged }: { doc: ManagementDocument; step: MdStep; onClose: () => void; onChanged: () => void }) {
  const { currentEmployee } = useHris();
  const me = currentEmployee?.id ?? "";
  const [hasSignature, setHasSignature] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);
  const [note, setNote] = useState("");

  async function run(kind: string, fn: () => Promise<void>) {
    setBusy(kind);
    setError(null);
    try {
      await fn();
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't submit.");
    } finally {
      setBusy(null);
    }
  }

  const sign = () => (step === "prepare" ? sendManagementDocument(doc.id, me) : signManagementDocument(doc.id, me, step));

  return (
    <Modal open onClose={() => !busy && onClose()} title={`${STEP_LABEL[step]} — ${doc.title}`}>
      <div className="space-y-4 text-sm">
        <p className="text-[var(--text-secondary)]">
          {step === "prepare"
            ? `Your signature goes on the Prepared by line, and the document goes to ${doc.checkName ?? "the checker"} to check, then ${doc.approveName ?? "the approver"} to approve. Upper management can see it once it's sent.`
            : `Review the computation, then sign as ${STEP_LABEL[step]}, or return it to HR with what needs changing.`}
        </p>
        <MySignature onChange={setHasSignature} />
        {error && <div className="text-xs text-[var(--status-critical)]">{error}</div>}
        {returning ? (
          <div className="space-y-2">
            <label className="block text-xs font-medium text-[var(--text-secondary)]">What needs changing?</label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={1000}
              className="w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm text-[var(--text-primary)]"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setReturning(false)} disabled={!!busy} className={secondary}>
                Back
              </button>
              <button onClick={() => run("return", () => returnManagementDocument(doc.id, note))} disabled={!!busy || !note.trim()} className={primary}>
                {busy === "return" ? <Loader2 size={15} className="animate-spin" /> : <Undo2 size={15} />} Return to HR
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            {step !== "prepare" && (
              <button onClick={() => setReturning(true)} disabled={!!busy} className={secondary}>
                <Undo2 size={15} /> Return to HR
              </button>
            )}
            <button onClick={() => run("sign", sign)} disabled={!!busy || !hasSignature || !me} className={primary}>
              {busy === "sign" ? <Loader2 size={15} className="animate-spin" /> : <Signature size={15} />} {step === "prepare" ? "Sign & send" : `Sign as ${STEP_LABEL[step]}`}
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}
