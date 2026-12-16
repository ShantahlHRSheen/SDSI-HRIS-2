"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { CloudOff, Loader2, MapPinCheck } from "lucide-react";
import { currentCompany } from "@/lib/companies";
import { getSupabaseClient } from "@/lib/supabase/client";
import { todayInManila } from "@/lib/leave-policy";
import { ClockCard } from "@/components/time-clock/ClockCard";
import { fetchOfficePins, fetchPunches, timeClockBranches, type Punch } from "@/lib/time-clock";
import { loadProfile, refreshClockOffset, saveProfile, type ClockProfile } from "@/lib/time-clock-offline";

// The Time Clock on its own (Stage 2): opens without internet once it has
// been opened online (public/sw.js keeps a copy), using the clock profile the
// phone saved. Add it to the Home Screen.
export default function ClockPage() {
  const [profile, setProfile] = useState<ClockProfile | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "signin" | "notpilot" | "first">("loading");
  const [today, setToday] = useState<Punch[]>([]);
  const [online, setOnline] = useState(true);

  const load = useCallback(async () => {
    const cached = loadProfile();
    if (cached) {
      setProfile(cached);
      setState("ready");
    }
    if (!navigator.onLine) {
      if (!cached) setState("first");
      return;
    }
    try {
      const { data: auth } = await getSupabaseClient().auth.getSession();
      const uid = auth.session?.user.id;
      if (!uid) {
        if (!cached) setState("signin");
        return;
      }
      const { data: emp } = await getSupabaseClient().from("employees").select("id, first_name, last_name, branch_id").eq("user_id", uid).maybeSingle();
      if (!emp) return setState(cached ? "ready" : "signin");
      if (!emp.branch_id || !timeClockBranches().includes(emp.branch_id)) return setState("notpilot");
      const [{ data: br }, pins] = await Promise.all([getSupabaseClient().from("branches").select("name").eq("id", emp.branch_id).maybeSingle(), fetchOfficePins()]);
      const fresh: ClockProfile = {
        employeeId: emp.id,
        name: `${emp.first_name} ${emp.last_name}`,
        branchName: br?.name ?? "Your",
        pin: pins.find((p) => p.branchId === emp.branch_id) ?? null,
        savedAt: new Date().toISOString(),
      };
      saveProfile(fresh);
      setProfile(fresh);
      setState("ready");
      refreshClockOffset();
      const d = todayInManila();
      setToday(await fetchPunches(d, d, emp.id));
    } catch {
      if (!cached) setState("first");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads from the phone, then the server
    load();
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      // Keep this page and the files it loaded for opening offline.
      navigator.serviceWorker.ready
        .then((reg) => {
          const files = performance.getEntriesByType("resource").map((e) => e.name);
          reg.active?.postMessage({ cache: ["/clock", ...files] });
        })
        .catch(() => undefined);
    }
    const on = () => setOnline(navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, [load]);

  const company = currentCompany();
  return (
    <div className="mx-auto w-full max-w-md px-4 py-5">
      <div className="mb-4 flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element -- small static logo */}
        <img src={company.logo} alt="" className="h-8 w-8 rounded-full object-contain" />
        <div className="flex-1 leading-tight">
          <div className="text-sm font-semibold text-[var(--text-primary)]">Time Clock</div>
          <div className="text-[11px] text-[var(--text-muted)]">{profile ? profile.name : company.name}</div>
        </div>
        {!online && (
          <span className="flex items-center gap-1 text-xs text-[var(--status-warning)]">
            <CloudOff size={13} /> Offline
          </span>
        )}
      </div>

      {state === "loading" && (
        <div className="flex items-center justify-center py-16 text-sm text-[var(--text-muted)]">
          <Loader2 size={16} className="mr-2 animate-spin" /> Loading…
        </div>
      )}
      {state === "ready" && profile && <ClockCard profile={profile} today={today} onPunched={load} />}
      {state === "signin" && (
        <Notice title="Sign in first">
          Sign in to the HRIS on this phone, then open the Time Clock again.{" "}
          <Link href="/login?next=/clock" className="text-[var(--series-1)] underline">
            Sign in
          </Link>
        </Notice>
      )}
      {state === "notpilot" && <Notice title="Not on for your branch yet">The Time Clock is being tried at Cabanatuan first. Keep using the biometric machine for now.</Notice>}
      {state === "first" && <Notice title="Open this once with internet">The Time Clock needs to be opened once while online and signed in. After that it works even with no signal.</Notice>}

      <p className="mt-6 text-center text-xs text-[var(--text-muted)]">
        Tip: add this page to your Home Screen so it opens like an app — even with no signal.{" "}
        <Link href="/time-clock" className="underline">
          Open the HRIS
        </Link>
      </p>
    </div>
  );
}

function Notice({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] p-6 text-center">
      <MapPinCheck size={28} className="mx-auto mb-2 text-[var(--text-muted)]" />
      <div className="mb-1 text-sm font-semibold text-[var(--text-primary)]">{title}</div>
      <div className="text-sm text-[var(--text-secondary)]">{children}</div>
    </div>
  );
}
