"use strict";

importScripts("hvacora_precache.js");
const prefix = "hvacora-web-";
const cacheName = prefix + self.hvacoraVersion;
const base = self.registration.scope;
const known = new Set(self.hvacoraFiles.map((path) => new URL(path, base).href));

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) =>
    cache.addAll([...known].map((url) => new Request(url, {cache:"reload"})))
  ));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(
    keys.filter((key) => key.startsWith(prefix) && key !== cacheName)
        .map((key) => caches.delete(key))
  )));
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(base)) return;
  if (request.mode === "navigate") {
    event.respondWith(fetch(request).catch(async () =>
      await (await caches.open(cacheName)).match(new URL("index.html", base)) ?? Response.error()
    ));
  } else if (known.has(request.url)) {
    event.respondWith((async () => {
      const cache = await caches.open(cacheName);
      return await cache.match(request) ?? fetch(request);
    })());
  }
});
