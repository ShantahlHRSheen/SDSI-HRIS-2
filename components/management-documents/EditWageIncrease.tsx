"use client";

import { useMemo, useState } from "react";
import { Loader2, Plus, Save, Trash2, X } from "lucide-react";
import { useHris } from "@/lib/store";
import { positionTitle } from "@/lib/helpers";
import { activeEmployees } from "@/lib/dashboard-metrics";
import { byNewTotal, saveManagementDocument, type ManagementDocument } from "@/lib/management-documents";
import { inputOf, recompute, type WageIncreaseInput } from "@/lib/wage-increase";

const primary = "flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-2 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40";
const secondary = "flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40 disabled:opacity-40";
const field = "w-full rounded-md border border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-1.5 text-sm text-[var(--text-primary)]";
const num = `${field} text-right tabular-nums`;
const lbl = "mb-1 block text-xs font-medium text-[var(--text-secondary)]";
const money = (n: number) => (Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const toNum = (v: string) => {
  const n = Number(v.replace(/,/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : 0;
};

// HR edits a salary increase computation: the inputs per employee and the
// wage order; every other figure is recomputed (lib/wage-increase.ts).
export function EditWageIncrease({ doc, onClose, onSaved }: { doc: ManagementDocument; onClose: () => void; onSaved: () => void }) {
  const { employees } = useHris();
  const d = doc.data;
  const [title, setTitle] = useState(doc.title);
  const [wageOrder, setWageOrder] = useState(d.wageOrder);
  const [effective, setEffective] = useState(d.effective);
  const [oldMin, setOldMin] = useState(String(d.inputs.oldMinimum));
  const [newMin, setNewMin] = useState(String(d.inputs.newMinimum));
  const [notes, setNotes] = useState(d.notes.join("\n"));
  // Highest to lowest salary, as in the document (kept in place while typing).
  const [rows, setRows] = useState<WageIncreaseInput[]>(() => byNewTotal(d.rows).map(inputOf));
  const [adding, setAdding] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const result = useMemo(
    () => recompute({ ...d, wageOrder, effective, notes: notes.split("\n").map((n) => n.trim()).filter(Boolean) }, rows, toNum(oldMin), toNum(newMin)),
    [d, wageOrder, effective, notes, rows, oldMin, newMin],
  );

  const onList = new Set(rows.map((r) => r.no));
  const candidates = activeEmployees(employees)
    .filter((e) => !onList.has(e.employeeNumber))
    .sort((a, b) => a.lastName.localeCompare(b.lastName));

  const set = (i: number, patch: Partial<WageIncreaseInput>) => setRows((list) => list.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  function add() {
    const e = employees.find((x) => x.id === adding);
    if (!e) return;
    const middle = e.middleName?.trim() ? ` ${e.middleName.trim()[0]}.` : "";
    const monthly = e.payrollType === "monthly";
    setRows((list) =>
      [
        ...list,
        {
          no: e.employeeNumber,
          name: `${e.lastName}, ${e.firstName}${middle}`,
          position: positionTitle(e.positionId),
          payType: monthly ? ("Monthly" as const) : ("Daily" as const),
          daily: monthly ? 0 : (e.dailyRate ?? 0),
          dailyAllowance: monthly ? 0 : (e.dailyAllowance ?? 0),
          monthly: monthly ? (e.monthlySalary ?? 0) : 0,
          monthlyAllowance: monthly ? (e.monthlyAllowance ?? 0) : 0,
          accountingIncrease: 0,
        },
      ],
    );
    setAdding("");
  }

  async function save() {
    setBusy(true);
    setError(null);
    try {
      if (!rows.length) throw new Error("Add at least one employee.");
      if (toNum(newMin) < toNum(oldMin)) throw new Error("The new minimum wage is lower than the old one.");
      await saveManagementDocument(doc.id, title, result);
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
    } finally {
      setBusy(false);
    }
  }

  const s = result.summary;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-[var(--text-primary)]">Edit computation</h2>
        <div className="flex gap-2">
          <button onClick={onClose} disabled={busy} className={secondary}>
            <X size={15} /> Cancel
          </button>
          <button onClick={save} disabled={busy} className={primary}>
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save
          </button>
        </div>
      </div>
      {error && <div className="rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}

      <div className="grid gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="sm:col-span-2 lg:col-span-4">
          <label className={lbl}>Title</label>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} className={field} />
        </div>
        <div className="sm:col-span-2">
          <label className={lbl}>Wage order</label>
          <input value={wageOrder} onChange={(e) => setWageOrder(e.target.value)} className={field} />
        </div>
        <div>
          <label className={lbl}>Effective</label>
          <input type="date" value={effective} onChange={(e) => setEffective(e.target.value)} className={field} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={lbl}>Old minimum / day</label>
            <input inputMode="decimal" value={oldMin} onChange={(e) => setOldMin(e.target.value)} className={num} />
          </div>
          <div>
            <label className={lbl}>New minimum / day</label>
            <input inputMode="decimal" value={newMin} onChange={(e) => setNewMin(e.target.value)} className={num} />
          </div>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <label className={lbl}>Notes (one per line)</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} className={field} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          { label: "Increase in monthly salary", value: s.salaryIncrease },
          { label: "Increase in ER share a month", value: s.erIncrease },
          { label: "Overall increase a month", value: s.overallIncrease },
          { label: "Employees", value: null, text: `${s.employees} (${s.minimumWage} minimum, ${s.aboveMinimum} above, ${s.fixedRate} fixed)` },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-3">
            <div className="text-xs text-[var(--text-muted)]">{k.label}</div>
            <div className="mt-1 text-sm font-semibold text-[var(--text-primary)] tabular-nums">{k.value == null ? k.text : `₱${money(k.value)}`}</div>
          </div>
        ))}
      </div>

      <div className="max-h-[70vh] overflow-auto rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)]">
        <table className="w-full min-w-[1100px] border-separate border-spacing-0 text-sm">
          <thead className="sticky top-0 z-10 bg-[var(--surface-1)] text-left text-xs text-[var(--text-muted)]">
            <tr>
              {["Name", "Position", "Pay type", "Rate", "Allowance", "Accounting increase", "New daily", "Salary increase", "Overall increase", ""].map((h, i) => (
                <th key={h || i} className={`border-b border-[var(--border-hairline)] px-2 py-2 font-medium ${i >= 3 && i <= 8 ? "text-right" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const c = result.rows[i];
              const monthly = r.payType === "Monthly";
              return (
                <tr key={r.no}>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5 font-medium whitespace-nowrap text-[var(--text-primary)]">{r.name}</td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5">
                    <input value={r.position} onChange={(e) => set(i, { position: e.target.value })} className={field} />
                  </td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5">
                    <select
                      value={r.payType}
                      onChange={(e) => {
                        const toMonthly = e.target.value === "Monthly";
                        set(i, toMonthly ? { payType: "Monthly", monthly: c.oldMonthly, monthlyAllowance: c.monthlyAllowance } : { payType: "Daily", daily: c.oldDaily, dailyAllowance: c.dailyAllowance ?? 0 });
                      }}
                      className={field}
                    >
                      <option value="Daily">Daily</option>
                      <option value="Monthly">Monthly</option>
                    </select>
                  </td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5">
                    <div className="text-[10px] text-[var(--text-muted)]">{monthly ? "monthly basic" : "daily rate"}</div>
                    <input
                      inputMode="decimal"
                      defaultValue={monthly ? r.monthly : r.daily}
                      key={`${r.no}-${r.payType}-rate`}
                      onChange={(e) => set(i, monthly ? { monthly: toNum(e.target.value) } : { daily: toNum(e.target.value) })}
                      className={num}
                    />
                  </td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5">
                    <div className="text-[10px] text-[var(--text-muted)]">{monthly ? "monthly only" : "a day (× 26)"}</div>
                    <input
                      inputMode="decimal"
                      defaultValue={monthly ? r.monthlyAllowance : r.dailyAllowance}
                      key={`${r.no}-${r.payType}-allowance`}
                      onChange={(e) => set(i, monthly ? { monthlyAllowance: toNum(e.target.value) } : { dailyAllowance: toNum(e.target.value) })}
                      className={num}
                    />
                  </td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5">
                    <div className="text-[10px] text-[var(--text-muted)]">{monthly ? "—" : "a day, added"}</div>
                    {!monthly && (
                      <input
                        inputMode="decimal"
                        defaultValue={r.accountingIncrease || ""}
                        placeholder="0"
                        key={`${r.no}-${r.payType}-acct`}
                        onChange={(e) => set(i, { accountingIncrease: toNum(e.target.value) })}
                        className={num}
                      />
                    )}
                  </td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5 text-right text-[var(--text-primary)] tabular-nums">{money(c.newDaily)}</td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5 text-right text-[var(--text-primary)] tabular-nums">{money(c.salaryIncrease)}</td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5 text-right font-semibold text-[var(--text-primary)] tabular-nums">{money(c.overallIncrease)}</td>
                  <td className="border-b border-[var(--gridline)] px-2 py-1.5 text-right">
                    <button onClick={() => setRows((list) => list.filter((_, j) => j !== i))} className="rounded-md p-1.5 text-[var(--text-muted)] hover:text-[var(--status-critical)]" aria-label={`Remove ${r.name}`}>
                      <Trash2 size={14} />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-end gap-2">
        <div className="min-w-[240px] flex-1">
          <label className={lbl}>Add an employee</label>
          <select value={adding} onChange={(e) => setAdding(e.target.value)} className={field}>
            <option value="">Choose…</option>
            {candidates.map((e) => (
              <option key={e.id} value={e.id}>
                {e.lastName}, {e.firstName} — {positionTitle(e.positionId)}
              </option>
            ))}
          </select>
        </div>
        <button onClick={add} disabled={!adding} className={secondary}>
          <Plus size={15} /> Add
        </button>
      </div>
    </div>
  );
}
