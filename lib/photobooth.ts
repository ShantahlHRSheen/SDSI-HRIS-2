import { currentCompany } from "./companies";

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
  src: string;
  width: number;
  height: number;
  frames: PhotoFrame[];
  // See-through parts of the layout over a frame (tape): over the photo they
  // show as a light, see-through layer, as lighter than the grey they are.
  overlays?: { x0: number; y0: number; x1: number; y1: number }[];
}

const SDSI_LAYOUT: PhotoboothLayout = {
  src: "/brand/shantahl-photobooth.webp",
  width: 1536,
  height: 1024,
  frames: [
    { cx: 1027.5, cy: 307.5, w: 764, h: 466, angle: -0.054 },
    { cx: 298, cy: 749.5, w: 437, h: 310, angle: 0 },
    { cx: 767.5, cy: 749.5, w: 432, h: 308, angle: 0 },
    { cx: 1237, cy: 748.5, w: 435, h: 308, angle: 0 },
  ],
};

export function photoboothLayout(): PhotoboothLayout | null {
  return currentCompany().id === "sdsi" ? SDSI_LAYOUT : null;
}

const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const im = new Image();
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error("Couldn't load the photobooth layout."));
    im.src = src;
  });

// The layout's own grey placeholder (the empty photo frame): low colour, mid grey.
const isPlaceholder = (r: number, g: number, b: number) => {
  const mx = Math.max(r, g, b);
  return mx - Math.min(r, g, b) < 16 && mx > 105 && mx < 224;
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
    const r = Math.hypot(f.w, f.h) / 2 + 12;
    const x0 = Math.max(0, Math.floor(f.cx - r));
    const x1 = Math.min(layout.width, Math.ceil(f.cx + r));
    const y0 = Math.max(0, Math.floor(f.cy - r));
    const y1 = Math.min(layout.height, Math.ceil(f.cy + r));
    for (let y = y0; y < y1; y++)
      for (let x = x0; x < x1; x++) {
        const k = (y * layout.width + x) * 4;
        const [rr, gg, bb] = [base.data[k], base.data[k + 1], base.data[k + 2]];
        if (!isPlaceholder(rr, gg, bb)) {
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
        if (!isPlaceholder(rr, gg, bb)) continue;
        const a = Math.min(Math.max(((rr + gg + bb) / 3 - grey - 3) / (255 - grey), 0), 0.85);
        if (a <= 0) continue;
        for (let ch = 0; ch < 3; ch++) out.data[k + ch] = Math.round(out.data[k + ch] * (1 - a) + 248 * a);
      }
    }
  }
  g.putImageData(out, 0, 0);
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("Couldn't make the photo."))), "image/jpeg", 0.92));
}
