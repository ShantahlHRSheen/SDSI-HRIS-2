"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Camera, Check, CloudUpload, Download, Loader2, RefreshCw, RotateCcw, Share2, SwitchCamera } from "lucide-react";
import { composePhotobooth, PHOTOBOOTH_HOURS, uploadBoothPhoto, type PhotoboothLayout } from "@/lib/photobooth";

const SHOTS = 4;
const COUNTDOWN = 3;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Takes 4 photos with a countdown (the first goes in the big frame), then puts
// them into the company's layout to download or share.
export function Photobooth({ layout, filePrefix, employeeId, onUploaded }: { layout: PhotoboothLayout; filePrefix: string; employeeId?: string; onUploaded?: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [facing, setFacing] = useState<"user" | "environment">("user");
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phase, setPhase] = useState<"idle" | "shooting" | "making" | "done">("idle");
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [shots, setShots] = useState<string[]>([]);
  const [result, setResult] = useState<{ blob: Blob; url: string; name: string } | null>(null);
  const [upload, setUpload] = useState<"" | "busy" | "done">("");

  const startCamera = useCallback(async (mode: "user" | "environment") => {
    stream.current?.getTracks().forEach((t) => t.stop());
    setReady(false);
    setError(null);
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser can't open the camera. Use Chrome or Safari.");
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode, width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false });
      stream.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => undefined);
        setReady(true);
      }
    } catch (e) {
      const name = (e as { name?: string }).name;
      setError(name === "NotAllowedError" ? "The camera is blocked. Allow the camera for this site in your browser settings, then try again." : e instanceof Error && e.message ? e.message : "Couldn't open the camera.");
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- opens the camera
    startCamera(facing);
  }, [facing, startCamera]);
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => () => void (result && URL.revokeObjectURL(result.url)), [result]);

  // One frame from the camera (mirrored for the front camera, as people see themselves).
  function grab(): HTMLCanvasElement | null {
    const v = video.current;
    if (!v || !v.videoWidth) return null;
    const c = document.createElement("canvas");
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    const g = c.getContext("2d");
    if (!g) return null;
    if (facing === "user") {
      g.translate(c.width, 0);
      g.scale(-1, 1);
    }
    g.drawImage(v, 0, 0);
    return c;
  }

  async function shoot() {
    setResult(null);
    setUpload("");
    setShots([]);
    setPhase("shooting");
    const taken: HTMLCanvasElement[] = [];
    for (let i = 0; i < SHOTS; i++) {
      for (let n = COUNTDOWN; n > 0; n--) {
        setCount(n);
        await sleep(1000);
      }
      setCount(null);
      const frame = grab();
      if (!frame) {
        setError("Couldn't take the photo. Try again.");
        setPhase("idle");
        return;
      }
      taken.push(frame);
      setShots((s) => [...s, frame.toDataURL("image/jpeg", 0.6)]);
      setFlash(true);
      await sleep(180);
      setFlash(false);
      await sleep(500);
    }
    setPhase("making");
    try {
      const blob = await composePhotobooth(layout, taken);
      const stamp = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false })
        .format(new Date())
        .replace(/[^0-9]+/g, "");
      setResult({ blob, url: URL.createObjectURL(blob), name: `${filePrefix}-${stamp}.jpg` });
      setPhase("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't make the photo.");
      setPhase("idle");
    }
  }

  function download() {
    if (!result) return;
    const a = document.createElement("a");
    a.href = result.url;
    a.download = result.name;
    a.click();
  }

  async function uploadIt() {
    if (!result || !employeeId) return;
    setUpload("busy");
    setError(null);
    try {
      await uploadBoothPhoto(employeeId, result.blob);
      setUpload("done");
      onUploaded?.();
    } catch (e) {
      setUpload("");
      setError(e instanceof Error ? e.message : "Couldn't upload the photo.");
    }
  }

  async function share() {
    if (!result) return;
    const file = new File([result.blob], result.name, { type: "image/jpeg" });
    try {
      if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file], title: "Shantahl Photobooth" });
      else download();
    } catch {
      // cancelled
    }
  }

  const canShare = typeof navigator !== "undefined" && !!navigator.share;
  const busy = phase === "shooting" || phase === "making";

  return (
    <div className="mx-auto max-w-3xl">
      {phase !== "done" ? (
        <div className="relative overflow-hidden rounded-2xl bg-black">
          <video ref={video} playsInline muted className={`aspect-[4/3] w-full object-cover ${facing === "user" ? "-scale-x-100" : ""}`} />
          {!ready && !error && (
            <div className="absolute inset-0 flex items-center justify-center text-sm text-white/80">
              <Loader2 size={18} className="mr-2 animate-spin" /> Opening the camera…
            </div>
          )}
          {count !== null && <div className="absolute inset-0 flex items-center justify-center text-[120px] font-black text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.6)]">{count}</div>}
          {flash && <div className="absolute inset-0 bg-white" />}
          {phase === "making" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
              <Loader2 size={20} className="mr-2 animate-spin" /> Making your photo…
            </div>
          )}
          {phase === "shooting" && (
            <div className="absolute top-3 left-3 rounded-full bg-black/60 px-3 py-1 text-sm font-medium text-white">
              Photo {Math.min(shots.length + 1, SHOTS)} of {SHOTS}
            </div>
          )}
          {!busy && ready && (
            <button onClick={() => setFacing((f) => (f === "user" ? "environment" : "user"))} className="absolute top-3 right-3 rounded-full bg-black/60 p-2 text-white" aria-label="Switch camera" title="Switch camera">
              <SwitchCamera size={18} />
            </button>
          )}
        </div>
      ) : (
        result && (
          // eslint-disable-next-line @next/next/no-img-element -- the photo just made, on this device
          <img src={result.url} alt="Your photobooth photo" className="w-full rounded-2xl shadow-lg" />
        )
      )}

      {shots.length > 0 && phase !== "done" && (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {Array.from({ length: SHOTS }, (_, i) => (
            <div key={i} className="aspect-[4/3] overflow-hidden rounded-lg bg-[var(--gridline)]">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview */}
              {shots[i] && <img src={shots[i]} alt="" className="h-full w-full object-cover" />}
            </div>
          ))}
        </div>
      )}

      {error && <div className="mt-3 rounded-lg border border-[var(--status-critical)]/40 px-3 py-2 text-sm text-[var(--status-critical)]">{error}</div>}

      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {phase === "idle" && (
          <button onClick={shoot} disabled={!ready} className="flex items-center gap-2 rounded-xl bg-[var(--series-1)] px-6 py-3 text-base font-semibold text-[var(--on-accent)] disabled:opacity-40">
            <Camera size={18} /> Start — {SHOTS} photos
          </button>
        )}
        {phase === "done" && (
          <>
            {employeeId && (
              <button
                onClick={uploadIt}
                disabled={upload !== ""}
                className="flex items-center gap-2 rounded-xl bg-[var(--series-1)] px-5 py-3 text-sm font-semibold text-[var(--on-accent)] disabled:opacity-60"
              >
                {upload === "busy" ? <Loader2 size={16} className="animate-spin" /> : upload === "done" ? <Check size={16} /> : <CloudUpload size={16} />}
                {upload === "busy" ? "Uploading…" : upload === "done" ? "Uploaded" : "Upload to Today's photos"}
              </button>
            )}
            <button onClick={download} className="flex items-center gap-2 rounded-xl bg-[var(--series-1)] px-5 py-3 text-sm font-semibold text-[var(--on-accent)]">
              <Download size={16} /> Download
            </button>
            {canShare && (
              <button onClick={share} className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)]">
                <Share2 size={16} /> Share
              </button>
            )}
            <button
              onClick={() => {
                setPhase("idle");
                setShots([]);
                setResult(null);
                startCamera(facing);
              }}
              className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] px-5 py-3 text-sm font-medium text-[var(--text-secondary)]"
            >
              <RotateCcw size={16} /> Take new photos
            </button>
          </>
        )}
        {error && phase === "idle" && !ready && (
          <button onClick={() => startCamera(facing)} className="flex items-center gap-2 rounded-xl border border-[var(--border-hairline)] px-5 py-3 text-sm text-[var(--text-secondary)]">
            <RefreshCw size={16} /> Try again
          </button>
        )}
      </div>
      <p className="mt-3 text-center text-xs text-[var(--text-muted)]">
 {phase === "done"
          ? upload === "done"
            ? `Uploaded — everyone can see it under Today's photos for ${PHOTOBOOTH_HOURS} hours, then it's deleted.`
            : `Not uploaded yet. Uploaded photos are shown to everyone for ${PHOTOBOOTH_HOURS} hours, then deleted.`
          : `Get ready: ${SHOTS} photos, ${COUNTDOWN} seconds apart. The first one goes in the big frame.`}
      </p>
    </div>
  );
}
