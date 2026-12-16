// Time Clock offline copy (Stage 2, app/clock). Only /clock and the files it
// loads are kept; the rest of the HRIS isn't touched.
const CACHE = "time-clock-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.add("/clock")).catch(() => undefined));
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
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // The Time Clock page: the latest when online, the saved copy offline.
  if (req.mode === "navigate" && url.pathname === "/clock") {
    event.respondWith(fetch(req).then((res) => save("/clock", res)).catch(() => caches.match("/clock")));
    return;
  }

  // The page's own files (scripts, styles, fonts, icons): saved while /clock
  // loads them; file names change with each update, so a saved copy is safe.
  const asset = url.pathname.startsWith("/_next/static/") || /^\/(icon|apple-icon)[^/]*$/.test(url.pathname) || url.pathname.startsWith("/brand/");
  if (!asset) return;
  event.respondWith(
    caches.match(req).then(async (hit) => {
      if (hit) return hit;
      const res = await fetch(req);
      const client = event.clientId ? await self.clients.get(event.clientId) : null;
      if (client && new URL(client.url).pathname === "/clock") save(req, res);
      return res;
    }),
  );
});

// /clock sends the files it loaded before this worker was running, so the
// first visit is enough to open it offline later.
self.addEventListener("message", (event) => {
  const urls = event.data && Array.isArray(event.data.cache) ? event.data.cache : [];
  const mine = urls.filter((u) => {
    try {
      const p = new URL(u, self.location.origin);
      return p.origin === self.location.origin && (p.pathname === "/clock" || p.pathname.startsWith("/_next/static/") || p.pathname.startsWith("/brand/") || /^\/(icon|apple-icon)/.test(p.pathname));
    } catch {
      return false;
    }
  });
  event.waitUntil(caches.open(CACHE).then((c) => Promise.all(mine.map((u) => c.add(u).catch(() => undefined)))));
});
