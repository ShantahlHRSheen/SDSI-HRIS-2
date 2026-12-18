import { getSupabaseClient } from "./supabase/client";
import { currentCompany } from "./companies";
import type { Role } from "./types";

// Time Clock (supabase/migrate_phase112_time_clock.sql): employees clock in
// and out on their phone with a live selfie and GPS, checked against their
// branch's office pin (a 100 m geofence by default). The server sets the
// time and the status; HR sets the pins and reviews flagged punches.

// Who sees the Time Clock: HR (and management, to review), and employees of
// the company's Time Clock branches (Cabanatuan first).
export function timeClockBranches(): string[] {
  return currentCompany().timeClockBranches ?? [];
}
export function timeClockFor(roles: Role[], branchId: string | undefined | null): boolean {
  const branches = timeClockBranches();
  if (!branches.length) return false;
  return roles.includes("hr_admin") || roles.includes("upper_management") || (!!branchId && branches.includes(branchId));
}

export type PunchKind = "in" | "out";
export type PunchStatus = "inside" | "outside" | "low_accuracy" | "no_pin";

export interface Punch {
  id: string;
  employeeId: string;
  branchId: string | null;
  kind: PunchKind;
  punchedAt: string;
  deviceAt: string | null;
  lat: number | null;
  lng: number | null;
  accuracyM: number | null;
  distanceM: number | null;
  status: PunchStatus;
  selfiePath: string | null;
  review: "approved" | "rejected" | null;
  reviewNote: string | null;
  reviewedBy: string | null;
  // Stage 2 (phase 113): saved on the phone with no signal, sent later.
  offline: boolean;
  syncedAt: string | null;
  clockDriftS: number | null; // phone clock − server clock when sent
}

export interface OfficePin {
  branchId: string;
  lat: number | null;
  lng: number | null;
  radiusM: number;
  shiftStart: string | null; // "08:00"
  shiftEnd: string | null;
}

export const SELFIE_BUCKET = "attendance-selfies";

export const STATUS_LABEL: Record<PunchStatus, string> = {
  inside: "At the office",
  outside: "Outside the office",
  low_accuracy: "Weak GPS",
  no_pin: "No office pin yet",
};

type Row = Record<string, unknown>;
// The typed client doesn't know these tables / functions.
const client = () =>
  getSupabaseClient() as unknown as {
    from: (t: string) => {
      select: (c: string) => Query;
      update: (v: Row) => Query;
    };
    rpc: (fn: string, args: Row) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
    storage: ReturnType<typeof getSupabaseClient>["storage"];
  };
type Query = PromiseLike<{ data: unknown; error: { message: string } | null }> & {
  eq: (c: string, v: unknown) => Query;
  gte: (c: string, v: unknown) => Query;
  lt: (c: string, v: unknown) => Query;
  order: (c: string, o?: { ascending: boolean }) => Query;
  limit: (n: number) => Query;
  select: (c?: string) => Query;
};

const notSetUp = (msg: string) => /attendance_punches|time_clock_punch|geo_lat|shift_start/.test(msg) && /exist|find|schema cache/i.test(msg);
const SETUP_MESSAGE = "The Time Clock isn't set up yet — ask HR to run the latest database update.";
const fail = (msg: string): never => {
  throw new Error(notSetUp(msg) ? SETUP_MESSAGE : msg);
};

const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
const toPunch = (r: Row): Punch => ({
  id: String(r.id),
  employeeId: String(r.employee_id),
  branchId: (r.branch_id as string | null) ?? null,
  kind: r.kind as PunchKind,
  punchedAt: String(r.punched_at),
  deviceAt: (r.device_at as string | null) ?? null,
  lat: num(r.lat),
  lng: num(r.lng),
  accuracyM: num(r.accuracy_m),
  distanceM: num(r.distance_m),
  status: r.status as PunchStatus,
  selfiePath: (r.selfie_path as string | null) ?? null,
  review: (r.review as Punch["review"]) ?? null,
  reviewNote: (r.review_note as string | null) ?? null,
  reviewedBy: (r.reviewed_by as string | null) ?? null,
  offline: r.offline === true,
  syncedAt: (r.synced_at as string | null) ?? null,
  clockDriftS: num(r.clock_drift_s),
});

// Manila day bounds as ISO instants: [from 00:00, to 00:00 of the day after `to`).
const manilaStart = (date: string) => `${date}T00:00:00+08:00`;
const nextDay = (date: string) => {
  const t = new Date(`${date}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
};

// Punches between two Manila dates (inclusive), newest first. RLS limits an
// employee to their own; HR and management see everyone's.
export async function fetchPunches(from: string, to: string, employeeId?: string): Promise<Punch[]> {
  let q = client().from("attendance_punches").select("*").gte("punched_at", manilaStart(from)).lt("punched_at", manilaStart(nextDay(to)));
  if (employeeId) q = q.eq("employee_id", employeeId);
  const { data, error } = await q.order("punched_at", { ascending: false }).limit(2000);
  if (error) fail(error.message);
  return (data as Row[]).map(toPunch);
}

export async function fetchOfficePins(): Promise<OfficePin[]> {
  const { data, error } = await client().from("branches").select("id, geo_lat, geo_lng, geo_radius_m, shift_start, shift_end");
  if (error) fail(error.message);
  return (data as Row[]).map((r) => ({
    branchId: String(r.id),
    lat: num(r.geo_lat),
    lng: num(r.geo_lng),
    radiusM: Number(r.geo_radius_m ?? 100),
    shiftStart: r.shift_start ? String(r.shift_start).slice(0, 5) : null,
    shiftEnd: r.shift_end ? String(r.shift_end).slice(0, 5) : null,
  }));
}

// HR: set an office pin, radius and hours.
export async function saveOfficePin(pin: OfficePin): Promise<void> {
  const { data, error } = await client()
    .from("branches")
    .update({ geo_lat: pin.lat, geo_lng: pin.lng, geo_radius_m: pin.radiusM, shift_start: pin.shiftStart, shift_end: pin.shiftEnd })
    .eq("id", pin.branchId)
    .select("id");
  if (error) fail(error.message);
  if (!(data as Row[] | null)?.length) throw new Error("Only HR can set office locations.");
}

// Upload the selfie, then record the punch (the server decides time and status).
export async function punch(employeeId: string, kind: PunchKind, selfie: Blob, pos: { lat: number; lng: number; accuracy: number }): Promise<Punch> {
  const now = new Date();
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(now);
  const path = `${employeeId}/${day}/${now.getTime()}-${kind}.jpg`;
  const up = await client().storage.from(SELFIE_BUCKET).upload(path, selfie, { contentType: "image/jpeg", upsert: false });
  if (up.error) fail(/bucket/i.test(up.error.message) ? "attendance_punches does not exist" : up.error.message);
  const { data, error } = await client().rpc("time_clock_punch", {
    p_kind: kind,
    p_lat: pos.lat,
    p_lng: pos.lng,
    p_accuracy: Math.round(pos.accuracy),
    p_selfie_path: path,
    p_device_at: now.toISOString(),
  });
  if (error) fail(error.message);
  return toPunch(data as Row);
}

// HR: approve or reject a flagged punch.
export async function reviewPunch(id: string, review: "approved" | "rejected" | null, note: string, reviewer: string): Promise<void> {
  const { data, error } = await client()
    .from("attendance_punches")
    .update({ review, review_note: note || null, reviewed_by: review ? reviewer : null, reviewed_at: review ? new Date().toISOString() : null })
    .eq("id", id)
    .select("id");
  if (error) fail(error.message);
  if (!(data as Row[] | null)?.length) throw new Error("Only HR can review punches.");
}

// Short-lived links to selfies (private bucket).
export async function selfieUrls(paths: string[]): Promise<Record<string, string>> {
  if (!paths.length) return {};
  const { data, error } = await client().storage.from(SELFIE_BUCKET).createSignedUrls(paths, 3600);
  if (error || !data) return {};
  const out: Record<string, string> = {};
  for (const d of data) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}

// The phone's location, as accurate as it can get within `timeoutMs`.
export function currentPosition(timeoutMs = 20000): Promise<{ lat: number; lng: number; accuracy: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) return reject(new Error("This device can't share its location."));
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy }),
      (e) =>
        reject(
          new Error(
            e.code === e.PERMISSION_DENIED
              ? "Location is blocked. Allow location for this site in your browser settings, then try again."
              : e.code === e.TIMEOUT
                ? "Couldn't get your location in time. Go near a window or outside, then try again."
                : "Couldn't get your location. Turn on Location (GPS), then try again.",
          ),
        ),
      { enableHighAccuracy: true, timeout: timeoutMs, maximumAge: 0 },
    );
  });
}

// Metres between two points (the same formula as the server).
export function distanceM(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

export const mapsLink = (lat: number, lng: number) => `https://www.google.com/maps?q=${lat},${lng}`;

// A coordinate pair pasted by HR: "14.6512, 121.0349" or a Google Maps link
// (…@14.6512,121.0349,17z or …?q=14.6512,121.0349).
export function parseLatLng(text: string): { lat: number; lng: number } | null {
  const m = text.match(/(-?\d{1,2}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)/);
  if (!m) return null;
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null;
}
