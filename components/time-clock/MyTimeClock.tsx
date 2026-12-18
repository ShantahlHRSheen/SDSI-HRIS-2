"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MapPinCheck } from "lucide-react";
import { useHris } from "@/lib/store";
import { todayInManila } from "@/lib/leave-policy";
import { ClockCard } from "@/components/time-clock/ClockCard";
import { fetchOfficePins, fetchPunches, timeClockBranches, type OfficePin, type Punch } from "@/lib/time-clock";
import { saveProfile, type ClockProfile } from "@/lib/time-clock-offline";

// The signed-in employee's Clock in / Clock out (Time Clock branches only),
// for the Dashboard and the Time Clock page. Also keeps the phone's clock
// profile up to date for clocking in offline (/clock).
export function MyTimeClock({ heading = false, onPunched }: { heading?: boolean; onPunched?: () => void }) {
  const { currentEmployee, branches, isRealAccount } = useHris();
  const me = currentEmployee?.id;
  const myBranch = currentEmployee?.branchId ?? null;
  const on = isRealAccount && !!me && !!myBranch && timeClockBranches().includes(myBranch);
  const [pin, setPin] = useState<OfficePin | null | undefined>(undefined);
  const [today, setToday] = useState<Punch[]>([]);

  const load = useCallback(() => {
    if (!on || !me) return;
    const d = todayInManila();
    Promise.all([fetchOfficePins(), fetchPunches(d, d, me)]).then(
      ([pins, mine]) => {
        setPin(pins.find((p) => p.branchId === myBranch) ?? null);
        setToday(mine);
      },
      () => setPin((p) => (p === undefined ? null : p)),
    );
  }, [on, me, myBranch]);
  useEffect(() => load(), [load]);

  const profile: ClockProfile | null =
    on && me && pin !== undefined
      ? {
          employeeId: me,
          name: currentEmployee ? `${currentEmployee.firstName} ${currentEmployee.lastName}` : "",
          branchName: branches.find((b) => b.id === myBranch)?.name ?? "Your",
          pin,
          savedAt: "",
        }
      : null;
  const profileKey = profile ? JSON.stringify(profile) : "";
  useEffect(() => {
    if (profileKey) saveProfile({ ...(JSON.parse(profileKey) as ClockProfile), savedAt: new Date().toISOString() });
  }, [profileKey]);

  if (!profile) return null;
  return (
    <div>
      {heading && (
        <div className="mb-2 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-[var(--text-primary)]">
            <MapPinCheck size={16} className="text-[var(--series-1)]" /> Time Clock
          </div>
          <Link href="/time-clock" className="text-xs text-[var(--series-1)] hover:underline">
            My clock-ins
          </Link>
        </div>
      )}
      <ClockCard
        profile={profile}
        today={today}
        onPunched={() => {
          load();
          onPunched?.();
        }}
      />
    </div>
  );
}
