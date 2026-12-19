"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Images, Trash2, X } from "lucide-react";
import { boothPhotoUrls, deleteBoothPhoto, listBoothPhotos, PHOTOBOOTH_HOURS, removeOldBoothPhotos, type BoothPhoto } from "@/lib/photobooth";
import type { Employee } from "@/lib/types";

const time = (iso: string) => new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(iso));
const hoursLeft = (iso: string) => Math.max(0, Math.ceil(PHOTOBOOTH_HOURS - (Date.now() - new Date(iso).getTime()) / 3600_000));

// Everyone's photobooth photos of the last 24 hours (they're deleted after
// that). Opening it also clears out older ones.
export function BoothGallery({ reloadKey, meId, isHr, employees }: { reloadKey: number; meId?: string; isHr: boolean; employees: Employee[] }) {
  const [photos, setPhotos] = useState<BoothPhoto[] | null>(null);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<BoothPhoto | null>(null);
  const byId = new Map(employees.map((e) => [e.id, e]));

  const load = useCallback(async () => {
    try {
      await removeOldBoothPhotos().catch(() => 0);
      const list = await listBoothPhotos();
      setPhotos(list);
      setUrls(await boothPhotoUrls(list.map((p) => p.name)));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the photos.");
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- loads the gallery
    load();
  }, [load, reloadKey]);

  async function remove(p: BoothPhoto) {
    if (!confirm("Delete this photo for everyone?")) return;
    try {
      await deleteBoothPhoto(p.name);
      setOpen(null);
      load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't delete it.");
    }
  }

  // The link is on another site (storage), so fetch it and save it as a file.
  async function save(p: BoothPhoto) {
    const url = urls[p.name];
    if (!url) return;
    try {
      const blob = await (await fetch(url)).blob();
      const href = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = href;
      a.download = fileName(p);
      a.click();
      setTimeout(() => URL.revokeObjectURL(href), 10_000);
    } catch {
      window.open(url, "_blank");
    }
  }

  const who = (p: BoothPhoto) => {
    const e = byId.get(p.employeeId);
    return e ? `${e.firstName} ${e.lastName}` : "Employee";
  };
  const fileName = (p: BoothPhoto) => `Shantahl-Photobooth-${who(p).replace(/[^A-Za-z0-9]+/g, "-")}-${p.name.split("__")[1] ?? "photo.jpg"}`;

  return (
    <div className="mx-auto mt-8 max-w-5xl">
      <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
        <Images size={16} className="text-[var(--series-1)]" /> Today&rsquo;s photos
      </div>
      <p className="mb-3 text-xs text-[var(--text-muted)]">Everyone&rsquo;s uploads from the last {PHOTOBOOTH_HOURS} hours. Photos are deleted after {PHOTOBOOTH_HOURS} hours — download the ones you want to keep.</p>
      {error && <div className="mb-3 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}
      {photos && photos.length === 0 && <div className="rounded-xl border border-dashed border-[var(--border-hairline)] p-6 text-center text-sm text-[var(--text-muted)]">No photos yet today. Be the first!</div>}
      {photos && photos.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {photos.map((p) => (
            <button key={p.name} onClick={() => setOpen(p)} className="overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-1)] text-left">
              {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
              {urls[p.name] ? <img src={urls[p.name]} alt={`Photo by ${who(p)}`} className="aspect-[3/2] w-full object-cover" /> : <div className="aspect-[3/2] w-full bg-[var(--gridline)]" />}
              <div className="px-2 py-1.5">
                <div className="truncate text-xs font-medium text-[var(--text-primary)]">{who(p)}</div>
                <div className="text-[11px] text-[var(--text-muted)]">
                  {time(p.createdAt)} · {hoursLeft(p.createdAt)}h left
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4" onClick={() => setOpen(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element -- short-lived signed URL */}
          {urls[open.name] && <img src={urls[open.name]} alt="" className="max-h-[75vh] max-w-full rounded-xl" onClick={(e) => e.stopPropagation()} />}
          <div className="text-sm text-white">
            {who(open)} · {time(open.createdAt)}
          </div>
          <div className="flex gap-2" onClick={(e) => e.stopPropagation()}>
            {urls[open.name] && (
              <button onClick={() => save(open)} className="flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-medium text-black">
                <Download size={15} /> Download
              </button>
            )}
            {(open.employeeId === meId || isHr) && (
              <button onClick={() => remove(open)} className="flex items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white">
                <Trash2 size={15} /> Delete
              </button>
            )}
            <button onClick={() => setOpen(null)} className="flex items-center gap-1.5 rounded-lg border border-white/40 px-4 py-2 text-sm text-white">
              <X size={15} /> Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
