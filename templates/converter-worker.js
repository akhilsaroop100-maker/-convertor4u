{% load static %}
// Cache only public calculator assets and the anonymous homepage. No API responses.
const cacheName = "convertor4u-shell-v2";
const assets = [
  "{% static 'css/site.css' %}?v=2",
  "{% static 'js/unit-math.js' %}?v=2",
  "{% static 'js/converter.js' %}?v=2"
];
const isShell = r => r.ok && r.headers.get("X-Converter-Shell") === "1";

self.addEventListener("install", e => e.waitUntil((async () => {
  const cache = await caches.open(cacheName);
  const page = await fetch("/", {credentials:"omit",cache:"reload"});
  if (!isShell(page)) throw Error("Calculator unavailable");
  await cache.addAll(assets);
  await cache.put("/",page);
})()));
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const key of await caches.keys())
    if (key.startsWith("convertor4u-shell-") && key !== cacheName) await caches.delete(key);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (assets.includes(url.pathname + url.search)) {
    e.respondWith(caches.open(cacheName).then(async cache => (await cache.match(e.request)) || fetch(e.request)));
  } else if (url.pathname === "/" && e.request.mode === "navigate") {
    const shell = caches.open(cacheName).then(cache => cache.match("/"));
    const live = fetch(e.request);
    const fallback = () => shell.then(r => r || live);
    e.respondWith(Promise.race([
      live.then(r => isShell(r) || r.status === 503 && r.headers.has("Retry-After") ? r : fallback(),fallback),
      new Promise(resolve => setTimeout(() => resolve(fallback()),1200))
    ]));
  }
});
