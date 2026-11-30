"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, Pencil, Plus, Sparkles, Trash2 } from "lucide-react";
import { useHris } from "@/lib/store";
import { Modal } from "@/components/Modal";
import { fullName } from "@/lib/helpers";
import { certificateReason } from "@/lib/award-certificate";
import { deleteSpecialAward, fetchSpecialAwards, saveSpecialAward, type SpecialAward } from "@/lib/special-awards";
import type { AwardEntry } from "@/lib/award-certificate-set";
import type { Employee } from "@/lib/types";
import { CertButton } from "./TopPerformers";

// Special awards (phase 102): any award HR gives by hand — the employee, the
// award, a short description and the certificate's wording. HR adds, edits
// and deletes; Upper Management sees them. They print like the other award
// certificates and go into the list signed once.

const certName = (e: Employee) => `${e.firstName}${e.middleName?.trim() ? ` ${e.middleName.trim().charAt(0).toUpperCase()}.` : ""} ${e.lastName}`;

// A suggested special award from an evaluation (HR's or a head's).
export interface AwardSuggestion {
  employeeId: string;
  name: string;
  award: string;
  justification: string;
  by: string;
}

export function useSpecialAwards() {
  const [list, setList] = useState<SpecialAward[] | null>(null);
  const reload = useCallback(() => fetchSpecialAwards().then(setList), []);
  useEffect(() => {
    reload();
  }, [reload]);
  return { list, reload };
}

export const specialAwardEntries = (list: SpecialAward[]): AwardEntry[] =>
  list.map((a) => ({ key: `special-${a.id}`, award: a.award, winners: [{ employeeId: a.employeeId, name: a.employeeName, description: a.description, wording: a.wording }] }));

export function SpecialAwards({ list, period, suggestions, onChanged, onCertificate }: { list: SpecialAward[] | null; period: string; suggestions: AwardSuggestion[]; onChanged: () => void; onCertificate: (entry: AwardEntry) => void }) {
  const { currentUser } = useHris();
  const isHr = !!currentUser?.roles.includes("hr_admin");
  const [editing, setEditing] = useState<Partial<SpecialAward> | null>(null);
  const [deleting, setDeleting] = useState<SpecialAward | null>(null);
  if (list === null) return null; // not allowed, or the update isn't run yet
  const shown = list.filter((a) => a.period === period);

  return (
    <div className="mb-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--gridline)]/10 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
        <Sparkles size={16} className="text-amber-400" /> Special awards {period}
        <span className="text-xs font-normal text-[var(--text-muted)]">— given by HR, with their own wording</span>
        {isHr && (
          <button onClick={() => setEditing({ period })} className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)]">
            <Plus size={13} /> Add special award
          </button>
        )}
      </div>
      {!shown.length && <div className="text-xs text-[var(--text-muted)]">{isHr ? `None for ${period} yet. Add one — any award for any employee, with the wording for the certificate.` : "None yet."}</div>}
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((a) => (
          <div key={a.id} className="rounded-xl border border-amber-400/40 bg-amber-400/5 p-3">
            <div className="flex items-start gap-2">
              <Sparkles size={16} className="mt-0.5 shrink-0 text-amber-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)]">{a.award}</div>
                {a.description && <div className="text-[11px] text-[var(--text-muted)]">{a.description}</div>}
              </div>
              <CertButton onClick={() => onCertificate(specialAwardEntries([a])[0])} />
            </div>
            <div className="mt-2 flex items-end justify-between gap-2">
              <div className="truncate font-medium text-[var(--text-primary)]">{a.employeeName}</div>
              {isHr && (
                <div className="flex shrink-0 gap-1">
                  <button onClick={() => setEditing(a)} className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--series-1)]" aria-label="Edit">
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => setDeleting(a)} className="rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-critical)]" aria-label="Delete">
                    <Trash2 size={13} />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      {editing && <SpecialAwardModal initial={editing} suggestions={suggestions} onClose={() => setEditing(null)} onSaved={onChanged} />}
      {deleting && (
        <Modal open onClose={() => setDeleting(null)} title="Delete this special award?">
          <p className="mb-4 text-sm text-[var(--text-secondary)]">
            {deleting.award} — {deleting.employeeName}. Certificates already prepared for signing keep it.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleting(null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
              Cancel
            </button>
            <button onClick={() => deleteSpecialAward(deleting.id).then(onChanged).finally(() => setDeleting(null))} className="flex items-center gap-1.5 rounded-lg bg-[var(--status-critical)] px-3 py-1.5 text-sm font-medium text-white">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function SpecialAwardModal({ initial, suggestions, onClose, onSaved }: { initial: Partial<SpecialAward>; suggestions: AwardSuggestion[]; onClose: () => void; onSaved: () => void }) {
  const { employees, currentEmployee } = useHris();
  const active = employees.filter((e) => e.status === "active" || e.status === "on_leave").sort((a, b) => fullName(a).localeCompare(fullName(b)));
  const [employeeId, setEmployeeId] = useState(initial.employeeId ?? "");
  const [award, setAward] = useState(initial.award ?? "");
  const [description, setDescription] = useState(initial.description ?? "");
  const [wording, setWording] = useState(initial.wording ?? "");
  const [period, setPeriod] = useState(initial.period ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emp = active.find((e) => e.id === employeeId) ?? employees.find((e) => e.id === employeeId);

  function applySuggestion(i: number) {
    const s = suggestions[i];
    if (!s) return;
    setEmployeeId(s.employeeId);
    setAward(s.award);
    setDescription(`Suggested by ${s.by}`);
    setWording(s.justification);
  }

  async function save() {
    if (!emp) return;
    setBusy(true);
    setError(null);
    try {
      await saveSpecialAward({ id: initial.id, employeeId: emp.id, employeeName: initial.employeeId === emp.id && initial.employeeName ? initial.employeeName : certName(emp), award, description, wording, period }, currentEmployee?.id ?? null);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  const lbl = "mb-1 block text-xs font-medium text-[var(--text-secondary)]";
  const inp = "w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm";
  const preview = emp && award.trim() ? certificateReason({ name: certName(emp), award, period, wording }) : "";
  return (
    <Modal open wide onClose={() => !busy && onClose()} title={initial.id ? "Edit special award" : "Add special award"}>
      <div className="space-y-3 text-sm">
        {!initial.id && suggestions.length > 0 && (
          <div>
            <label className={lbl}>Start from an award suggested in an evaluation (optional)</label>
            <select defaultValue="" onChange={(e) => applySuggestion(Number(e.target.value))} className={inp}>
              <option value="" disabled>
                Choose a suggestion…
              </option>
              {suggestions.map((s, i) => (
                <option key={i} value={i}>
                  {s.award} — {s.name} (by {s.by})
                </option>
              ))}
            </select>
          </div>
        )}
        <div>
          <label className={lbl}>Employee</label>
          <select value={employeeId} onChange={(e) => setEmployeeId(e.target.value)} className={inp}>
            <option value="">Choose…</option>
            {active.map((e) => (
              <option key={e.id} value={e.id}>
                {fullName(e)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_140px]">
          <div>
            <label className={lbl}>Award (the title on the certificate)</label>
            <input value={award} onChange={(e) => setAward(e.target.value)} maxLength={120} placeholder="e.g. Customer Service Excellence Award" className={inp} />
          </div>
          <div>
            <label className={lbl}>For (period)</label>
            <input value={period} onChange={(e) => setPeriod(e.target.value)} maxLength={60} placeholder="e.g. 2026" className={inp} />
          </div>
        </div>
        <div>
          <label className={lbl}>Short description (shown in the HRIS; optional)</label>
          <input value={description} onChange={(e) => setDescription(e.target.value)} maxLength={300} placeholder="e.g. For handling the most customer concerns with zero complaints" className={inp} />
        </div>
        <div>
          <label className={lbl}>Wording on the certificate</label>
          <textarea
            value={wording}
            onChange={(e) => setWording(e.target.value)}
            rows={4}
            maxLength={1500}
            placeholder="e.g. Your exceptional care for our customers and your initiative in resolving every concern quickly have set an example for everyone."
            className={inp}
          />
          <p className="mt-1 text-[11px] text-[var(--text-muted)]">
            It goes after &ldquo;in recognition of your outstanding performance…&rdquo;, followed by &ldquo;This has earned you the distinction of <b>{award || "the award"}</b> for <b>{(period || "the period").toUpperCase()}</b>.&rdquo;
          </p>
        </div>
        {preview && (
          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--gridline)]/15 px-3 py-2 text-xs text-[var(--text-secondary)]">
            <b className="text-[var(--text-primary)]">On the certificate:</b> {preview} This has earned you the distinction of <b>{award}</b> for <b>{period.toUpperCase()}</b>.
          </div>
        )}
        {error && <div className="text-xs text-[var(--status-critical)]">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
            Cancel
          </button>
          <button onClick={save} disabled={busy || !emp || !award.trim() || !period.trim() || !wording.trim()} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />} Save
          </button>
        </div>
      </div>
    </Modal>
  );
}
