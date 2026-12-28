// simpan file penting waktu pertama kali dibuka
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open("manabi").then(function (c) {
    return c.addAll(["./", "index.html", "style.css", "script.js", "manifest.json", "icon.svg"]);
  }));
});

// ambil dari internet dulu, kalau offline pakai simpanan
self.addEventListener("fetch", function (e) {
  e.respondWith(fetch(e.request).catch(function () {
    return caches.match(e.request);
  }));
});
