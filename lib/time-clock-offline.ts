import { getSupabaseClient } from "./supabase/client";
import { distanceM, punch, SELFIE_BUCKET, type OfficePin, type Punch, type PunchKind, type PunchStatus } from "./time-clock";

// Time Clock Stage 2 (supabase/migrate_phase113_time_clock_offline.sql): with
// no signal, a clock-in is kept on the phone (IndexedDB: selfie, GPS, time)
// and sent when the phone is back online. The phone also keeps:
//   * the employee's clock profile (name, branch, office pin), so /clock opens
//     and checks the 100 m geofence offline, and
//   * how far its clock is from the server's, so offline clock-ins are kept on
//     server time.

export interface ClockProfile {
  employeeId: string;
  name: string;
  branchName: string;
  pin: OfficePin | null;
  savedAt: string;
}

export interface QueuedPunch {
  clientId: string;
  employeeId: string;
  kind: PunchKind;
  punchedAt: string; // server time (phone time corrected by the last known offset)
  deviceAt: string; // the phone's own time
  lat: number;
  lng: number;
  accuracy: number;
  selfie: Blob;
  lastError?: string;
}

const PROFILE_KEY = "lsm-hris.time-clock.profile";
const OFFSET_KEY = "lsm-hris.time-clock.offset-ms";

export function loadProfile(): ClockProfile | null {
  try {
    const raw = window.localStorage.getItem(PROFILE_KEY);
    return raw ? (JSON.parse(raw) as ClockProfile) : null;
  } catch {
    return null;
  }
}
export function saveProfile(p: ClockProfile) {
  try {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  } catch {
    // storage unavailable: the clock still works online
  }
}

// Server time − phone time, from the last time the phone was online.
function clockOffsetMs(): number {
  try {
    return Number(window.localStorage.getItem(OFFSET_KEY) ?? 0) || 0;
  } catch {
    return 0;
  }
}
export async function refreshClockOffset(): Promise<void> {
  const before = Date.now();
  const { data, error } = await (getSupabaseClient() as unknown as { rpc: (fn: string) => PromiseLike<{ data: unknown; error: unknown }> }).rpc("time_clock_now");
  if (error || !data) return;
  const after = Date.now();
  const offset = new Date(String(data)).getTime() - (before + after) / 2;
  try {
    window.localStorage.setItem(OFFSET_KEY, String(Math.round(offset)));
  } catch {
    // ignore
  }
}

// ---- IndexedDB queue ---------------------------------------------------------

const DB = "lsm-hris-time-clock";
const STORE = "punches";
function db(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "clientId" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Couldn't open the phone's storage."));
  });
}
async function tx<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const r = run(t.objectStore(STORE));
    t.oncomplete = () => resolve(r.result);
    t.onerror = () => reject(t.error ?? new Error("Couldn't save on the phone."));
  });
}
export const queuedPunches = async (): Promise<QueuedPunch[]> => ((await tx("readonly", (s) => s.getAll())) as QueuedPunch[]).sort((a, b) => a.punchedAt.localeCompare(b.punchedAt));
const putQueued = (p: QueuedPunch) => tx("readwrite", (s) => s.put(p));
const dropQueued = (id: string) => tx("readwrite", (s) => s.delete(id));

// ---- Clocking in -----------------------------------------------------------

// No signal (or the request never reached the server).
export const isNetworkError = (e: unknown) => {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  return (typeof navigator !== "undefined" && !navigator.onLine) || /failed to fetch|networkerror|network request failed|load failed|fetch failed|timed? ?out/i.test(msg);
};

export type ClockResult = { saved: "server"; punch: Punch } | { saved: "phone"; queued: QueuedPunch; status: PunchStatus; distanceM: number | null };

// Status the server would give, worked out on the phone (for offline clock-ins).
export function localStatus(pin: OfficePin | null, pos: { lat: number; lng: number; accuracy: number }): { status: PunchStatus; distanceM: number | null } {
  if (!pin || pin.lat == null || pin.lng == null) return { status: "no_pin", distanceM: null };
  const d = distanceM(pos, { lat: pin.lat, lng: pin.lng });
  return { status: d <= pin.radiusM ? "inside" : d - pos.accuracy <= pin.radiusM ? "low_accuracy" : "outside", distanceM: d };
}

// Online: straight to the server (server time). No signal: kept on the phone.
export async function clock(profile: ClockProfile, kind: PunchKind, selfie: Blob, pos: { lat: number; lng: number; accuracy: number }): Promise<ClockResult> {
  const now = Date.now();
  if (navigator.onLine) {
    try {
      return { saved: "server", punch: await punch(profile.employeeId, kind, selfie, pos) };
    } catch (e) {
      if (!isNetworkError(e)) throw e;
    }
  }
  const queued: QueuedPunch = {
    clientId: crypto.randomUUID(),
    employeeId: profile.employeeId,
    kind,
    punchedAt: new Date(now + clockOffsetMs()).toISOString(),
    deviceAt: new Date(now).toISOString(),
    lat: pos.lat,
    lng: pos.lng,
    accuracy: pos.accuracy,
    selfie,
  };
  await putQueued(queued);
  return { saved: "phone", queued, ...localStatus(profile.pin, pos) };
}

// Send what's waiting on the phone (only the signed-in employee's). Returns
// how many were sent and how many are left.
let syncing: Promise<{ sent: number; left: number }> | null = null;
export function syncQueued(employeeId: string): Promise<{ sent: number; left: number }> {
  syncing ??= (async () => {
    let sent = 0;
    const all = await queuedPunches();
    for (const q of all.filter((x) => x.employeeId === employeeId)) {
      try {
        const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date(q.punchedAt));
        const path = `${employeeId}/${day}/${q.clientId}.jpg`;
        const up = await getSupabaseClient().storage.from(SELFIE_BUCKET).upload(path, q.selfie, { contentType: "image/jpeg", upsert: true });
        if (up.error && !/exists|duplicate/i.test(up.error.message)) throw new Error(up.error.message);
        const { error } = await (getSupabaseClient() as unknown as { rpc: (fn: string, a: Record<string, unknown>) => PromiseLike<{ error: { message: string } | null }> }).rpc(
          "time_clock_punch_offline",
          {
            p_client_id: q.clientId,
            p_kind: q.kind,
            p_lat: q.lat,
            p_lng: q.lng,
            p_accuracy: Math.round(q.accuracy),
            p_selfie_path: path,
            p_punched_at: q.punchedAt,
            p_device_at: q.deviceAt,
            p_device_now: new Date().toISOString(),
          },
        );
        if (error) throw new Error(error.message);
        await dropQueued(q.clientId);
        sent++;
      } catch (e) {
        if (isNetworkError(e)) break; // still offline: try again later
        // A real refusal (e.g. older than 7 days): keep it, with the reason, for HR.
        await putQueued({ ...q, lastError: e instanceof Error ? e.message : String(e) });
      }
    }
    const left = (await queuedPunches()).filter((x) => x.employeeId === employeeId).length;
    return { sent, left };
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}
