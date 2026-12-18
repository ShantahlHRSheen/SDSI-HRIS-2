"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Clock, Download, Loader2, ScrollText, Signature, Trash2 } from "lucide-react";
import { useHris } from "@/lib/store";
import { Modal } from "@/components/Modal";
import { FileViewer, type ViewerFile } from "@/components/FileViewer";
import { MySignature } from "@/components/leave/LeaveApplication";
import { branchName, departmentName, positionTitle } from "@/lib/helpers";
import { buildCertificatesPdf, certificateTitle, loadCertificateAssets, type Certificate } from "@/lib/award-certificate";
import { properName } from "@/lib/proper-name";
import { awardSetSignatures, certificateVerify, createAwardSet, deleteAwardSet, fetchAwardSets, signAwardSet, type AwardEntry, type AwardSet, type AwardSetItem } from "@/lib/award-certificate-set";
import type { Employee } from "@/lib/types";
import { saeConfig } from "./SalesAdminEval";

// Award certificates (phase 101), for HR and Upper Management. HR prepares
// the list of awards and winners; the HR Manager and the Vice Chairperson
// each review it and sign it once; every certificate then prints with both
// e-signatures. A card's "Certificate" button prints that award alone — signed
// when it's in a set both have signed.

const certName = (e: Employee) => `${e.firstName}${e.middleName?.trim() ? ` ${e.middleName.trim().charAt(0).toUpperCase()}.` : ""} ${e.lastName}`;
// A set signed by the HR Manager alone (phase 104) has no second signatory.
const solo = (s: AwardSet) => !s.vcId && !s.vcName;
const fullySigned = (s: AwardSet) => !!s.hrSignedAt && (solo(s) || !!s.vcSignedAt);
const when = (x: string) => new Date(x).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "Asia/Manila" });

export function useAwardCertificates(period: string) {
  const { employees } = useHris();
  const cfg = saeConfig();
  const [sets, setSets] = useState<AwardSet[] | null>(null);
  const [viewer, setViewer] = useState<ViewerFile | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reload = useCallback(() => fetchAwardSets().then(setSets), []);
  useEffect(() => {
    reload();
  }, [reload]);

  // The signatories when no signed set applies: the HR Manager and the Vice Chairperson.
  const hrEmp = employees.find((e) => e.status === "active" && e.roles?.includes("hr_admin") && positionTitle(e.positionId) === "HR Manager");
  const vcEmp = employees.find((e) => e.id === cfg.vcId);

  // The second signatory's title: the Vice Chairperson's, or — when a set names
  // someone else (e.g. a Business Unit President) — that person's position.
  function secondTitle(set: AwardSet | null) {
    if (!set?.vcId || set.vcId === cfg.vcId) return cfg.vcTitle;
    const e = employees.find((x) => x.id === set.vcId);
    const t = e ? positionTitle(e.positionId) : "—";
    return t === "—" ? cfg.vcTitle : t;
  }

  async function show(certs: Certificate[], set: AwardSet | null, name: string) {
    setBusy(true);
    setError(null);
    try {
      const sig = set ? await awardSetSignatures(set) : { hr: null, vc: null };
      const bytes = await buildCertificatesPdf(certs, {
        ...(await loadCertificateAssets()),
        signatories: [
          { name: set?.hrName ?? (hrEmp ? certName(hrEmp) : "HR Manager"), title: "HR Manager", signature: sig.hr },
          ...(set && solo(set) ? [] : [{ name: set?.vcName ?? (vcEmp ? certName(vcEmp) : cfg.vcTitle), title: secondTitle(set), signature: sig.vc }]),
        ],
      });
      setViewer({ url: URL.createObjectURL(new Blob([bytes as BlobPart], { type: "application/pdf" })), name, kind: "pdf" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't make the certificate.");
    } finally {
      setBusy(false);
    }
  }

  // One award card's certificate(s): signed when a set both signed has it.
  function certificateFor(entry: AwardEntry) {
    const signed = (sets ?? []).find((s) => fullySigned(s) && entry.winners.every((w) => s.awards.some((a) => a.award === entry.award && a.employeeId === w.employeeId)));
    const certs = entry.winners.map((w) => {
      const i = signed ? signed.awards.findIndex((a) => a.award === entry.award && a.employeeId === w.employeeId) : -1;
      return { name: w.name, award: entry.award, period: signed?.period ?? period, detail: w.detail, wording: w.wording, verify: signed && i >= 0 ? certificateVerify(signed, i + 1) : undefined };
    });
    show(certs, signed ?? null, `${certificateTitle(entry.award)} certificate${certs.length > 1 ? "s" : ""}.pdf`);
  }

  const viewerEl = viewer && <FileViewer file={viewer} onClose={() => (URL.revokeObjectURL(viewer.url), setViewer(null))} />;
  return { sets, reload, certificateFor, show, secondTitle, busy, error, viewerEl };
}

export function AwardCertificatesPanel({ entries, period, defaultTitle, certs }: { entries: AwardEntry[]; period: string; defaultTitle: string; certs: ReturnType<typeof useAwardCertificates> }) {
  const { currentUser, currentEmployee, employees } = useHris();
  const cfg = saeConfig();
  // Per set: the branch and the department to print ("" = all).
  const [branchOf, setBranchOf] = useState<Record<string, string>>({});
  const [deptOf, setDeptOf] = useState<Record<string, string>>({});
  const isHr = !!currentUser?.roles.includes("hr_admin");
  const me = currentEmployee?.id;
  const [preparing, setPreparing] = useState(false);
  const [signing, setSigning] = useState<AwardSet | null>(null);
  const [deleting, setDeleting] = useState<AwardSet | null>(null);
  const { sets, reload, show, secondTitle, busy, error } = certs;
  if (sets === null) return null; // not allowed, or the update isn't run yet

  const status = (signedAt: string | null, who: string | null, role: string) => (
    <span className={`inline-flex items-center gap-1 ${signedAt ? "text-[var(--status-good)]" : "text-amber-500"}`}>
      {signedAt ? <CheckCircle2 size={12} /> : <Clock size={12} />} {who ?? role}: {signedAt ? `signed ${when(signedAt)}` : "to review & sign"}
    </span>
  );

  return (
    <div className="mb-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--gridline)]/10 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2 text-sm font-medium text-[var(--text-primary)]">
        <ScrollText size={16} className="text-[var(--series-1)]" /> Award certificates
        <span className="text-xs font-normal text-[var(--text-muted)]">— reviewed and signed once by the HR Manager and the {cfg.vcTitle}</span>
        {isHr && (
          <button onClick={() => setPreparing(true)} disabled={!entries.length} className="ml-auto flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-xs font-medium text-[var(--on-accent)] disabled:opacity-40">
            <Signature size={13} /> Prepare certificates for signing
          </button>
        )}
      </div>
      {!sets.length && <div className="text-xs text-[var(--text-muted)]">{isHr ? "None yet. Prepare the certificates when the awards are final; then you and the " + cfg.vcTitle + " review and sign them once." : "None prepared yet."}</div>}
      <div className="space-y-2">
        {sets.map((s) => {
          const mine = (me === s.hrId && !s.hrSignedAt) || (me === s.vcId && !s.vcSignedAt);
          // Print per branch and/or department: each certificate keeps its number
          // in the set, so its QR still verifies.
          const empOf = (employeeId: string) => employees.find((e) => e.id === employeeId);
          const branchIdOf = (employeeId: string) => empOf(employeeId)?.branchId ?? "";
          const deptIdOf = (employeeId: string) => empOf(employeeId)?.departmentId ?? "";
          const label = (name: (id: string) => string, none: string) => (id: string) => {
            const n = id ? name(id) : "";
            return n && n !== "—" ? n : id || none;
          };
          const branchLabel = label(branchName, "No branch");
          const deptLabel = label(departmentName, "No department");
          const chosen = branchOf[s.id] ?? "";
          const chosenDept = deptOf[s.id] ?? "";
          const options = (idOf: (employeeId: string) => string, lbl: (id: string) => string, other: (employeeId: string) => boolean) => {
            const counts = new Map<string, number>();
            for (const a of s.awards) if (other(a.employeeId)) counts.set(idOf(a.employeeId), (counts.get(idOf(a.employeeId)) ?? 0) + 1);
            return [...counts.entries()].sort((x, y) => lbl(x[0]).localeCompare(lbl(y[0])));
          };
          // Each list counts within the other filter's choice.
          const branchOptions = options(branchIdOf, branchLabel, (id) => !chosenDept || deptIdOf(id) === chosenDept);
          const deptOptions = options(deptIdOf, deptLabel, (id) => !chosen || branchIdOf(id) === chosen);
          const picked = s.awards.map((a, i) => ({ a, n: i + 1 })).filter(({ a }) => (!chosen || branchIdOf(a.employeeId) === chosen) && (!chosenDept || deptIdOf(a.employeeId) === chosenDept));
          const what = [chosen && branchLabel(chosen), chosenDept && deptLabel(chosenDept)].filter(Boolean).join(" - ");
          const allDepts = new Set(s.awards.map((a) => deptIdOf(a.employeeId))).size;
          const allBranches = new Set(s.awards.map((a) => branchIdOf(a.employeeId))).size;
          const sel = "rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-1.5 text-[var(--text-secondary)]";
          return (
            <div key={s.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border px-3 py-2 text-xs ${mine ? "border-amber-400/60 bg-amber-400/10" : "border-[var(--border-hairline)] bg-[var(--surface-1)]"}`}>
              <div className="min-w-0">
                <div className="text-sm font-medium text-[var(--text-primary)]">{s.title}</div>
                <div className="text-[var(--text-muted)]">
                  {s.awards.length} certificate{s.awards.length === 1 ? "" : "s"} · prepared {when(s.createdAt)}
                </div>
              </div>
              <div className="flex flex-col">
                {status(s.hrSignedAt, s.hrName, "HR Manager")}
                {!solo(s) && status(s.vcSignedAt, s.vcName, secondTitle(s))}
              </div>
              <div className="ml-auto flex flex-wrap gap-2">
                {mine && (
                  <button onClick={() => setSigning(s)} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 font-medium text-[var(--on-accent)]">
                    <Signature size={13} /> Review &amp; sign
                  </button>
                )}
                {allBranches > 1 && (
                  <select value={chosen} onChange={(e) => setBranchOf((m) => ({ ...m, [s.id]: e.target.value }))} className={sel} aria-label="Branch to print">
                    <option value="">All branches</option>
                    {branchOptions.map(([id, n]) => (
                      <option key={id || "none"} value={id}>
                        {branchLabel(id)} ({n})
                      </option>
                    ))}
                  </select>
                )}
                {allDepts > 1 && (
                  <select value={chosenDept} onChange={(e) => setDeptOf((m) => ({ ...m, [s.id]: e.target.value }))} className={sel} aria-label="Department to print">
                    <option value="">All departments</option>
                    {deptOptions.map(([id, n]) => (
                      <option key={id || "none"} value={id}>
                        {deptLabel(id)} ({n})
                      </option>
                    ))}
                  </select>
                )}
                <button
                  onClick={() => show(picked.map(({ a, n }) => ({ name: a.name, award: a.award, period: s.period, detail: a.detail, wording: a.wording, verify: certificateVerify(s, n) })), s, `${s.title}${what ? ` - ${what}` : ""} - certificates.pdf`)}
                  disabled={busy || !picked.length}
                  className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--gridline)]/40 disabled:opacity-40"
                  title={fullySigned(s) ? "All certificates, signed" : "All certificates — the signatures not given yet are left blank"}
                >
                  {busy ? <Loader2 size={13} className="animate-spin" /> : <Download size={13} />} {what ? `${what}: ${picked.length} certificate${picked.length === 1 ? "" : "s"}` : "All certificates"} (PDF)
                </button>
                {isHr && (
                  <button onClick={() => setDeleting(s)} className="rounded-lg p-1.5 text-[var(--text-muted)] hover:text-[var(--status-critical)]" aria-label="Delete">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {error && <div className="mt-2 text-xs text-[var(--status-critical)]">{error}</div>}
      {preparing && <PrepareModal entries={entries} sets={sets} period={period} defaultTitle={defaultTitle} onClose={() => setPreparing(false)} onDone={reload} />}
      {signing && <SignModal set={signing} onClose={() => setSigning(null)} onDone={reload} />}
      {deleting && (
        <Modal open onClose={() => setDeleting(null)} title="Delete these certificates?">
          <p className="mb-4 text-sm text-[var(--text-secondary)]">
            &ldquo;{deleting.title}&rdquo; and its signatures will be deleted. You can prepare a corrected list after; it needs to be signed again.
          </p>
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleting(null)} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
              Cancel
            </button>
            <button onClick={() => deleteAwardSet(deleting).then(reload).finally(() => setDeleting(null))} className="flex items-center gap-1.5 rounded-lg bg-[var(--status-critical)] px-3 py-1.5 text-sm font-medium text-white">
              <Trash2 size={14} /> Delete
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}

function PrepareModal({ entries, sets, period, defaultTitle, onClose, onDone }: { entries: AwardEntry[]; sets: AwardSet[]; period: string; defaultTitle: string; onClose: () => void; onDone: () => void }) {
  const { employees, currentEmployee } = useHris();
  const cfg = saeConfig();
  // The second signatory: the Vice Chairperson by default, or another member
  // of Upper Management (e.g. a Business Unit President).
  const signers = employees
    .filter((e) => e.status === "active" && e.id !== currentEmployee?.id && (e.id === cfg.vcId || e.roles?.includes("upper_management")))
    .sort((a, b) => (a.id === cfg.vcId ? -1 : b.id === cfg.vcId ? 1 : certName(a).localeCompare(certName(b))));
  const [vcId, setVcId] = useState(cfg.vcId);
  const vc = employees.find((e) => e.id === vcId);
  const vcTitle = !vcId ? "" : vcId === cfg.vcId ? cfg.vcTitle : vc ? positionTitle(vc.positionId) : cfg.vcTitle;
  const all: AwardSetItem[] = entries.flatMap((x) => x.winners.map((w) => ({ award: x.award, ...w })));
  const key = (a: AwardSetItem) => `${a.award}|${a.employeeId}`;
  // Certificates already in a prepared set start unticked, so a new set holds only the new ones.
  const prepared = new Set(sets.flatMap((s) => s.awards.map((a) => `${a.award}|${a.employeeId}`)));
  const [off, setOff] = useState<Set<string>>(() => new Set(all.map(key).filter((k) => prepared.has(k))));
  const [title, setTitle] = useState(defaultTitle);
  const [per, setPer] = useState(period);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const chosen = all.filter((a) => !off.has(key(a)));

  async function create() {
    setBusy(true);
    setError(null);
    try {
      await createAwardSet({ title: title.trim(), period: per.trim(), awards: chosen, vcId });
      onDone();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't prepare the certificates.");
    } finally {
      setBusy(false);
    }
  }

  const inp = "w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-3 py-2 text-sm";
  return (
    <Modal open wide onClose={() => !busy && onClose()} title="Prepare award certificates for signing">
      <div className="space-y-3 text-sm">
        <p className="text-xs text-[var(--text-secondary)]">
          The certificates below are frozen as one list.{" "}
          {vcId ? (
            <>
              You and {vc ? certName(vc) : `the ${vcTitle}`} ({vcTitle}) each review the list and sign it once; then every certificate prints with both e-signatures.
            </>
          ) : (
            <>You review the list and sign it once; every certificate prints with your e-signature only.</>
          )} Untick any you don&rsquo;t want to give.
          {prepared.size > 0 && <> Certificates already in a prepared set start unticked (marked &ldquo;already prepared&rdquo;).</>}
        </p>
        <div>
          <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Second signatory</label>
          <select value={vcId} onChange={(e) => setVcId(e.target.value)} className={inp}>
            <option value="">None — HR Manager only</option>
            {signers.map((e) => (
              <option key={e.id} value={e.id}>
                {certName(e)} — {e.id === cfg.vcId ? cfg.vcTitle : positionTitle(e.positionId)}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">Title</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={150} className={inp} />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">On the certificates: &ldquo;for …&rdquo;</label>
            <input value={per} onChange={(e) => setPer(e.target.value)} maxLength={60} placeholder="e.g. 2026" className={inp} />
          </div>
        </div>
        <div className="max-h-[50vh] overflow-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[var(--surface-1)] text-left text-[var(--text-muted)]">
              <tr className="border-b border-[var(--border-hairline)]">
                <th className="px-2 py-2" />
                <th className="px-2 py-2 font-medium">Award</th>
                <th className="px-2 py-2 font-medium">Awardee</th>
                <th className="px-2 py-2 font-medium">Basis</th>
              </tr>
            </thead>
            <tbody>
              {all.map((a) => (
                <tr key={key(a)} className={`border-b border-[var(--gridline)] last:border-0 ${off.has(key(a)) ? "opacity-50" : ""}`}>
                  <td className="px-2 py-1.5">
                    <input
                      type="checkbox"
                      checked={!off.has(key(a))}
                      onChange={(e) =>
                        setOff((cur) => {
                          const n = new Set(cur);
                          if (e.target.checked) n.delete(key(a));
                          else n.add(key(a));
                          return n;
                        })
                      }
                      aria-label={`Include ${a.name}, ${a.award}`}
                    />
                  </td>
                  <td className="px-2 py-1.5 font-medium text-[var(--text-primary)]">{certificateTitle(a.award)}</td>
                  <td className="px-2 py-1.5">{properName(a.name)}</td>
                  <td className="px-2 py-1.5 text-[var(--text-muted)]">
                    {a.detail ?? a.description ?? ""}
                    {prepared.has(key(a)) && <span className="ml-1.5 rounded-full bg-[var(--gridline)] px-1.5 py-px text-[10px] text-[var(--text-muted)]">already prepared</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {error && <div className="text-xs text-[var(--status-critical)]">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
            Cancel
          </button>
          <button onClick={create} disabled={busy || !chosen.length || !title.trim() || !per.trim()} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <ScrollText size={15} />} Prepare {chosen.length} certificate{chosen.length === 1 ? "" : "s"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function SignModal({ set, onClose, onDone }: { set: AwardSet; onClose: () => void; onDone: () => void }) {
  const { currentEmployee } = useHris();
  const [hasSignature, setHasSignature] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function sign() {
    if (!currentEmployee) return;
    setBusy(true);
    setError(null);
    try {
      await signAwardSet(set, currentEmployee.id);
      onDone();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't sign.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open wide onClose={() => !busy && onClose()} title={`Review & sign — ${set.title}`}>
      <div className="space-y-3 text-sm">
        <p className="text-xs text-[var(--text-secondary)]">
          Review the {set.awards.length} certificates. Signing once puts your e-signature on all of them.
        </p>
        <div className="max-h-[50vh] overflow-auto rounded-lg border border-[var(--border-hairline)]">
          <table className="w-full text-xs">
            <thead className="sticky top-0 bg-[var(--surface-1)] text-left text-[var(--text-muted)]">
              <tr className="border-b border-[var(--border-hairline)]">
                <th className="px-2 py-2 font-medium">Award</th>
                <th className="px-2 py-2 font-medium">Awardee</th>
                <th className="px-2 py-2 font-medium">Basis</th>
              </tr>
            </thead>
            <tbody>
              {set.awards.map((a, i) => (
                <tr key={i} className="border-b border-[var(--gridline)] last:border-0">
                  <td className="px-2 py-1.5 font-medium text-[var(--text-primary)]">{certificateTitle(a.award)}</td>
                  <td className="px-2 py-1.5">{properName(a.name)}</td>
                  <td className="px-2 py-1.5 text-[var(--text-muted)]">{a.detail ?? a.description ?? ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <MySignature onChange={setHasSignature} />
        {error && <div className="text-xs text-[var(--status-critical)]">{error}</div>}
        <div className="flex justify-end gap-2">
          <button onClick={onClose} disabled={busy} className="rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)]">
            Cancel
          </button>
          <button onClick={sign} disabled={busy || !hasSignature} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Signature size={15} />} Sign all {set.awards.length} certificates
          </button>
        </div>
      </div>
    </Modal>
  );
}
