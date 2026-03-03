// public/sw.js
const CACHE_NAME = 'opa-pwa-cache-v1';
const OFFLINE_URL = '/';

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            // Add the root page to cache for offline fallback
            return cache.add(OFFLINE_URL);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((cacheName) => {
                    if (cacheName !== CACHE_NAME) {
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    // Solo interceptamos navegaciones (páginas HTML completas) para dar fallback offline
    if (event.request.mode === 'navigate') {
        event.respondWith(
            fetch(event.request).catch(() => {
                return caches.match(OFFLINE_URL);
            })
        );
    } else {
        // Para otros recursos (scripts, imágenes, apis), tratamos de traerlos de red normalmente
        // Opcional: Podríamos cachearlos, pero para OPA (que es dinámico) es mejor ir a la red siempre primero.
        event.respondWith(
            fetch(event.request).catch(async () => {
                // Si falla la red, intenta ver si lo tenemos en cache (imágenes, css)
                const cachedResponse = await caches.match(event.request);
                if (cachedResponse) {
                    return cachedResponse;
                }
                // Si no está en red ni en caché, lanzamos un error nativo
                throw new Error("Offline resources not found.");
            })
        );
    }
});
