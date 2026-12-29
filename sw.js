
"use strict";

// Patrick's Gridiron Dynasty — Beta 0.9.0

const CACHE_PREFIX = "patrick-gridiron-";
const CACHE_NAME = CACHE_PREFIX + "v0.9.0";


const CORE_FILES = [
    "./",
    "./index.html",
    "./styles.css",
    "./manifest.json",
    "./teams.js",
    "./progression.js",
    "./career.js",
    "./career-game.js",
    "./league.js",
    "./recruitment.js",
    "./legacy.js",
    "./locker.js",
    "./achievements.js",
    "./powerups.js",
    "./offense.js",
    "./defense.js",
    "./audio.js",
    "./game.js",
    "./celebrations.js",
    "./app.js",

    // Application icons
    "./assets/icons/apple-touch-icon.png",
    "./assets/icons/icon-192.png",
    "./assets/icons/icon-512.png",

    // Main menu artwork
    "./assets/menu/main-menu.webp",

    // Complete sprite inventory
    "./assets/sprites/catch.png",
    "./assets/sprites/championship.png",
    "./assets/sprites/cleat.png",
    "./assets/sprites/defensive-stance.png",
    "./assets/sprites/equipment-helmet.png",
    "./assets/sprites/fist-pump.png",
    "./assets/sprites/football.png",
    "./assets/sprites/helmet.png",
    "./assets/sprites/idle.png",
    "./assets/sprites/jersey.png",
    "./assets/sprites/juke-left.png",
    "./assets/sprites/juke-right.png",
    "./assets/sprites/jump-catch.png",
    "./assets/sprites/pass-rush.png",
    "./assets/sprites/point-to-crowd.png",
    "./assets/sprites/portrait.png",
    "./assets/sprites/run-after-catch.png",
    "./assets/sprites/run.png",
    "./assets/sprites/secure-catch.png",
    "./assets/sprites/spin.png",
    "./assets/sprites/sprint.png",
    "./assets/sprites/tackle.png",
    "./assets/sprites/touchdown.png"
];


// Install and cache the core game files.

self.addEventListener("install", event => {

    event.waitUntil(
        caches.open(CACHE_NAME).then(cache =>
            cache.addAll(CORE_FILES)
        )
    );
});

// Remove outdated game caches.

self.addEventListener("activate", event => {

    event.waitUntil(

        caches.keys().then(keys =>

            Promise.all(

                keys
                    .filter(key =>
                        key.startsWith(CACHE_PREFIX) &&
                        key !== CACHE_NAME
                    )
                    .map(key => caches.delete(key))
            )

        ).then(() => self.clients.claim())
    );
});

// Serve cached game files, including offline.

self.addEventListener("fetch", event => {

    const request = event.request;
    const url = new URL(request.url);

    if (
        request.method !== "GET" ||
        url.origin !== self.location.origin ||
        !url.href.startsWith(self.registration.scope)
    ) {
        return;
    }

    event.respondWith((async () => {

        const cache = await caches.open(CACHE_NAME);

        const cached = request.mode === "navigate"
            ? await cache.match("./index.html")
            : await cache.match(request);

        if (cached) {
            return cached;
        }

        try {

            const response = await fetch(request);

            if (response.ok) {
                await cache.put(request, response.clone());
            }

            return response;

        } catch {

            return new Response("Offline resource unavailable", {
                status: 503,
                headers: {
                    "Content-Type": "text/plain"
                }
            });
        }

    })());
});
