"use client";

import { useState } from "react";
import { Crosshair, ExternalLink, Loader2, Save } from "lucide-react";
import { reportSaveError } from "@/lib/save-errors";
import { currentPosition, mapsLink, parseLatLng, saveOfficePin, type OfficePin } from "@/lib/time-clock";
import type { Branch } from "@/lib/types";

// HR: each Time Clock branch's office pin, radius and hours. The pin is best
// set standing at the office entrance ("Use my location"), or by pasting a
// Google Maps link / "lat, lng".
export function OfficePins({ branches, pins, onSaved }: { branches: Branch[]; pins: OfficePin[]; onSaved: () => void }) {
  return (
    <div className="space-y-3">
      {branches.map((b) => (
        <PinRow key={b.id} branch={b} pin={pins.find((p) => p.branchId === b.id) ?? { branchId: b.id, lat: null, lng: null, radiusM: 100, shiftStart: null, shiftEnd: null }} onSaved={onSaved} />
      ))}
    </div>
  );
}

function PinRow({ branch, pin, onSaved }: { branch: Branch; pin: OfficePin; onSaved: () => void }) {
  const [where, setWhere] = useState(pin.lat != null && pin.lng != null ? `${pin.lat}, ${pin.lng}` : "");
  const [radius, setRadius] = useState(String(pin.radiusM));
  const [start, setStart] = useState(pin.shiftStart ?? "");
  const [end, setEnd] = useState(pin.shiftEnd ?? "");
  const [busy, setBusy] = useState<"" | "locating" | "saving">("");
  const [note, setNote] = useState<string | null>(null);
  const point = parseLatLng(where);

  async function useMine() {
    setBusy("locating");
    setNote(null);
    try {
      const p = await currentPosition(30000);
      setWhere(`${p.lat.toFixed(6)}, ${p.lng.toFixed(6)}`);
      setNote(`Your location, accurate to about ${Math.round(p.accuracy)} m.${p.accuracy > 30 ? " Step outside or near a window and try again for a better pin." : ""} Save to keep it.`);
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Couldn't get your location.");
    } finally {
      setBusy("");
    }
  }

  async function save() {
    const r = Number(radius);
    if (where.trim() && !point) return setNote("Paste a Google Maps link or “latitude, longitude” (e.g. 15.4869, 120.9671).");
    if (!(r >= 20 && r <= 1000)) return setNote("The radius should be between 20 and 1,000 m.");
    setBusy("saving");
    try {
      await saveOfficePin({ branchId: branch.id, lat: point?.lat ?? null, lng: point?.lng ?? null, radiusM: Math.round(r), shiftStart: start || null, shiftEnd: end || null });
      setNote("Saved.");
      onSaved();
    } catch (e) {
      reportSaveError("Couldn't save the office location", e);
    } finally {
      setBusy("");
    }
  }

  const input = "rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-1)] px-2 py-1.5 text-sm";
  return (
    <div className="rounded-lg border border-[var(--border-hairline)] p-3">
      <div className="mb-2 text-sm font-medium text-[var(--text-primary)]">
        {branch.name} <span className="text-xs font-normal text-[var(--text-muted)]">· {branch.address}</span>
      </div>
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-[220px] flex-1 text-xs text-[var(--text-muted)]">
          Office pin (latitude, longitude or a Google Maps link)
          <input value={where} onChange={(e) => setWhere(e.target.value)} placeholder="Not set" className={`mt-1 w-full ${input}`} />
        </label>
        <button onClick={useMine} disabled={!!busy} className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-3 py-1.5 text-sm text-[var(--text-secondary)] disabled:opacity-40">
          {busy === "locating" ? <Loader2 size={14} className="animate-spin" /> : <Crosshair size={14} />} Use my location
        </button>
        <label className="w-24 text-xs text-[var(--text-muted)]">
          Radius (m)
          <input type="number" min={20} max={1000} value={radius} onChange={(e) => setRadius(e.target.value)} className={`mt-1 w-full ${input}`} />
        </label>
        <label className="text-xs text-[var(--text-muted)]">
          Time in
          <input type="time" value={start} onChange={(e) => setStart(e.target.value)} className={`mt-1 block ${input}`} />
        </label>
        <label className="text-xs text-[var(--text-muted)]">
          Time out
          <input type="time" value={end} onChange={(e) => setEnd(e.target.value)} className={`mt-1 block ${input}`} />
        </label>
        <button onClick={save} disabled={!!busy} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-3 py-1.5 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
          {busy === "saving" ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save
        </button>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
        {point && (
          <a href={mapsLink(point.lat, point.lng)} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-[var(--series-1)] hover:underline">
            <ExternalLink size={12} /> Check the pin on Google Maps
          </a>
        )}
        {note && <span>{note}</span>}
      </div>
    </div>
  );
}
