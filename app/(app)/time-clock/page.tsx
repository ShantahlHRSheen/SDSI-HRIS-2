"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MapPinCheck } from "lucide-react";
import { useHris } from "@/lib/store";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ClockCard } from "@/components/time-clock/ClockCard";
import { OfficePins } from "@/components/time-clock/OfficePins";
import { PunchLog } from "@/components/time-clock/PunchLog";
import { todayInManila } from "@/lib/leave-policy";
import { fetchOfficePins, fetchPunches, timeClockBranches, timeClockFor, type OfficePin, type Punch } from "@/lib/time-clock";
import { saveProfile, type ClockProfile } from "@/lib/time-clock-offline";

// Time Clock (phase 112, Stage 1): employees of the pilot branches clock in
// and out with a live selfie and their phone's location (a 100 m geofence
// around the office). HR sets the office pins and reviews flagged punches;
// management can view.
export default function TimeClockPage() {
  const { currentUser, currentEmployee, employees, branches, isRealAccount } = useHris();
  const roles = currentUser?.roles ?? [];
  const isHr = roles.includes("hr_admin");
  const canView = isHr || roles.includes("upper_management");
  const me = currentEmployee?.id;
  const myBranch = currentEmployee?.branchId ?? null;
  const canClock = !!me && isPilotBranch(myBranch);
  const today = todayInManila();

  const [pins, setPins] = useState<OfficePin[]>([]);
  const [mine, setMine] = useState<Punch[]>([]);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(today);
  const [log, setLog] = useState<Punch[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    if (!isRealAccount) return;
    Promise.all([fetchOfficePins(), canClock && me ? fetchPunches(today, today, me) : Promise.resolve([]), canView ? fetchPunches(from, to) : Promise.resolve([])]).then(
      ([p, m, l]) => {
        setPins(p);
        setMine(m);
        setLog(l);
        setError(null);
      },
      (e: Error) => setError(e.message),
    );
  }, [isRealAccount, canClock, me, today, canView, from, to]);
  useEffect(() => load(), [load]);

  // The phone keeps this employee's clock profile for clocking in offline (/clock).
  const myPin = pins.find((p) => p.branchId === myBranch) ?? null;
  const profile: ClockProfile | null =
    canClock && me
      ? {
          employeeId: me,
          name: currentEmployee ? `${currentEmployee.firstName} ${currentEmployee.lastName}` : "",
          branchName: branches.find((b) => b.id === myBranch)?.name ?? "Your",
          pin: myPin,
          savedAt: "",
        }
      : null;
  const profileKey = profile && pins.length ? JSON.stringify(profile) : "";
  useEffect(() => {
    if (profileKey) saveProfile({ ...(JSON.parse(profileKey) as ClockProfile), savedAt: new Date().toISOString() });
  }, [profileKey]);

  if (!isRealAccount) {
    return (
      <div>
        <PageHeader title="Time Clock" subtitle="Clock in and out on your phone." />
        <EmptyState icon={MapPinCheck} title="Not available in the demo" description="Sign in with your employee account." />
      </div>
    );
  }
  if (!timeClockFor(roles, myBranch)) {
    return (
      <div>
        <PageHeader title="Time Clock" subtitle="Clock in and out on your phone." />
        <EmptyState icon={MapPinCheck} title="Not on for your branch yet" description="The Time Clock is being tried at Cabanatuan first. Keep using the biometric machine for now." />
      </div>
    );
  }

  const pilot = timeClockBranches();
  const pilotBranches = branches.filter((b) => pilot.includes(b.id));
  const inPilot = new Set(employees.filter((e) => e.branchId && pilot.includes(e.branchId)).map((e) => e.id));

  return (
    <div>
      <PageHeader title="Time Clock" subtitle="Clock in and out with a selfie, within 100 m of your office. The time is the server's, not your phone's." />
      {error && <div className="mb-4 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}

      {canClock && profile && (
        <>
          <ClockCard profile={profile} today={mine} onPunched={load} />
          <p className="-mt-2 mb-4 text-xs text-[var(--text-muted)]">
            No signal at the office? Clock-ins are saved on your phone and sent later. To open the Time Clock with no signal, use{" "}
            <Link href="/clock" className="text-[var(--series-1)] underline">
              the Time Clock app page
            </Link>{" "}
            and add it to your Home Screen.
          </p>
        </>
      )}

      {canView && (
        <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm font-medium text-[var(--text-primary)]">Clock-ins</div>
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value || today)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-1.5" />
              to
              <input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value || today)} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-1.5" />
            </div>
          </div>
          <PunchLog punches={log.filter((p) => inPilot.has(p.employeeId) || p.employeeId === me)} employees={employees} canReview={isHr} reviewer={currentUser?.name ?? ""} onChanged={load} />
        </div>
      )}

      {isHr && (
        <div className="mb-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-4">
          <div className="mb-1 text-sm font-medium text-[var(--text-primary)]">Office locations</div>
          <p className="mb-3 text-xs text-[var(--text-muted)]">
            Set the pin standing at the office entrance with your phone (&ldquo;Use my location&rdquo;), or paste a Google Maps link. Employees can clock in within the radius; outside it, the
            clock-in is still saved but flagged here.
          </p>
          <OfficePins branches={pilotBranches} pins={pins} onSaved={load} />
        </div>
      )}
    </div>
  );
}

const isPilotBranch = (branchId: string | null) => !!branchId && timeClockBranches().includes(branchId);
