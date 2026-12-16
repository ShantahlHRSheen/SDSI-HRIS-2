// The HRIS's offline helper (Time Clock, Stage 2). With no internet, opening
// the HRIS (the installed app, a bookmark, any page) goes to the Time Clock
// (/clock), which is kept on the phone with the files it needs. Online,
// nothing changes: every page loads from the server as usual.
const CACHE = "time-clock-v2";

const sameOrigin = (u) => {
  try {
    const p = new URL(u, self.location.origin);
    return p.origin === self.location.origin ? p : null;
  } catch {
    return null;
  }
};
const keepable = (p) => p.pathname === "/clock" || p.pathname.startsWith("/_next/static/") || p.pathname.startsWith("/brand/") || /^\/(icon|apple-icon)/.test(p.pathname);

// Save /clock and every script / style / font it links to.
async function keepClock() {
  const c = await caches.open(CACHE);
  const res = await fetch("/clock", { cache: "no-store" });
  if (!res.ok) return;
  const html = await res.clone().text();
  await c.put("/clock", res);
  const files = new Set();
  for (const m of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
    const p = sameOrigin(m[1].replace(/&amp;/g, "&"));
    if (p && keepable(p) && p.pathname !== "/clock") files.add(p.pathname + p.search);
  }
  await Promise.all([...files].map((f) => c.add(f).catch(() => undefined)));
}

self.addEventListener("install", (event) => {
  event.waitUntil(keepClock().catch(() => undefined));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("time-clock-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const save = (req, res) => {
  if (res && res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = sameOrigin(req.url);
  if (!url) return;

  if (req.mode === "navigate") {
    // The Time Clock: the latest when online (kept up to date), the saved copy offline.
    if (url.pathname === "/clock") {
      event.respondWith(
        fetch(req)
          .then((res) => {
            if (res.ok) keepClock().catch(() => undefined);
            return res;
          })
          .catch(() => caches.match("/clock")),
      );
      return;
    }
    // Any other page: as usual; with no internet, the Time Clock instead.
    event.respondWith(fetch(req).catch(async () => ((await caches.match("/clock")) ? Response.redirect("/clock", 302) : Response.error())));
    return;
  }

  // Saved files (their names change with each update, so a saved copy is safe).
  if (!keepable(url)) return;
  event.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => (url.pathname.startsWith("/_next/static/") ? res : save(req, res)))));
});

// /clock also sends the files it loaded, in case any were missed.
self.addEventListener("message", (event) => {
  const urls = event.data && Array.isArray(event.data.cache) ? event.data.cache : [];
  const mine = urls.map(sameOrigin).filter((p) => p && keepable(p));
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(mine.map((p) => c.add(p.pathname + p.search).catch(() => undefined)))));
});
