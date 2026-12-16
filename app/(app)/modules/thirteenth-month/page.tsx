"use client";

import { useCallback, useMemo, useState } from "react";
import { BadgeCheck, Download, Gift, Pencil, Printer, RotateCcw, Send, Undo2 } from "lucide-react";
import { useHris } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { StatTile } from "@/components/StatTile";
import { EmptyState } from "@/components/EmptyState";
import { Modal } from "@/components/Modal";
import { formatCurrencyCompact, fullName, positionTitle } from "@/lib/helpers";
import { currentCompany } from "@/lib/companies";
import { toCsv, downloadCsv } from "@/lib/monthly-analytics";
import { computePayrollForPeriod, type PayrollLine } from "@/lib/payroll";
import { computeThirteenthMonth, emptyEntry, MONTH_NAMES, round2, sameSlip, toSlipData, type MonthFigures, type ThirteenthMonthEntry, type ThirteenthMonthRow } from "@/lib/thirteenth-month";
import { ThirteenthMonthSlip, ThirteenthMonthVlPage } from "@/components/thirteenth-month/ThirteenthMonthSlip";
import { useReleasedThirteenthMonthSlips, useThirteenthMonthEntries, useThirteenthMonthSignoffs } from "@/components/thirteenth-month/useThirteenthMonth";
import { SignatureControl, SignoffBar, signatureKindsFor, useVoucherSignatures, validSignoff } from "@/components/vouchers/VoucherSignatures";
import { PrintPage, PrintStack } from "@/components/vouchers/PrintStack";
import type { VoucherSignatureSet } from "@/components/vouchers/VoucherSheet";

const MANAGE_ROLES = ["hr_admin", "payroll_officer"];
const peso = (n: number) => n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function ThirteenthMonthPayPage() {
  // SDSI: no Last Salary / SSS / PhilHealth / Pag-IBIG columns.
  const NO_DEDUCTIONS = !!currentCompany().thirteenthMonthNoDeductions;
  const { employees, attendancePeriodRecords, overtimeRequests, payrollLineOverrides, payrollPeriods, salaryAdjustments, leaveRequests, leaveTypes, currentUser, isRealAccount } = useHris();
  const roles = currentUser?.roles ?? [];
  const canManage = roles.some((r) => MANAGE_ROLES.includes(r));
  // Who checks the 13th month, and which uploaded signature prints as Checked by.
  const checkerRole = currentCompany().thirteenthMonthCheckerRole ?? "cfo";
  const checkedSignature = currentCompany().thirteenthMonthCheckedSignature ?? "thirteenth-checked-by";
  // A second Checked by (phase 111), if the company has one.
  const secondCheckerRole = currentCompany().thirteenthMonthSecondCheckerRole;
  const secondCheckedSignature = currentCompany().thirteenthMonthSecondCheckedSignature ?? "thirteenth-checked-by";
  const isHr = roles.includes("hr_admin");

  // Years with payroll, newest first; starts on the latest one.
  const years = useMemo(() => {
    const ys = new Set(payrollPeriods.filter((p) => attendancePeriodRecords.some((r) => r.periodId === p.id)).map((p) => Number(p.start.slice(0, 4))));
    ys.add(Number(new Date().toISOString().slice(0, 4)));
    return [...ys].sort((a, b) => b - a);
  }, [payrollPeriods, attendancePeriodRecords]);
  const [pickedYear, setYear] = useState<number | null>(null);
  const year = pickedYear ?? years.find((y) => payrollPeriods.some((p) => p.start.startsWith(String(y)) && attendancePeriodRecords.some((r) => r.periodId === p.id))) ?? years[0];
  const [search, setSearch] = useState("");
  // The 13th month list (phase 108): the employees in the year's latest
  // payroll month (e.g. December), plus anyone HR adds (e.g. someone who
  // resigned and gets it with their final pay). The rest of the year's
  // payroll can still be shown.
  const [show, setShow] = useState<"list" | "others" | "all">("list");
  const isActive = (e: { status: string }) => e.status === "active" || e.status === "on_leave";

  const { entries, error: entriesError, loaded, save, reset } = useThirteenthMonthEntries(year);
  const { signoffs, sign, signMany, withdraw } = useThirteenthMonthSignoffs(year);
  const signatures = useVoucherSignatures();
  const { released, release, withdraw: withdrawSlip } = useReleasedThirteenthMonthSlips(year);

  const linesByPeriod = useMemo(() => {
    const m = new Map<string, PayrollLine[]>();
    for (const p of payrollPeriods.filter((p) => p.start.startsWith(String(year))))
      m.set(p.id, computePayrollForPeriod(p, employees, attendancePeriodRecords, overtimeRequests, payrollLineOverrides, salaryAdjustments));
    return m;
  }, [year, payrollPeriods, employees, attendancePeriodRecords, overtimeRequests, payrollLineOverrides, salaryAdjustments]);

  const vlCredits = leaveTypes.find((t) => t.id === "lt-vl")?.defaultCredits ?? 5;
  const allRows = useMemo(
    () => computeThirteenthMonth({ year, employees, periods: payrollPeriods, linesByPeriod, leaveRequests, vlCreditsPerYear: vlCredits, entries, positionTitle }),
    [year, employees, payrollPeriods, linesByPeriod, leaveRequests, vlCredits, entries],
  );
  const latestMonth = useMemo(() => {
    const withLines = [...linesByPeriod.entries()].filter(([, ls]) => ls.length > 0).map(([id]) => payrollPeriods.find((p) => p.id === id)?.start.slice(0, 7) ?? "");
    return withLines.sort().at(-1) ?? "";
  }, [linesByPeriod, payrollPeriods]);
  const inLatestMonth = useMemo(() => {
    const ids = new Set<string>();
    for (const p of payrollPeriods.filter((p) => latestMonth && p.start.startsWith(latestMonth))) for (const l of linesByPeriod.get(p.id) ?? []) ids.add(l.employeeId);
    return ids;
  }, [latestMonth, payrollPeriods, linesByPeriod]);
  const monthName = latestMonth ? new Date(`${latestMonth}-01T00:00:00`).toLocaleString("en-US", { month: "long" }) : "";
  const onList = (r: ThirteenthMonthRow) => inLatestMonth.has(r.employee.id) || r.included;
  const listCount = allRows.filter(onList).length;
  const addedCount = allRows.filter((r) => r.included && !inLatestMonth.has(r.employee.id)).length;
  const rows = allRows
    .filter((r) => show === "all" || (show === "list") === onList(r))
    .filter((r) => `${fullName(r.employee)} ${r.employee.firstName} ${r.employee.lastName}`.toLowerCase().includes(search.trim().toLowerCase()));
  const sum = (k: keyof Pick<ThirteenthMonthRow, "grossBasic" | "thirteenthMonth" | "monetizedVl" | "lastSalary" | "sss" | "philhealth" | "hdmf" | "total">) => round2(rows.reduce((s, r) => s + r[k], 0));

  const signaturesFor = (r: ThirteenthMonthRow): VoucherSignatureSet => {
    const checked = validSignoff(signoffs, r.employee.id, "checked", r.total);
    const checked2 = secondCheckerRole ? validSignoff(signoffs, r.employee.id, "checked2", r.total) : null;
    const released = validSignoff(signoffs, r.employee.id, "released", r.total);
    return {
      prepared: signatures.urls["prepared-by"],
      checked: checked ? { url: signatures.urls[checkedSignature], at: checked.signedAt } : undefined,
      checked2: checked2 ? { url: signatures.urls[secondCheckedSignature], at: checked2.signedAt } : undefined,
      released: released ? { url: signatures.urls["released-by"], at: released.signedAt } : undefined,
    };
  };

  const signable = rows.filter((r) => r.total !== 0).map((r) => ({ voucherKey: r.employee.id, total: r.total }));
  // Checked = every Checked by has signed for the current total.
  const isChecked = (key: string, total: number) =>
    !!validSignoff(signoffs, key, "checked", total) && (!secondCheckerRole || !!validSignoff(signoffs, key, "checked2", total));
  // My check step: the first checker's, else the second's.
  const myCheckStep = roles.includes(checkerRole) ? "checked" : secondCheckerRole && roles.includes(secondCheckerRole) ? "checked2" : null;
  const toCheck = myCheckStep ? signable.filter((v) => !validSignoff(signoffs, v.voucherKey, myCheckStep, v.total)) : [];
  const toRelease = roles.includes("treasurer")
    ? signable.filter((v) => isChecked(v.voucherKey, v.total) && !validSignoff(signoffs, v.voucherKey, "released", v.total))
    : [];
  const [bulkBusy, setBulkBusy] = useState(false);
  const bulkSign = async (step: "checked" | "checked2" | "released", items: typeof signable) => {
    if (!confirm(`Mark the 13th month pay of ${items.length} employee${items.length === 1 ? "" : "s"} for ${year} as ${step === "released" ? "released" : "checked"}? Your signature will print on ${items.length === 1 ? "the slip" : "their slips"}.`)) return;
    setBulkBusy(true);
    await signMany(step, items);
    setBulkBusy(false);
  };
  const status = (r: ThirteenthMonthRow) =>
    validSignoff(signoffs, r.employee.id, "released", r.total)
      ? "Checked · Released"
      : isChecked(r.employee.id, r.total)
        ? "Checked"
        : validSignoff(signoffs, r.employee.id, "checked", r.total) || (secondCheckerRole && validSignoff(signoffs, r.employee.id, "checked2", r.total))
          ? "Checked (1 of 2)"
          : "";

  // The copy released to the employee (My Payslips), if any.
  const releasedBy = new Map(released.map((x) => [x.employeeId, x]));
  // An "initial" copy is the computation shared before the release (shown to
  // the employee as not yet released).
  const releaseState = (r: ThirteenthMonthRow) => {
    const copy = releasedBy.get(r.employee.id);
    if (!copy) return "none";
    const same = sameSlip(copy.slip, toSlipData(r));
    return copy.slip.initial ? (same ? "initial" : "initial-outdated") : same ? "current" : "outdated";
  };
  const toRelease13 = canManage ? rows.filter((r) => r.total !== 0 && releaseState(r) !== "current") : [];
  const [releasing, setReleasing] = useState(false);
  // Initial computation: employees on the list with no copy yet, or whose shared
  // initial copy no longer matches (a released slip is left as it is).
  const toShareInitial = canManage ? rows.filter((r) => onList(r) && r.total !== 0 && ["none", "initial-outdated"].includes(releaseState(r))) : [];
  const shareInitial = async (items: ThirteenthMonthRow[]) => {
    if (
      !confirm(
        `Show the ${year} initial 13th month computation to ${items.length} employee${items.length === 1 ? "" : "s"}? Each sees only their own, under My Payslips, marked "Initial computation — not yet released". Release it later as usual.`,
      )
    )
      return;
    setReleasing(true);
    await release(items.map((r) => ({ employeeId: r.employee.id, slip: { ...toSlipData(r), initial: true } })));
    setReleasing(false);
  };
  const releaseRows = async (items: ThirteenthMonthRow[], ask = true) => {
    if (ask && !confirm(`Release the ${year} 13th month slip${items.length === 1 ? "" : "s"} of ${items.length} employee${items.length === 1 ? "" : "s"}? They'll see ${items.length === 1 ? "it" : "their own"} under My Payslips.`)) return;
    setReleasing(true);
    await release(items.map((r) => ({ employeeId: r.employee.id, slip: toSlipData(r) })));
    setReleasing(false);
  };

  const [viewing, setViewing] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const viewRow = allRows.find((r) => r.employee.id === viewing) ?? null;
  const editRow = allRows.find((r) => r.employee.id === editing) ?? null;

  // Employees ticked for "Print selected" (kept per year).
  const [picked, setPicked] = useState<{ year: number; ids: Set<string> }>({ year, ids: new Set() });
  const selected = picked.year === year ? picked.ids : new Set<string>();
  const toggle = (ids: string[], on: boolean) => {
    const next = new Set(selected);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setPicked({ year, ids: next });
  };
  const allShownPicked = rows.length > 0 && rows.every((r) => selected.has(r.employee.id));
  const selectedRows = rows.filter((r) => selected.has(r.employee.id));

  // "all", "selected" or an employee id.
  const [printing, setPrinting] = useState<string | null>(null);
  const stopPrinting = useCallback(() => setPrinting(null), []);
  const printRows =
    printing === "all" ? rows.filter((r) => r.total !== 0) : printing === "selected" ? selectedRows : allRows.filter((r) => r.employee.id === printing);

  function exportCsv() {
    const csv = toCsv(
      ["Employee", "Designation", ...MONTH_NAMES, "Gross Basic Pay", "13th Month", "Unused VL (days)", "Daily Rate", "Monetized VL", ...(NO_DEDUCTIONS ? [] : ["Last Salary", "SSS", "PhilHealth", "Pag-IBIG"]), "Total"],
      rows.map((r) => [
        fullName(r.employee),
        r.designation,
        ...r.months.map((m) => m.net),
        r.grossBasic,
        r.thirteenthMonth,
        r.vlDays,
        r.dailyRate,
        r.monetizedVl,
        ...(NO_DEDUCTIONS ? [] : [r.lastSalary, r.sss, r.philhealth, r.hdmf]),
        r.total,
      ]),
    );
    downloadCsv(`13th-month-pay-and-vl-${year}.csv`, csv);
  }

  const th = "px-2 py-2 font-medium whitespace-nowrap";
  const td = "tabular px-2 py-1.5 text-right text-[var(--text-secondary)] whitespace-nowrap";

  return (
    <div>
      <PageHeader
        title="13th Month Pay"
        subtitle={`13th month pay (gross basic pay ÷ 12) plus accumulated vacation leave credits (unused VL × daily rate) for ${year}, computed from the payroll. Every figure can be edited; open an employee to print their slip.`}
        actions={
          <button onClick={exportCsv} className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
            <Download size={14} /> Export CSV
          </button>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2 print:hidden">
        <select value={year} onChange={(e) => setYear(Number(e.target.value))} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm">
          {years.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search employee…" className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm" />
        <select value={show} onChange={(e) => setShow(e.target.value as typeof show)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm" aria-label="Employees shown">
          <option value="list">
            13th month list ({listCount}): {monthName} payroll{addedCount ? ` + ${addedCount} added` : ""}
          </option>
          <option value="others">Not on the list ({allRows.length - listCount})</option>
          <option value="all">Everyone on the {year} payroll ({allRows.length})</option>
        </select>
        <button
          onClick={() => setPrinting("all")}
          disabled={!rows.some((r) => r.total !== 0) || !loaded}
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40 disabled:opacity-40"
        >
          <Printer size={15} /> Print all slips
        </button>
        <button
          onClick={() => setPrinting("selected")}
          disabled={!selectedRows.length || !loaded}
          title="Tick employees in the sheet, then print their slips at once — one per page."
          className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40 disabled:opacity-40"
        >
          <Printer size={15} /> Print selected ({selectedRows.length})
        </button>
        {isRealAccount &&
          signatureKindsFor(roles, "thirteenth")
            .filter((kind) => kind !== "thirteenth-checked-by" || checkedSignature === "thirteenth-checked-by" || (!!secondCheckerRole && secondCheckedSignature === "thirteenth-checked-by"))
            .map((kind) => <SignatureControl key={kind} kind={kind} url={signatures.urls[kind]} onChanged={signatures.reload} hrView={isHr} canDraw />)}
        {loaded && toShareInitial.length > 0 && (
          <button
            onClick={() => shareInitial(toShareInitial)}
            disabled={releasing}
            title="Each employee on the 13th month list sees this exact computation under My Payslips, marked as the initial computation, not yet released."
            className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40 disabled:opacity-40"
          >
            <Send size={15} /> {releasing ? "Sharing…" : `Show initial computation to employees (${toShareInitial.length})`}
          </button>
        )}
        {loaded && toRelease13.length > 0 && (
          <button
            onClick={() => releaseRows(toRelease13)}
            disabled={releasing}
            title="Employees see their released slip under My Payslips. Slips changed since they were released are updated."
            className="flex items-center gap-1.5 rounded-lg border border-[var(--series-1)] px-3 py-2 text-sm font-medium text-[var(--series-1)] disabled:opacity-40"
          >
            <Send size={15} /> {releasing ? "Releasing…" : `Release to employees (${toRelease13.length})`}
          </button>
        )}
        {isRealAccount && loaded && toCheck.length > 0 && (
          <button onClick={() => myCheckStep && bulkSign(myCheckStep, toCheck)} disabled={bulkBusy} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-2 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
            <BadgeCheck size={15} /> {bulkBusy ? "Saving…" : `Mark all as checked (${toCheck.length})`}
          </button>
        )}
        {isRealAccount && loaded && toRelease.length > 0 && (
          <button onClick={() => bulkSign("released", toRelease)} disabled={bulkBusy} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-2 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
            <BadgeCheck size={15} /> {bulkBusy ? "Saving…" : `Mark all as released (${toRelease.length})`}
          </button>
        )}
      </div>
      {isRealAccount && (
        <p className="-mt-2 mb-4 text-xs text-[var(--text-muted)] print:hidden">
          The Checked by and Released by signatures print only on slips that have been marked as checked / released (and whose total hasn&rsquo;t changed since).
        </p>
      )}
      {entriesError && <div className="mb-4 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{entriesError}</div>}

      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4 print:hidden">
        <StatTile label="Employees" value={rows.length.toString()} />
        <StatTile label="13th month pay" value={formatCurrencyCompact(sum("thirteenthMonth"))} />
        <StatTile label="Monetized VL" value={formatCurrencyCompact(sum("monetizedVl"))} />
        <StatTile label="Total to release" value={formatCurrencyCompact(sum("total"))} />
      </div>

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4 print:hidden">
        <div className="mb-3 text-sm font-medium text-[var(--text-primary)]">13th Month Pay + Accumulated VL Credits — {year} (sorted A–Z by surname)</div>
        {!loaded ? (
          <div className="text-sm text-[var(--text-muted)]">Loading…</div>
        ) : rows.length === 0 ? (
          <EmptyState icon={Gift} title="No payroll for this year" description="The sheet is computed from the payroll periods of the selected year." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[2300px] text-sm">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-right text-xs text-[var(--text-muted)]">
                  <th className="w-6 px-2 py-2">
                    <input type="checkbox" aria-label="Select all shown" checked={allShownPicked} onChange={(e) => toggle(rows.map((r) => r.employee.id), e.target.checked)} className="accent-[var(--series-1)]" />
                  </th>
                  <th className={`${th} text-left`}>Employee</th>
                  <th className={`${th} text-left`}>Designation</th>
                  {MONTH_NAMES.map((m) => (
                    <th key={m} className={th}>
                      {m.slice(0, 3)}
                    </th>
                  ))}
                  <th className={th}>Gross basic</th>
                  <th className={th}>13th month</th>
                  <th className={th}>Unused VL</th>
                  <th className={th}>Daily rate</th>
                  <th className={th}>Monetized VL</th>
                  {!NO_DEDUCTIONS && (
                    <>
                      <th className={th}>Last salary</th>
                      <th className={th}>SSS</th>
                      <th className={th}>PhilHealth</th>
                      <th className={th}>Pag-IBIG</th>
                    </>
                  )}
                  <th className={th}>Total</th>
                  <th className={`${th} text-left`}>Status</th>
                  <th className={th}></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.employee.id} className="border-b border-[var(--gridline)] last:border-0">
                    <td className="px-2 py-1.5">
                      <input
                        type="checkbox"
                        aria-label={`Select ${fullName(r.employee)}`}
                        checked={selected.has(r.employee.id)}
                        onChange={(e) => toggle([r.employee.id], e.target.checked)}
                        className="accent-[var(--series-1)]"
                      />
                    </td>
                    <td className="px-2 py-1.5 whitespace-nowrap text-[var(--text-primary)]">
                      {fullName(r.employee)}
                      {r.included && !inLatestMonth.has(r.employee.id) && <span className="ml-1.5 rounded bg-[var(--series-1)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--series-1)]">ADDED</span>}
                      {!isActive(r.employee) && <span className="ml-1.5 rounded bg-[var(--gridline)]/60 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)] uppercase">{r.employee.status.replace("_", " ")}</span>}
                      {r.edited && <span className="ml-1.5 rounded bg-[var(--status-warning)]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--status-warning)]">EDITED</span>}
                    </td>
                    <td className="max-w-[180px] truncate px-2 py-1.5 text-xs text-[var(--text-secondary)]">{r.designation}</td>
                    {r.months.map((m, i) => (
                      <td key={i} className={`${td} ${m.edited ? "text-[var(--status-warning)]" : ""}`}>
                        {m.net ? peso(m.net) : "—"}
                      </td>
                    ))}
                    <td className={td}>{peso(r.grossBasic)}</td>
                    <td className={`${td} font-medium text-[var(--text-primary)]`}>{peso(r.thirteenthMonth)}</td>
                    <td className={td}>{r.vlDays}</td>
                    <td className={td}>{peso(r.dailyRate)}</td>
                    <td className={td}>{peso(r.monetizedVl)}</td>
                    {!NO_DEDUCTIONS && (
                      <>
                        <td className={td}>{r.lastSalary ? peso(r.lastSalary) : "—"}</td>
                        <td className={td}>{r.sss ? `-${peso(r.sss)}` : "—"}</td>
                        <td className={td}>{r.philhealth ? `-${peso(r.philhealth)}` : "—"}</td>
                        <td className={td}>{r.hdmf ? `-${peso(r.hdmf)}` : "—"}</td>
                      </>
                    )}
                    <td className={`${td} font-semibold text-[var(--text-primary)]`}>{peso(r.total)}</td>
                    <td className="px-2 py-1.5 text-xs whitespace-nowrap">
                      <span className="text-[var(--status-good)]">{status(r)}</span>
                      {releaseState(r) === "current" && <span className="block text-[var(--text-muted)]">Released to employee</span>}
                      {releaseState(r) === "outdated" && <span className="block text-[var(--status-warning)]">Employee copy out of date</span>}
                      {releaseState(r) === "initial" && <span className="block text-[var(--text-muted)]">Initial computation shown</span>}
                      {releaseState(r) === "initial-outdated" && <span className="block text-[var(--status-warning)]">Initial computation out of date</span>}
                    </td>
                    <td className="px-2 py-1.5">
                      <div className="flex justify-end gap-1">
                        <button onClick={() => setViewing(r.employee.id)} className="rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
                          Slip
                        </button>
                        {canManage && (
                          <button onClick={() => setEditing(r.employee.id)} className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-2 py-1 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40">
                            <Pencil size={12} /> Edit
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-[var(--border-hairline)] font-semibold text-[var(--text-primary)]">
                  <td />
                  <td className="px-2 py-2">Total</td>
                  <td />
                  {MONTH_NAMES.map((m, i) => (
                    <td key={m} className="tabular px-2 py-2 text-right whitespace-nowrap">
                      {peso(round2(rows.reduce((s, r) => s + r.months[i].net, 0)))}
                    </td>
                  ))}
                  <td className="tabular px-2 py-2 text-right">{peso(sum("grossBasic"))}</td>
                  <td className="tabular px-2 py-2 text-right">{peso(sum("thirteenthMonth"))}</td>
                  <td />
                  <td />
                  <td className="tabular px-2 py-2 text-right">{peso(sum("monetizedVl"))}</td>
                  {!NO_DEDUCTIONS && (
                    <>
                      <td className="tabular px-2 py-2 text-right">{peso(sum("lastSalary"))}</td>
                      <td className="tabular px-2 py-2 text-right">{peso(sum("sss"))}</td>
                      <td className="tabular px-2 py-2 text-right">{peso(sum("philhealth"))}</td>
                      <td className="tabular px-2 py-2 text-right">{peso(sum("hdmf"))}</td>
                    </>
                  )}
                  <td className="tabular px-2 py-2 text-right">{peso(sum("total"))}</td>
                  <td colSpan={2} />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>

      <Modal open={!!viewRow} onClose={() => setViewing(null)} title={viewRow ? `13th month slip — ${viewRow.employee.firstName} ${viewRow.employee.lastName}` : ""} wide>
        {viewRow && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button onClick={() => setPrinting(viewRow.employee.id)} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)]">
                <Printer size={14} /> Print slip
              </button>
              {canManage && viewRow.total !== 0 && releaseState(viewRow) !== "current" && (
                <button
                  onClick={() => releaseRows([viewRow])}
                  disabled={releasing}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--series-1)] px-3 py-1.5 text-sm text-[var(--series-1)] disabled:opacity-40"
                >
                  <Send size={14} /> {releaseState(viewRow) === "outdated" ? "Update employee's copy" : "Release to employee"}
                </button>
              )}
              {canManage && releaseState(viewRow) !== "none" && (
                <button
                  onClick={() => confirm("Remove this slip from the employee's My Payslips?") && withdrawSlip(viewRow.employee.id)}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40"
                >
                  <Undo2 size={14} /> Withdraw from employee
                </button>
              )}
              {canManage && (
                <button
                  onClick={() => {
                    setEditing(viewRow.employee.id);
                    setViewing(null);
                  }}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40"
                >
                  <Pencil size={14} /> Edit
                </button>
              )}
            </div>
            {viewRow.total !== 0 && <SignoffBar voucherKey={viewRow.employee.id} total={viewRow.total} signoffs={signoffs} onSign={sign} onWithdraw={withdraw} checkerRole={checkerRole} secondCheckerRole={secondCheckerRole} />}
            <div className="overflow-x-auto rounded-lg bg-white p-3">
              <div className="min-w-[560px]">
                <ThirteenthMonthSlip row={toSlipData(viewRow)} signatures={signaturesFor(viewRow)} />
                {viewRow.vlRecord && (
                  <div className="mt-4">
                    <ThirteenthMonthVlPage row={toSlipData(viewRow)} />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {editRow && (
        <EditModal
          key={editRow.employee.id}
          row={editRow}
          entry={entries.find((e) => e.employeeId === editRow.employee.id) ?? emptyEntry(year, editRow.employee.id)}
          onClose={() => setEditing(null)}
          onSave={save}
          onReset={() => reset(year, editRow.employee.id)}
        />
      )}

      {printing && (
        <PrintStack onDone={stopPrinting}>
          {printRows.flatMap((r) => [
            <PrintPage key={r.employee.id}>
              <ThirteenthMonthSlip row={toSlipData(r)} signatures={signaturesFor(r)} />
            </PrintPage>,
            ...(r.vlRecord
              ? [
                  <PrintPage key={`${r.employee.id}-vl`}>
                    <ThirteenthMonthVlPage row={toSlipData(r)} />
                  </PrintPage>,
                ]
              : []),
          ])}
        </PrintStack>
      )}
    </div>
  );
}

// ---- Editing ----------------------------------------------------------------

const KEYS: (keyof MonthFigures)[] = ["b1", "l1", "b2", "l2"];
const toNum = (s: string) => {
  const n = Number(s.replace(/,/g, "").trim());
  return s.trim() === "" || !Number.isFinite(n) ? null : round2(n);
};

function EditModal({
  row,
  entry,
  onClose,
  onSave,
  onReset,
}: {
  row: ThirteenthMonthRow;
  entry: ThirteenthMonthEntry;
  onClose: () => void;
  onSave: (e: ThirteenthMonthEntry) => Promise<boolean>;
  onReset: () => Promise<boolean>;
}) {
  const NO_DEDUCTIONS = !!currentCompany().thirteenthMonthNoDeductions;
  const [designation, setDesignation] = useState(row.designation);
  const [cells, setCells] = useState(() => row.months.map((m) => KEYS.map((k) => String(m[k]))));
  const [vlDays, setVlDays] = useState(String(row.vlDays));
  const [dailyRate, setDailyRate] = useState(String(row.dailyRate));
  const [extra, setExtra] = useState({ lastSalary: String(row.lastSalary), sss: String(row.sss), philhealth: String(row.philhealth), hdmf: String(row.hdmf) });
  const [busy, setBusy] = useState(false);
  const [included, setIncluded] = useState(entry.included === true);

  const netOf = (i: number) => {
    const [b1, l1, b2, l2] = cells[i].map((c) => toNum(c) ?? 0);
    return round2(b1 - l1 + b2 - l2);
  };
  const gross = round2(cells.reduce((s, _, i) => s + netOf(i), 0));
  const thirteenth = round2(gross / 12);
  const monetized = round2((toNum(vlDays) ?? 0) * (toNum(dailyRate) ?? 0));
  const total = round2(thirteenth + monetized + (toNum(extra.lastSalary) ?? 0) - (toNum(extra.sss) ?? 0) - (toNum(extra.philhealth) ?? 0) - (toNum(extra.hdmf) ?? 0));

  async function submit() {
    // Only figures that differ from the payroll are stored as edits.
    const months: ThirteenthMonthEntry["months"] = {};
    cells.forEach((c, i) => {
      const o: Partial<Record<keyof MonthFigures, number>> = {};
      KEYS.forEach((k, j) => {
        const v = toNum(c[j]) ?? 0;
        if (Math.abs(v - row.monthsAuto[i][k]) >= 0.005) o[k] = v;
      });
      if (Object.keys(o).length) months[String(i + 1)] = o;
    });
    const vl = toNum(vlDays);
    const rate = toNum(dailyRate);
    setBusy(true);
    const ok = await onSave({
      ...entry,
      designation: designation.trim() && designation.trim() !== positionTitle(row.employee.positionId) ? designation.trim() : null,
      months,
      vlDays: vl !== null && Math.abs(vl - row.vlDaysAuto) >= 0.005 ? vl : null,
      dailyRate: rate !== null && Math.abs(rate - row.dailyRateAuto) >= 0.005 ? rate : null,
      lastSalary: toNum(extra.lastSalary) ?? 0,
      sss: toNum(extra.sss) ?? 0,
      philhealth: toNum(extra.philhealth) ?? 0,
      hdmf: toNum(extra.hdmf) ?? 0,
      ...(entry.included !== undefined || included ? { included } : {}),
    });
    setBusy(false);
    if (ok) onClose();
  }

  async function resetAll() {
    if (!confirm("Discard all edits for this employee and use the figures from the payroll?")) return;
    setBusy(true);
    const ok = await onReset();
    setBusy(false);
    if (ok) onClose();
  }

  const input = "tabular w-full rounded-md border border-[var(--border-hairline)] bg-[var(--page-plane)] px-2 py-1 text-right text-sm";
  const field = (label: string, value: string, set: (v: string) => void, hint?: string) => (
    <label className="block text-xs text-[var(--text-muted)]">
      {label}
      <input value={value} onChange={(e) => set(e.target.value)} inputMode="decimal" className={`${input} mt-1`} />
      {hint && <span className="mt-0.5 block text-[10px]">{hint}</span>}
    </label>
  );

  return (
    <Modal open onClose={onClose} title={`Edit 13th month — ${row.employee.firstName} ${row.employee.lastName}`} wide>
      <div className="space-y-4">
        <label className="block text-xs text-[var(--text-muted)]">
          Designation
          <input value={designation} onChange={(e) => setDesignation(e.target.value)} className="mt-1 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--page-plane)] px-2 py-1 text-sm" />
        </label>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-xs">
            <thead>
              <tr className="text-right text-[var(--text-muted)]">
                <th className="px-1 py-1 text-left font-medium">Month</th>
                <th className="px-1 py-1 font-medium">Basic (1st)</th>
                <th className="px-1 py-1 font-medium">Lates/Abs/UT</th>
                <th className="px-1 py-1 font-medium">Basic (2nd)</th>
                <th className="px-1 py-1 font-medium">Lates/Abs/UT</th>
                <th className="px-1 py-1 font-medium">Net</th>
              </tr>
            </thead>
            <tbody>
              {MONTH_NAMES.map((m, i) => (
                <tr key={m}>
                  <td className="px-1 py-0.5 text-[var(--text-secondary)]">{m}</td>
                  {KEYS.map((k, j) => (
                    <td key={k} className="px-1 py-0.5">
                      <input
                        aria-label={`${m} ${["Basic 1st cutoff", "Lates 1st cutoff", "Basic 2nd cutoff", "Lates 2nd cutoff"][j]}`}
                        value={cells[i][j]}
                        onChange={(e) => setCells((c) => c.map((r, ri) => (ri === i ? r.map((v, vj) => (vj === j ? e.target.value : v)) : r)))}
                        inputMode="decimal"
                        className={`${input} ${Math.abs((toNum(cells[i][j]) ?? 0) - row.monthsAuto[i][k]) >= 0.005 ? "text-[var(--status-warning)]" : ""}`}
                      />
                    </td>
                  ))}
                  <td className="tabular px-1 py-0.5 text-right text-[var(--text-primary)]">{peso(netOf(i))}</td>
                </tr>
              ))}
              <tr className="font-semibold text-[var(--text-primary)]">
                <td className="px-1 py-1" colSpan={5}>
                  Gross basic pay · 13th month (÷ 12)
                </td>
                <td className="tabular px-1 py-1 text-right">
                  {peso(gross)} · {peso(thirteenth)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <input type="checkbox" checked={included} onChange={(e) => setIncluded(e.target.checked)} className="accent-[var(--series-1)]" />
          Include on the 13th month list (e.g. resigned this year — paid with the final pay)
        </label>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {field("Unused VL (days)", vlDays, setVlDays, `From leave records: ${row.vlDaysAuto}`)}
          {field("Daily rate", dailyRate, setDailyRate, `From payroll: ${peso(row.dailyRateAuto)}`)}
          <div className="text-xs text-[var(--text-muted)]">
            Monetized VL
            <div className="tabular mt-1 py-1 text-right text-sm text-[var(--text-primary)]">{peso(monetized)}</div>
          </div>
          {!NO_DEDUCTIONS && (
            <>
              {field("Last salary (add)", extra.lastSalary, (v) => setExtra((x) => ({ ...x, lastSalary: v })))}
              {field("SSS (deduct)", extra.sss, (v) => setExtra((x) => ({ ...x, sss: v })))}
              {field("PhilHealth (deduct)", extra.philhealth, (v) => setExtra((x) => ({ ...x, philhealth: v })))}
              {field("Pag-IBIG (deduct)", extra.hdmf, (v) => setExtra((x) => ({ ...x, hdmf: v })))}
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] pt-3">
          <div className="text-sm text-[var(--text-secondary)]">
            Total: <span className="tabular font-semibold text-[var(--text-primary)]">{peso(total)}</span>
          </div>
          <div className="flex gap-2">
            {row.edited && (
              <button onClick={resetAll} disabled={busy} className="flex items-center gap-1 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)] disabled:opacity-40">
                <RotateCcw size={14} /> Use payroll figures
              </button>
            )}
            <button onClick={onClose} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
              Cancel
            </button>
            <button onClick={submit} disabled={busy} className="rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
              {busy ? "Saving…" : "Save"}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
