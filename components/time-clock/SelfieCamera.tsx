"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Loader2, RotateCcw } from "lucide-react";
import { Modal } from "@/components/Modal";

// A live front-camera selfie (no picking from the gallery), returned as a
// JPEG about 640 px wide.
export function SelfieCamera({ title, onClose, onTaken }: { title: string; onClose: () => void; onTaken: (jpeg: Blob) => Promise<void> }) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [shot, setShot] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let stream: MediaStream | null = null;
    let live = true;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't open the camera. Use Chrome or Safari on your phone.");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 960 } }, audio: false });
        if (!live) return stream.getTracks().forEach((t) => t.stop());
        if (video.current) {
          video.current.srcObject = stream;
          await video.current.play().catch(() => undefined);
          setReady(true);
        }
      } catch (e) {
        const name = (e as { name?: string }).name;
        setError(
          name === "NotAllowedError"
            ? "The camera is blocked. Allow the camera for this site in your browser settings, then try again."
            : e instanceof Error && e.message
              ? e.message
              : "Couldn't open the camera.",
        );
      }
    })();
    return () => {
      live = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => () => void (shot && URL.revokeObjectURL(shot.url)), [shot]);

  function take() {
    const v = video.current;
    if (!v || !v.videoWidth) return;
    const w = Math.min(640, v.videoWidth);
    const h = Math.round((v.videoHeight / v.videoWidth) * w);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    // Mirror back to how the person sees themselves.
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(v, 0, 0, w, h);
    c.toBlob((b) => b && setShot({ blob: b, url: URL.createObjectURL(b) }), "image/jpeg", 0.82);
  }

  async function use() {
    if (!shot) return;
    setBusy(true);
    setError(null);
    try {
      await onTaken(shot.blob);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't save.");
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={busy ? () => undefined : onClose} title={title}>
      <div className="space-y-3">
        <div className="relative mx-auto aspect-[3/4] w-full max-w-[320px] overflow-hidden rounded-xl bg-black">
          {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the photo just taken */}
          {shot && <img src={shot.url} alt="Your selfie" className="absolute inset-0 h-full w-full object-cover" />}
          <video ref={video} playsInline muted className={`h-full w-full -scale-x-100 object-cover ${shot ? "invisible" : ""}`} />
          {!ready && !error && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-white/80">
              <Loader2 size={18} className="mr-2 animate-spin" /> Opening the camera…
            </div>
          )}
        </div>
        {error && <div className="rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}
        <div className="flex justify-center gap-2">
          {!shot ? (
            <button onClick={take} disabled={!ready} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-4 py-2 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
              <Camera size={16} /> Take selfie
            </button>
          ) : (
            <>
              <button onClick={() => setShot(null)} disabled={busy} className="flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] px-4 py-2 text-sm text-[var(--text-secondary)] disabled:opacity-40">
                <RotateCcw size={15} /> Retake
              </button>
              <button onClick={use} disabled={busy} className="flex items-center gap-1.5 rounded-lg bg-[var(--series-1)] px-4 py-2 text-sm font-medium text-[var(--on-accent)] disabled:opacity-40">
                {busy ? <Loader2 size={15} className="animate-spin" /> : null} {busy ? "Saving…" : "Use this photo"}
              </button>
            </>
          )}
        </div>
        <p className="text-center text-xs text-[var(--text-muted)]">Face the camera in good light. Your selfie and location are seen only by you and HR.</p>
      </div>
    </Modal>
  );
}
