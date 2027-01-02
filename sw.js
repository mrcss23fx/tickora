/* Tickora · avisos al móvil u ordenador (alertas de precio) y pantalla propia cuando no hay internet.
   Solo guarda esa pantalla: ni la app ni tus datos, para que nunca se abra una versión antigua ni un diario vacío.
   Si cambias sin-conexion.html, sube el número de CACHE. */
const CACHE = "tickora-sin-conexion-2", OFF = "sin-conexion.html";
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.add(new Request(OFF, { cache: "reload" }))).catch(() => { /* los avisos funcionan igual sin ella */ })); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith("tickora-") && x !== CACHE).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.mode !== "navigate") return;
  e.respondWith(fetch(e.request).catch(async er => { const p = await caches.match(OFF); if (p) return p; throw er; }));
});
self.addEventListener("push", e => {
  let d = {}; try { d = e.data ? e.data.json() : {}; } catch (er) { d = { title: "Tickstride", body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Tickstride", { body: d.body || "", icon: "icon-192.png", badge: "icon-192.png", tag: d.tag || undefined, data: { url: d.url || "./" } }));
});
self.addEventListener("notificationclick", e => {
  e.notification.close(); const url = (e.notification.data && e.notification.data.url) || "./";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(l => { for (const c of l) { if ("focus" in c) { c.navigate && c.navigate(url); return c.focus(); } } return self.clients.openWindow(url); }));
});
