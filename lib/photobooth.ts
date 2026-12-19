import { currentCompany } from "./companies";
import { getSupabaseClient } from "./supabase/client";

// Photobooth (Stage 1): the company's layout and where its photo frames are,
// in the layout image's own pixels. The first frame is the big one (the first
// shot); `angle` (radians) is for a slightly tilted frame.
export interface PhotoFrame {
  cx: number;
  cy: number;
  w: number;
  h: number;
  angle: number;
}
export interface PhotoboothLayout {
  id: string;
  name: string;
  src: string;
  width: number;
  height: number;
  frames: PhotoFrame[];
  // How far the empty frame's tint may drift (glow, shading) and still count
  // as empty: default 13.
  tint?: number;
  // See-through parts of the layout over a frame (tape): over the photo they
  // show as a light, see-through layer, as lighter than the grey they are.
  overlays?: { x0: number; y0: number; x1: number; y1: number }[];
}

// A frame's photo shows only where the layout has its grey placeholder, so a
// frame can be measured a little generously: the border and stickers stay on top.
const SDSI_LAYOUTS: PhotoboothLayout[] = [
  {
    id: "shantahl",
    name: "Shantahl",
    src: "/brand/shantahl-photobooth.webp",
    width: 1536,
    height: 1024,
    frames: [
      { cx: 1027.5, cy: 307.5, w: 764, h: 466, angle: -0.054 },
      { cx: 298, cy: 749.5, w: 437, h: 310, angle: 0 },
      { cx: 767.5, cy: 749.5, w: 432, h: 308, angle: 0 },
      { cx: 1237, cy: 748.5, w: 435, h: 308, angle: 0 },
    ],
  },
  {
    id: "yearend-fahr",
    name: "Finance, Accounting & HR Year-End Party",
    src: "/brand/shantahl-photobooth-yearend-fahr.webp",
    width: 1536,
    height: 1024,
    tint: 34, // neon glow tints the frames' edges pink
    frames: [
      { cx: 1040, cy: 302, w: 800, h: 512, angle: -0.065 },
      { cx: 294, cy: 744, w: 456, h: 320, angle: 0 },
      { cx: 764.5, cy: 744, w: 453, h: 320, angle: 0 },
      { cx: 1235, cy: 744, w: 454, h: 320, angle: 0 },
    ],
  },
];

export function photoboothLayouts(): PhotoboothLayout[] {
  return currentCompany().id === "sdsi" ? SDSI_LAYOUTS : [];
}
// The first layout (Bulletin Board, menu): null when the company has none.
export function photoboothLayout(): PhotoboothLayout | null {
  return photoboothLayouts()[0] ?? null;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("Couldn't load the photobooth layout."));
    im.src = src;
  });

// The layout's own placeholder (the empty photo frame): the same tint as the
// frame's centre (grey, or a bluish grey), a little darker (shading) or lighter.
type Ref = [number, number, number];
const isPlaceholder = (r: number, g: number, b: number, ref: Ref, tint = 13) => {
  const v = Math.max(r, g, b);
  const rv = Math.max(...ref);
  return Math.abs(r - b - (ref[0] - ref[2])) < tint && Math.abs(g - b - (ref[1] - ref[2])) < tint && v > rv - 85 && v < rv + (tint > 13 ? 40 : 28);
};

// Puts the shots into the layout: each photo fills its frame (cropped to fit),
// then anything of the layout drawn over a frame — the white border, the tape,
// the camera doodle — is put back on top. Returns a JPEG.
export async function composePhotobooth(layout: PhotoboothLayout, shots: HTMLCanvasElement[]): Promise<Blob> {
  const tpl = await loadImage(layout.src);
  const c = document.createElement("canvas");
  c.width = layout.width;
  c.height = layout.height;
  const g = c.getContext("2d");
  if (!g) throw new Error("Couldn't make the photo.");
  g.drawImage(tpl, 0, 0, layout.width, layout.height);
  const base = g.getImageData(0, 0, layout.width, layout.height);

  layout.frames.forEach((f, i) => {
    const shot = shots[i];
    if (!shot) return;
    const bleed = 6;
    const w = f.w + bleed * 2;
    const h = f.h + bleed * 2;
    const scale = Math.max(w / shot.width, h / shot.height);
    const sw = w / scale;
    const sh = h / scale;
    g.save();
    g.translate(f.cx, f.cy);
    g.rotate(f.angle);
    g.drawImage(shot, (shot.width - sw) / 2, (shot.height - sh) / 2, sw, sh, -w / 2, -h / 2, w, h);
    g.restore();
  });

  // Put the layout back over each frame's area wherever it isn't the grey placeholder.
  const out = g.getImageData(0, 0, layout.width, layout.height);
  for (const f of layout.frames) {
    const kc = (Math.round(f.cy) * layout.width + Math.round(f.cx)) * 4;
    const ref: Ref = [base.data[kc], base.data[kc + 1], base.data[kc + 2]];
    const r = Math.hypot(f.w, f.h) / 2 + 12;
    const x0 = Math.max(0, Math.floor(f.cx - r));
    const x1 = Math.min(layout.width, Math.ceil(f.cx + r));
    const y0 = Math.max(0, Math.floor(f.cy - r));
    const y1 = Math.min(layout.height, Math.ceil(f.cy + r));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const k = (y * layout.width + x) * 4;
        const [rr, gg, bb] = [base.data[k], base.data[k + 1], base.data[k + 2]];
        if (!isPlaceholder(rr, gg, bb, ref, layout.tint)) {
          out.data[k] = rr;
          out.data[k + 1] = gg;
          out.data[k + 2] = bb;
        }
      }
  }
  // See-through tape: how much lighter the layout is than the plain grey just
  // below it (same column) is how much white shows over the photo.
  for (const o of layout.overlays ?? []) {
    for (let x = o.x0; x < o.x1; x++) {
      const kb = (Math.min(layout.height - 1, o.y1 + 8) * layout.width + x) * 4;
      const grey = (base.data[kb] + base.data[kb + 1] + base.data[kb + 2]) / 3;
      for (let y = o.y0; y < o.y1; y++) {
        const k = (y * layout.width + x) * 4;
        const [rr, gg, bb] = [base.data[k], base.data[k + 1], base.data[k + 2]];
        if (!isPlaceholder(rr, gg, bb, [grey, grey, grey])) continue;
        const a = Math.min(Math.max(((rr + gg + bb) / 3 - grey - 3) / (255 - grey), 0), 0.85);
        if (a <= 0) continue;
        for (let ch = 0; ch < 3; ch++) out.data[k + ch] = Math.round(out.data[k + ch] * (1 - a) + 248 * a);
      }
    }
  }
  g.putImageData(out, 0, 0);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the photo."))), "image/jpeg", 0.92));
}

// ---- Stage 2: shared for 2 days (supabase/migrate_phase114_photobooth.sql) ----


export const PHOTOBOOTH_BUCKET = "photobooth";
export const PHOTOBOOTH_HOURS = 48; // 2 days, then deleted

export interface BoothPhoto {
  name: string; // <employee id>__<time>.jpg
  employeeId: string;
  createdAt: string;
}

const bucket = () => getSupabaseClient().storage.from(PHOTOBOOTH_BUCKET);
const setupError = (msg: string) =>
  /bucket|not found/i.test(msg) ? "Uploading photobooth photos isn't set up yet — ask HR to run the latest database update." : msg;

export async function uploadBoothPhoto(employeeId: string, jpeg: Blob): Promise<BoothPhoto> {
  const name = `${employeeId}__${Date.now()}.jpg`;
  const { error } = await bucket().upload(name, jpeg, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error(setupError(error.message));
  return { name, employeeId, createdAt: new Date().toISOString() };
}

// Photos of the last 2 days, newest first.
export async function listBoothPhotos(): Promise<BoothPhoto[]> {
  const { data, error } = await bucket().list("", { limit: 1000, sortBy: { column: "created_at", order: "desc" } });
  if (error) throw new Error(setupError(error.message));
  const since = Date.now() - PHOTOBOOTH_HOURS * 3600_000;
  return (data ?? [])
    .filter((f) => f.name.includes("__") && f.created_at && new Date(f.created_at).getTime() >= since)
    .map((f) => ({ name: f.name, employeeId: f.name.split("__")[0], createdAt: f.created_at as string }));
}

// Deletes photos older than 2 days (anyone signed in may). Quietly does
// nothing if it can't.
export async function removeOldBoothPhotos(): Promise<number> {
  const { data } = await bucket().list("", { limit: 1000, sortBy: { column: "created_at", order: "asc" } });
  const cutoff = Date.now() - PHOTOBOOTH_HOURS * 3600_000;
  const old = (data ?? []).filter((f) => f.created_at && new Date(f.created_at).getTime() < cutoff).map((f) => f.name);
  if (!old.length) return 0;
  const { data: removed } = await bucket().remove(old);
  return removed?.length ?? 0;
}

export async function deleteBoothPhoto(name: string): Promise<void> {
  const { data, error } = await bucket().remove([name]);
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("You can delete only your own photos.");
}

export async function boothPhotoUrls(names: string[]): Promise<Record<string, string>> {
  if (!names.length) return {};
  const { data } = await bucket().createSignedUrls(names, 3600);
  const out: Record<string, string> = {};
  for (const d of data ?? []) if (d.path && d.signedUrl) out[d.path] = d.signedUrl;
  return out;
}
