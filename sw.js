/* ViewGPX — service worker : fonctionnement hors ligne */
const VERSION = "viewgpx-v1.2";
const SHELL = VERSION + "-shell";
const TILES = "viewgpx-tiles";          // tuiles déjà consultées (limité, conservé entre versions)
const DONNEES = "viewgpx-donnees";      // référentiels RD et PR (dossier donnees/)
const MAX_TILES = 1500;
const LEAFLET = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/";
const PRECACHE = ["./", "index.html", "manifest.json", "icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png",
  "donnees/pr.json", "donnees/lineaire.json", LEAFLET + "leaflet.min.js", LEAFLET + "leaflet.min.css"];

self.addEventListener("install", (e) => {
  e.waitUntil(Promise.all([
    caches.open(SHELL).then((c) => Promise.allSettled(PRECACHE.filter((u) => !u.startsWith("donnees/")).map((u) => c.add(new Request(u, { cache: "reload" }))))),
    caches.open(DONNEES).then((c) => Promise.allSettled(PRECACHE.filter((u) => u.startsWith("donnees/")).map((u) => c.add(new Request(u, { cache: "reload" })))))
  ]).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith("viewgpx-v") && !k.startsWith(VERSION)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function trim(name, max) {
  const c = await caches.open(name), keys = await c.keys();
  for (let i = 0; i < keys.length - max; i++) await c.delete(keys[i]);
}
async function networkFirst(req, name) {
  const c = await caches.open(name);
  try { const res = await fetch(req, { cache: "no-cache" }); if (res && res.ok) c.put(req, res.clone()); return res; }
  catch (err) { const hit = await c.match(req, { ignoreSearch: true }); if (hit) return hit; throw err; }
}
async function cacheFirst(req, name) {
  const c = await caches.open(name), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res && (res.ok || res.type === "opaque")) c.put(req, res.clone());
  return res;
}
async function staleWhileRevalidate(req, name) {
  const c = await caches.open(name), hit = await c.match(req);
  const net = fetch(new Request(req, { cache: "no-cache" })).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; });
  if (hit) { net.catch(() => {}); return hit; }
  return net;
}
async function tileResponse(req) {
  const c0 = await caches.open(TILES), hit = await c0.match(req, { ignoreVary: true });
  if (hit) return hit;
  let res;
  try { res = await fetch(new Request(req.url, { mode: "cors", credentials: "omit" })); }
  catch (err) { try { return await fetch(req); } catch (err2) { return Response.error(); } }
  if (res && res.ok) c0.put(req, res.clone()).then(() => trim(TILES, MAX_TILES)).catch(() => {});
  return res;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname === "tile.openstreetmap.org" || (url.hostname === "data.geopf.fr" && url.pathname.startsWith("/wmts"))) { e.respondWith(tileResponse(req)); return; }
  if (url.hostname === "cdnjs.cloudflare.com") { e.respondWith(cacheFirst(req, SHELL)); return; }
  if (url.origin === location.origin && url.pathname.includes("/donnees/")) { e.respondWith(staleWhileRevalidate(req, DONNEES).catch(() => Response.error())); return; }
  if (url.origin === location.origin) {
    e.respondWith(networkFirst(req, SHELL).catch(async () => (req.mode === "navigate" ? (await caches.match("index.html")) || (await caches.match("./")) : Response.error())));
  }
});
