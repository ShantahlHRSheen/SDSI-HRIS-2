"use client";

import { useEffect } from "react";

// Registers the offline helper (public/sw.js): with no internet, the HRIS
// opens the Time Clock instead of an error page.
export function OfflineHelper() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  }, []);
  return null;
}
