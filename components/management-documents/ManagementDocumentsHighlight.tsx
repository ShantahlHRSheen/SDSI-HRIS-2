"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileSignature, TrendingUp } from "lucide-react";
import { useHris } from "@/lib/store";
import { fetchManagementDocuments, managementDocumentsOn, mdMyStep, STEP_LABEL, type ManagementDocument } from "@/lib/management-documents";

const peso = (n: number) => `₱${(Number(n) || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function statusLine(d: ManagementDocument): string {
  if (d.status === "hr") return "With HR — not sent yet";
  if (d.status === "check") return `Waiting for ${d.checkName ?? "the checker"} to check`;
  if (d.status === "approve") return `Checked · waiting for ${d.approveName ?? "the approver"} to approve`;
  return `Approved by ${d.approveName ?? "management"}`;
}

// Executive Dashboard: the Management Documents upper management can see
// (the database shows them only once HR sends them), e.g. a salary increase.
export function ManagementDocumentsHighlight() {
  const { currentUser, currentEmployee, isRealAccount } = useHris();
  const roles = currentUser?.roles ?? [];
  const isHr = roles.includes("hr_admin");
  const on = isRealAccount && managementDocumentsOn() && (isHr || roles.includes("upper_management") || roles.includes("cfo"));
  const [docs, setDocs] = useState<ManagementDocument[]>([]);

  useEffect(() => {
    if (!on) return;
    let live = true;
    fetchManagementDocuments().then(
      (list) => live && setDocs(list.slice(0, 3)),
      () => live && setDocs([]),
    );
    return () => {
      live = false;
    };
  }, [on]);

  if (!on || !docs.length) return null;
  return (
    <section className="mt-4 space-y-3">
      {docs.map((d) => {
        const s = d.data.summary;
        const step = mdMyStep(d, currentEmployee?.id, isHr);
        return (
          <div key={d.id} className="rounded-xl border-2 border-[var(--series-1)]/50 bg-[var(--surface-1)] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-medium tracking-wide text-[var(--series-1)] uppercase">
                  <TrendingUp size={14} /> Salary increase · for management
                </div>
                <div className="mt-1 text-base font-semibold text-[var(--text-primary)]">{d.title}</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  {d.data.wageOrder} · {s.employees} employees · {statusLine(d)}
                </div>
              </div>
              <Link href="/management-documents" className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-2 text-sm font-medium text-[var(--on-accent)]">
                <FileSignature size={15} /> {step ? (step === "prepare" ? "Sign & send" : `Review & sign (${STEP_LABEL[step]})`) : "View computation"}
              </Link>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                { label: "Increase in monthly salary", value: s.salaryIncrease },
                { label: "Increase in ER share a month", value: s.erIncrease },
                { label: "Overall increase a month", value: s.overallIncrease },
                { label: "Overall increase a year", value: s.overallIncrease * 12 },
              ].map((k) => (
                <div key={k.label} className="rounded-lg bg-[var(--gridline)]/25 px-3 py-2">
                  <div className="text-xs text-[var(--text-muted)]">{k.label}</div>
                  <div className="text-base font-semibold text-[var(--text-primary)] tabular-nums">{peso(k.value)}</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
