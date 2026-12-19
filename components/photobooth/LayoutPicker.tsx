"use client";

import { Check } from "lucide-react";
import type { PhotoboothLayout } from "@/lib/photobooth";

// Choose the photobooth layout (shown when there's more than one).
export function LayoutPicker({ layouts, value, onChange, disabled }: { layouts: PhotoboothLayout[]; value: string; onChange: (id: string) => void; disabled?: boolean }) {
  if (layouts.length < 2) return null;
  return (
    <div className="mx-auto mb-4 max-w-3xl">
      <div className="mb-2 text-xs font-medium text-[var(--text-muted)]">Choose a layout</div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {layouts.map((l) => {
          const on = l.id === value;
          return (
            <button
              key={l.id}
              type="button"
              onClick={() => onChange(l.id)}
              disabled={disabled}
              aria-pressed={on}
              className={`relative overflow-hidden rounded-xl border-2 text-left transition disabled:opacity-50 ${on ? "border-[var(--series-1)] shadow-lg" : "border-[var(--border-hairline)] hover:border-[var(--series-1)]/60"}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- the layout, a static file */}
              <img src={l.src} alt="" className="aspect-[3/2] w-full object-cover" />
              <div className="bg-[var(--surface-1)] px-2 py-1.5 text-xs font-medium text-[var(--text-primary)]">{l.name}</div>
              {on && (
                <span className="absolute top-2 right-2 rounded-full bg-[var(--series-1)] p-1 text-[var(--on-accent)]">
                  <Check size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
