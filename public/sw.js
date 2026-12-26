// Offline support: pages and assets are cached so the site opens on weak connections.
// Bump VERSION whenever files change so phones pick up the new version.
const VERSION = "leap-v3";
const CORE = [
  "./", "index.html", "about.html", "arms.html", "training.html", "media.html", "join.html", "invite.html", "privacy.html",
  "assets/css/site.css", "assets/js/layout.js", "assets/js/data.js", "assets/js/samples.js", "assets/js/site-info.js",
  "assets/js/firebase-config.js", "assets/js/media.js", "assets/js/forms.js", "assets/js/player.js", "assets/js/gallery.js", "assets/js/albums.js",
  "assets/img/logo-sm.webp", "manifest.webmanifest", "favicon.png"
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Network first (always fresh when online), cache as fallback when offline. Only same-origin GETs.
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin || url.pathname.includes("admin")) return;
  e.respondWith(
    fetch(e.request)
      .then((res) => { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); return res; })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || caches.match("index.html")))
  );
});
