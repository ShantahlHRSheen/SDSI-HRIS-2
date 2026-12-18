"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Check, Copy, Eye, Gift, Loader2, Plus, Trash2, UserPlus, X } from "lucide-react";
import { useHris } from "@/lib/store";
import { Modal } from "@/components/Modal";
import { branchName } from "@/lib/helpers";
import { properName } from "@/lib/proper-name";
import { giftName } from "./GiftDraw";
import { createGiftExchange, deleteGiftExchange, giftLink, revealGiftExchange, type GiftAdmin } from "@/lib/gift-exchange";
import type { Employee } from "@/lib/types";

// HR's side of the exchange gift draw (phase 105): open a bunutan, see who
// hasn't drawn yet, copy the private links. The pairs stay secret until HR
// reveals them (phase 106) — then only HR sees who drew whom.
export function GiftAdminPanel({ list, onChanged }: { list: GiftAdmin[]; onChanged: () => void }) {
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<GiftAdmin | null>(null);
  const [revealing, setRevealing] = useState<GiftAdmin | null>(null);
  const [revealBusy, setRevealBusy] = useState(false);
  const [revealError, setRevealError] = useState<string | null>(null);
  async function reveal() {
    if (!revealing) return;
    setRevealBusy(true);
    setRevealError(null);
    try {
      await revealGiftExchange(revealing.id);
      setRevealing(null);
      onChanged();
    } catch (err) {
      setRevealError(err instanceof Error ? err.message : "Couldn't reveal.");
    } finally {
      setRevealBusy(false);
    }
  }
  const [copied, setCopied] = useState<string | null>(null);
  const copy = (token: string) => navigator.clipboard.writeText(giftLink(token)).then(() => (setCopied(token), setTimeout(() => setCopied(null), 1500)));
  return (
    <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--gridline)]/10 p-4">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="text-sm font-semibold text-[var(--text-primary)]">HR · Manage bunutan</div>
        <span className="text-xs text-[var(--text-muted)]">The pairs stay secret until you reveal them — then only HR sees them.</span>
        <button onClick={() => setCreating(true)} className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)]">
          <Plus size={13} /> Open a bunutan
        </button>
      </div>
      {!list.length && <div className="text-xs text-[var(--text-muted)]">None yet.</div>}
      <div className="space-y-3">
        {list.map((g) => {
          const notYet = g.participants.filter((p) => !p.drawn);
          const outside = g.participants.filter((p) => p.token);
          return (
            <div key={g.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-3 text-xs">
              <div className="flex items-start gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[var(--text-primary)]">{g.title}</div>
                  <div className="text-[var(--text-muted)]">
                    {g.participants.length} participants · {g.participants.length - notYet.length} have drawn
                  </div>
                </div>
                {!g.revealedAt && (
                  <button onClick={() => setRevealing(g)} className="ml-auto flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-1 text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
                    <Eye size={13} /> Reveal pairs
                  </button>
                )}
                <button onClick={() => setDeleting(g)} className={`${g.revealedAt ? "ml-auto " : ""}rounded p-1 text-[var(--text-muted)] hover:text-[var(--status-critical)]`} aria-label="Delete">
                  <Trash2 size={14} />
                </button>
              </div>
              {g.pairs && (
                <div className="mt-3 rounded-lg border border-[var(--border-hairline)] p-2">
                  <div className="mb-1.5 flex items-center gap-1.5 font-medium text-[var(--text-secondary)]">
                    <Eye size={13} /> Who drew whom — HR only{g.revealedAt ? ` · revealed ${new Date(g.revealedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" })}` : ""}
                  </div>
                  <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                    {g.pairs.map((x) => (
                      <div key={x.santa} className="flex items-center gap-1.5">
                        <span className="truncate text-[var(--text-primary)]">{giftName(x.santa)}</span>
                        <ArrowRight size={12} className="shrink-0 text-[var(--text-muted)]" />
                        <span className="truncate font-medium text-[var(--series-1)]">{x.giftee ? giftName(x.giftee) : "—"}</span>
                        {!x.drawn && <span className="shrink-0 rounded-full bg-amber-400/15 px-1.5 text-[10px] text-amber-600">not drawn</span>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {notYet.length > 0 && (
                <div className="mt-2">
                  <div className="mb-1 font-medium text-[var(--text-secondary)]">Haven&rsquo;t drawn yet ({notYet.length})</div>
                  <div className="flex flex-wrap gap-1">
                    {notYet.map((p) => (
                      <span key={p.name} className="rounded-full bg-amber-400/15 px-2 py-0.5 text-amber-600">
                        {giftName(p.name)}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {outside.length > 0 && (
                <div className="mt-3">
                  <div className="mb-1 font-medium text-[var(--text-secondary)]">Private links for those outside the HRIS — send each one only to that person</div>
                  <div className="space-y-1">
                    {outside.map((p) => (
                      <div key={p.token} className="flex items-center gap-2">
                        <span className="w-40 truncate text-[var(--text-primary)]">{giftName(p.name)}</span>
                        <span className="text-[var(--text-muted)]">{p.drawn ? "drawn" : "not yet"}</span>
                        <button onClick={() => copy(p.token!)} className="ml-auto flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-0.5 text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
                          {copied === p.token ? <Check size={12} /> : <Copy size={12} />} {copied === p.token ? "Copied" : "Copy link"}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {creating && <CreateModal onClose={() => setCreating(false)} onDone={onChanged} />}
      {revealing && (
        <Modal open onClose={() => !revealBusy && setRevealing(null)} title="Reveal who drew whom?">
          <p className="mb-2 text-sm text-[var(--text-secondary)]">
            You&rsquo;ll see every pair in &ldquo;{revealing.title}&rdquo;. Participants still see only their own nabunot. This can&rsquo;t be hidden again.
          </p>
          {revealing.participants.some((p) => !p.drawn) && <p className="mb-2 text-xs text-amber-600">{revealing.participants.filter((p) => !p.drawn).length} haven&rsquo;t drawn yet.</p>}
          {revealError && <div className="mb-2 text-xs text-[var(--status-critical)]">{revealError}</div>}
          <div className="flex justify-end gap-2">
            <button onClick={() => setRevealing(null)} disabled={revealBusy} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
              Cancel
            </button>
            <button onClick={reveal} disabled={revealBusy} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
              {revealBusy ? <Loader2 size={14} className="animate-spin" /> : <Eye size={14} />} Reveal
            </button>
          </div>
        </Modal>
      )}
      {deleting && (
        <Modal open onClose={() => setDeleting(null)} title="Delete this bunutan?">
          <p className="mb-4 text-sm text-[var(--text-secondary)]">&ldquo;{deleting.title}&rdquo; and everyone&rsquo;s draws will be deleted. This can&rsquo;t be undone.</p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleting(null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
              Cancel
            </button>
            <button onClick={() => deleteGiftExchange(deleting.id).then(onChanged).finally(() => setDeleting(null))} className="flex items-center gap-1.5 rounded-lg bg-[var(--status-critical)] px-3 py-1.5 text-sm font-medium text-white">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

const empName = (e: Employee) => properName(`${e.firstName} ${e.lastName}`);

function CreateModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { employees, branches } = useHris();
  const active = useMemo(() => employees.filter((e) => e.status === "active" || e.status === "on_leave").sort((a, b) => empName(a).localeCompare(empName(b))), [employees]);
  const [branch, setBranch] = useState("");
  const [picked, setPicked] = useState<Set<string>>(new Set());
  const [extra, setExtra] = useState<string[]>([]);
  const [extraName, setExtraName] = useState("");
  const [title, setTitle] = useState(`Exchange Gift ${new Date().getFullYear()}`);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const shown = active.filter((e) => !branch || e.branchId === branch);
  const count = picked.size + extra.length;
  const toggle = (id: string) => setPicked((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set(s).add(id)));

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await createGiftExchange(title.trim(), note.trim(), [...[...picked].map((employeeId) => ({ employeeId })), ...extra.map((name) => ({ name }))]);
      onDone();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't open the bunutan.");
    } finally {
      setBusy(false);
    }
  }

  const inp = "w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm";
  const lbl = "mb-1 block text-xs font-medium text-[var(--text-secondary)]";
  return (
    <Modal open wide onClose={() => !busy && onClose()} title="Open a bunutan">
      <div className="space-y-3 text-sm">
        <div>
          <label className={lbl}>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} className={inp} />
        </div>
        <div>
          <label className={lbl}>Note for participants (optional) — e.g. budget and exchange date</label>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={2} className={inp} />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className="text-xs font-medium text-[var(--text-secondary)]">Employees</label>
          <select value={branch} onChange={(e) => setBranch(e.target.value)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-1 text-xs">
            <option value="">All branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button onClick={() => setPicked((s) => new Set([...s, ...shown.map((e) => e.id)]))} className="rounded-md border border-[var(--border-hairline)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
            Tick all shown
          </button>
          <button onClick={() => setPicked(new Set())} className="rounded-md border border-[var(--border-hairline)] px-2 py-0.5 text-xs text-[var(--text-secondary)]">
            Clear
          </button>
        </div>
        <div className="grid max-h-[38vh] gap-x-4 overflow-auto rounded-lg border border-[var(--border-hairline)] p-2 sm:grid-cols-2">
          {shown.map((e) => (
            <label key={e.id} className="flex items-center gap-2 py-0.5 text-xs">
              <input type="checkbox" checked={picked.has(e.id)} onChange={() => toggle(e.id)} />
              <span className="truncate text-[var(--text-primary)]">{empName(e)}</span>
              <span className="ml-auto shrink-0 text-[var(--text-muted)]">{branchName(e.branchId)}</span>
            </label>
          ))}
        </div>
        <div>
          <label className={lbl}>People outside the HRIS (e.g. OJT) — each gets a private link to draw</label>
          <div className="flex gap-2">
            <input value={extraName} onChange={(e) => setExtraName(e.target.value)} maxLength={120} placeholder="Name" className={inp} />
            <button
              onClick={() => extraName.trim() && (setExtra((x) => [...x, extraName.trim()]), setExtraName(""))}
              className="flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 text-xs text-[var(--text-secondary)]"
            >
              <UserPlus size={13} /> Add
            </button>
          </div>
          {extra.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {extra.map((n, i) => (
                <span key={i} className="flex items-center gap-1 rounded-full bg-[var(--gridline)]/40 px-2 py-0.5 text-xs">
                  {n}
                  <button onClick={() => setExtra((x) => x.filter((_, j) => j !== i))} aria-label={`Remove ${n}`}>
                    <X size={11} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          When you open it, everyone is paired at random in one circle — no one gets themselves, and no two people get each other. The pairs can&rsquo;t be changed or seen afterwards.
        </p>
        {error && <div className="text-xs text-[var(--status-critical)]">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
            Cancel
          </button>
          <button onClick={create} disabled={busy || count < 3 || !title.trim()} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Gift size={15} />} Open bunutan ({count})
          </button>
        </div>
      </div>
    </Modal>
  );
}
