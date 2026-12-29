"use strict";
const menu = document.querySelector("#menu"), panel = document.querySelector("#panel"), content = document.querySelector("#content");
const poses = ["idle", "run", "sprint", "juke-left", "juke-right", "spin", "catch", "jump-catch", "secure-catch", "run-after-catch", "defensive-stance", "pass-rush", "tackle", "touchdown", "fist-pump", "point-to-crowd", "championship"];
const label = s => s.split("-").map(word => word[0].toUpperCase() + word.slice(1)).join(" ");
const storeKey = "patrick-gridiron-v1";
function load() { try { return JSON.parse(localStorage.getItem(storeKey)) || {} } catch { return {} } }
let save = load(); function persist() { try { localStorage.setItem(storeKey, JSON.stringify(save)) } catch { } }
function tile(title, description, cls = "") { return `<article class="tile ${cls}"><strong>${title}</strong><small>${description}</small></article>` }
function header(title, description = "") { return `<h1>${title}</h1>${description ? `<p>${description}</p>` : ""}` }
const screens = {
    career: () => header("Dynasty Career", "Career gameplay will be added in the next development phases.") + '<div class="cards">' + tile("Rookie", "Level 1 • 0 XP") + tile("Championship", "Not yet started") + '</div>',
    quick: () => header("Quick Play", "Game modes will be implemented after the core field and controls are tested.") + '<div class="cards">' + ["Offense", "Defense", "Rushing", "Passing", "Kicking"].map(x => tile(x, "In development")).join("") + '</div>',
    training: () => header("Training Camp", "Character and animation preview — gameplay controls are not implemented yet.") + `<div class="preview"><div class="sprite-stage"><img id="pose" src="assets/sprites/idle.png" alt="Patrick in ready stance"></div><div class="pose-controls"><label for="pose-select">Player pose</label><select id="pose-select">${poses.map(p => `<option value="${p}">${label(p)}</option>`).join("")}</select><div><button class="secondary" id="prev-pose">Previous</button> <button class="action" id="next-pose">Next pose</button></div></div></div>`,
    locker: () => header("Locker Room", "Patrick's original red, black and white uniform.") + '<div class="preview"><div class="sprite-stage"><img src="assets/sprites/idle.png" alt="Patrick wearing jersey number 20"></div><div>' + tile("Home • #20", "Uniform customization will be added later.") + '</div></div>',
    stats: () => header("Player Stats", "Career statistics will populate when gameplay is implemented.") + '<div class="cards">' + ["Touchdowns", "Receptions", "Yards", "Tackles", "Sacks", "Games won"].map(x => `<article class="tile"><div class="stat">0</div><strong>${x}</strong></article>`).join("") + '</div>',
    trophies: () => header("Trophy Room", "Achievements will unlock through gameplay.") + '<div class="cards">' + ["First Touchdown", "Pass Rush Pro", "Team Captain", "Gridiron Legend"].map(x => tile(x, "🔒 Locked")).join("") + '</div>',
    stadiums: () => header("Stadiums") + '<div class="cards">' + tile("Christmas Gridiron", "Launch stadium selected • field in development", "available") + ["Frozen Tundra", "Midnight Snow Bowl", "Winter Championship Stadium"].map(x => tile(x, "🔒 Coming Soon")).join("") + '</div>',
    settings: () => header("Settings", "Your preference is saved on this device. Game audio will be connected in a later milestone.") + `<div class="tile"><label><input id="sound" type="checkbox" ${save.sound !== false ? "checked" : ""}> Sound enabled</label></div>`
};
let active = null;
function show(id) { if (!screens[id]) return; active = id; menu.hidden = true; panel.hidden = false; content.innerHTML = screens[id](); content.focus(); if (id === "training") { const sel = document.querySelector("#pose-select"); const change = () => { document.querySelector("#pose").src = `assets/sprites/${sel.value}.png`; document.querySelector("#pose").alt = label(sel.value) }; sel.addEventListener("change", change); for (const [button, delta] of [["prev-pose", -1], ["next-pose", 1]]) document.querySelector("#" + button).onclick = () => { sel.selectedIndex = (sel.selectedIndex + delta + poses.length) % poses.length; change() } } if (id === "settings") document.querySelector("#sound").onchange = e => { save.sound = e.target.checked; persist() } }
function back() { panel.hidden = true; menu.hidden = false; if (active) menu.querySelector(`[data-screen="${active}"]`)?.focus(); active = null }
menu.addEventListener("click", e => { const btn = e.target.closest("[data-screen]"); if (btn) show(btn.dataset.screen) }); document.querySelector("#back").onclick = back; document.addEventListener("keydown", e => { if (e.key === "Escape" && !panel.hidden) back() });


// =================================
// MILESTONE 2 - TRAINING CAMP
// =================================

const originalTraining = screens.training;

screens.training = () =>
    header(
        "Training Camp",
        "Practice your moves before entering Dynasty Career."
    ) +
    `
        <div class="training-actions">
            <button class="action" id="start-field">
                Start Football Drill
            </button>
            <button class="secondary" id="view-poses">
                Character Preview
            </button>
        </div>
        <div id="training-area"></div>
    `;

function openTraining() {
    Gridiron.stop();

    panel.classList.remove("game-active");

    active = "training";
    menu.hidden = true;
    panel.hidden = false;
    content.innerHTML = screens.training();

    document.querySelector("#start-field").onclick = () => {
        panel.classList.add("game-active");
        Gridiron.start(content);
    };

    document.querySelector("#view-poses").onclick = () => {
        const area = document.querySelector("#training-area");

        area.innerHTML = originalTraining();

        const sel = area.querySelector("#pose-select");

        function changePose() {
            const img = area.querySelector("#pose");

            img.src = `assets/sprites/${sel.value}.png`;
            img.alt = label(sel.value);
        }

        sel.onchange = changePose;

        area.querySelector("#prev-pose").onclick = () => {
            sel.selectedIndex =
                (sel.selectedIndex - 1 + poses.length) %
                poses.length;

            changePose();
        };

        area.querySelector("#next-pose").onclick = () => {
            sel.selectedIndex =
                (sel.selectedIndex + 1) % poses.length;

            changePose();
        };
    };
}

const originalShow = show;

show = function (id) {
    Gridiron.stop();
    panel.classList.remove("game-active");

    if (id === "training") {
        openTraining();
    } else {
        originalShow(id);
    }
};

const originalBack = back;

back = function () {
    Gridiron.stop();
    panel.classList.remove("game-active");
    originalBack();
};

document.querySelector("#back").onclick = back;


// =================================
// MILESTONE 3 - QUICK PLAY
// =================================

screens.quick = () =>
    header(
        "Quick Play",
        "Take the field and show what #20 can do."
    ) +
    `
        <div class="quick-play-options">

            <button class="action"
                    id="start-offense">
                RECEIVER CHALLENGE
            </button>

            <p>
                Run routes, catch passes,
                evade defenders and score touchdowns.
            </p>

            <button class="secondary" disabled>
                DEFENSIVE END — COMING SOON
            </button>

        </div>
    `;

const previousShow = show;

show = function (id) {

    previousShow(id);

    if (id === "quick") {

        const startOffense = document.querySelector(
            "#start-offense"
        );

        if (startOffense) {
            startOffense.onclick = () => {

                panel.classList.add("game-active");

                Gridiron.start(
                    content,
                    "offense"
                );
            };
        }
    }
};


// =================================
// MILESTONE 4 - DEFENSIVE END
// =================================

screens.quick = () =>

    header(
        "Quick Play",
        "Take the field and show what #20 can do."
    ) +

    `
    <div class="quick-play-options">

        <button class="action"
                id="start-offense">

            RECEIVER CHALLENGE

        </button>

        <p>
            Run routes, catch passes,
            evade defenders and score touchdowns.
        </p>

        <button class="action"
                id="start-defense">

            DEFENSIVE END CHALLENGE

        </button>

        <p>
            Break through blockers,
            sack quarterbacks,
            force turnovers and dominate the field.
        </p>

    </div>
    `;

const defensePreviousShow = show;

show = function (id) {

    defensePreviousShow(id);

    if (id === "quick") {

        const startDefense =
            document.querySelector("#start-defense");

        if (startDefense) {

            startDefense.onclick = () => {

                panel.classList.add("game-active");

                Gridiron.start(
                    content,
                    "defense"
                );
            };
        }
    }
};


// ==========================================
// MILESTONE 5.1 — DYNASTY CAREER
// ==========================================

const careerPreviousShow = show;

show = function (id) {

    if (id === "career") {

        Gridiron.stop();

        panel.classList.remove("game-active");

        active = "career";

        menu.hidden = true;
        panel.hidden = false;

        Career.renderSlots(content);

        return;
    }

    careerPreviousShow(id);
};


/* ==========================================
   MILESTONE 6.1
   MAIN MENU LOCKER ROOM
   ========================================== */

const lockerPreviousShow = show;

show = function (id) {

    if (id === "locker" || id === "locker-room") {

        Gridiron.stop();

        panel.classList.remove("game-active");

        active = id;

        menu.hidden = true;
        panel.hidden = false;

        Locker.open(content, () => back());

        return;
    }

    lockerPreviousShow(id);
};


/* ==========================================
   MILESTONE 8.1
   DYNAMIC SCREEN HEADER
   ========================================== */

const screenTitles = {
    career: "DYNASTY",
    quick: "QUICK PLAY",
    training: "TRAINING CAMP",
    locker: "LOCKER ROOM",
    "locker-room": "LOCKER ROOM",
    stats: "PLAYER STATS",
    trophies: "TROPHY ROOM",
    stadiums: "STADIUMS",
    settings: "SETTINGS"
};

const cosmeticPreviousShow = show;

show = function (id) {

    cosmeticPreviousShow(id);

    const tag = panel.querySelector(".tag");

    if (tag) {

        tag.textContent =
            screenTitles[id] || "GRIDIRON DYNASTY";
    }
};


/* ==========================================
   MILESTONE 8.4
   MAIN MENU CAREER COLLECTIONS
   ========================================== */

function openCareerCollection(type) {

    const isTrophyRoom = type === "trophies";

    const title = isTrophyRoom
        ? "DYNASTY TROPHY ROOM"
        : "PLAYER STATISTICS";

    const slots = Career.readSlots();

    content.innerHTML = `

        <div class="career-heading">
            <h2>${title}</h2>
            <p>Select a career to view its history.</p>
        </div>

        <div class="career-slots collection-slots">

            ${slots.map((career, index) => `

                <section class="career-slot">

                    <small>CAREER ${index + 1}</small>

                    ${career ? `

                        <img
                            class="collection-player"
                            src="assets/sprites/idle.png"
                            alt="Patrick #20">

                        <h3>PATRICK #20</h3>

                        <p>
                            ${Career.stageName(career.stage)}
                        </p>

                        <p class="career-gold">
                            ${career.retired
                ? "RETIRED"
                : Career.yearName(career)}
                        </p>

                        <div class="career-slot-stats">

                            <div>
                                <small>LEVEL</small>
                                <strong>
                                    ${career.progression.level}
                                </strong>
                            </div>

                            <div>
                                <small>OVR</small>
                                <strong>
                                    ${Progression.overall(
                    career.progression
                )}
                                </strong>
                            </div>

                            <div>
                                <small>TITLES</small>
                                <strong>
                                    ${career.stats.championships || 0}
                                </strong>
                            </div>

                        </div>

                        <button
                            class="action"
                            data-collection-slot="${index}">
                            ${isTrophyRoom
                ? "VIEW TROPHIES"
                : "VIEW STATS"}
                        </button>

                    ` : `

                        <div class="career-empty">+</div>

                        <h3>EMPTY SLOT</h3>

                        <p>No career saved.</p>

                        <button class="secondary" disabled>
                            UNAVAILABLE
                        </button>

                    `}

                </section>

            `).join("")}

        </div>

        <p class="legacy-note">
            Viewing a career does not change
            your active save slot.
        </p>

    `;

    content.querySelectorAll(
        "[data-collection-slot]"
    ).forEach(button => {

        button.onclick = () => {

            const career =
                slots[Number(button.dataset.collectionSlot)];

            if (!career) return;

            if (isTrophyRoom) {

                renderCareerTrophies(career, type);

            } else {

                content.innerHTML = `

                    <div class="hq-detail-header">

                        <button
                            class="secondary"
                            id="collection-back">
                            ← CAREERS
                        </button>

                        <h2>PLAYER STATISTICS</h2>

                    </div>

                    <div id="collection-statistics"></div>

                `;

                Career.renderStatistics(
                    content.querySelector(
                        "#collection-statistics"
                    ),
                    career
                );

                content.querySelector(
                    "#collection-back"
                ).onclick = () =>
                        openCareerCollection(type);
            }

            window.scrollTo(0, 0);
        };
    });
}

function renderCareerTrophies(career, type) {

    // Work on a detached copy.
    // Never load or save the selected career.

    const snapshot =
        JSON.parse(JSON.stringify(career));

    const awards = Legacy.sync(snapshot);

    const trophies = snapshot.trophies || [];

    const hall = Legacy.hallOfFame(snapshot);

    content.innerHTML = `

        <div class="hq-detail-header">

            <button
                class="secondary"
                id="collection-back">
                ← CAREERS
            </button>

            <h2>DYNASTY TROPHY ROOM</h2>

        </div>

        <div class="stats-summary">

            <div>
                <small>CHAMPIONSHIPS</small>
                <strong>${trophies.length}</strong>
            </div>

            <div>
                <small>INDIVIDUAL AWARDS</small>
                <strong>${awards.length}</strong>
            </div>

            <div>
                <small>HALL OF FAME</small>
                <strong>
                    ${snapshot.retirement?.hallOfFame
            ? "🏆"
            : hall.completed + "/" +
            hall.criteria.length}
                </strong>
            </div>

        </div>

        <div class="collection-trophy-grid">

            <section class="career-card">

                <h3>CHAMPIONSHIPS</h3>

                <div class="legacy-award-grid">

                    ${trophies.length
            ? trophies.map(trophy => `

                            <div class="legacy-award">

                                <div class="legacy-award-icon">
                                    🏆
                                </div>

                                <h3>${trophy.name}</h3>

                                <p>
                                    ${Teams.getTeam(
                trophy.stage,
                trophy.team
            )?.name || trophy.team}
                                </p>

                                <small>
                                    Season ${trophy.year}
                                </small>

                            </div>

                        `).join("")
            : "<p>No championships earned yet.</p>"}

                </div>

            </section>

            <section class="career-card">

                <h3>INDIVIDUAL AWARDS</h3>

                <div class="legacy-award-grid">

                    ${awards.length
            ? awards.map(award => `

                            <div class="legacy-award">

                                <div class="legacy-award-icon">
                                    ${award.type === "mvp"
                    ? "🏆" : "🏅"}
                                </div>

                                <h3>${award.name}</h3>

                                <p>
                                    ${Career.stageName(award.stage)}
                                </p>

                                <small>
                                    Season ${award.year}
                                </small>

                            </div>

                        `).join("")
            : "<p>No individual awards earned yet.</p>"}

                </div>

            </section>

        </div>

        <section class="career-card collection-hall">

            <h3>🏛️ HALL OF FAME</h3>

            <p class="career-gold">

                ${snapshot.retirement?.hallOfFame
            ? "HALL OF FAME INDUCTEE"
            : hall.eligible
                ? "ELIGIBLE FOR INDUCTION"
                : "ROAD TO THE HALL OF FAME"}

            </p>

            <div class="stats-columns">

                ${hall.criteria.map(item => `

                    <div class="career-stat-row">

                        <span>${item.name}</span>

                        <strong>
                            ${item.value >= item.target
                        ? "✓ "
                        : ""}
                            ${item.value} / ${item.target}
                        </strong>

                    </div>

                `).join("")}

            </div>

        </section>

    `;

    content.querySelector(
        "#collection-back"
    ).onclick = () => openCareerCollection(type);
}

const collectionPreviousShow = show;

show = function (id) {

    if (id === "trophies" || id === "stats") {

        Gridiron.stop();

        panel.classList.remove("game-active");

        active = id;

        menu.hidden = true;
        panel.hidden = false;

        const tag = panel.querySelector(".tag");

        if (tag) {
            tag.textContent = screenTitles[id];
        }

        openCareerCollection(id);

        window.scrollTo(0, 0);

        return;
    }

    collectionPreviousShow(id);
};


// ==========================================
// MILESTONE 8.6 — AUDIO SETTINGS
// ==========================================

function openAudioSettings() {

    Gridiron.stop();

    panel.classList.remove("game-active");

    active = "settings";
    menu.hidden = true;
    panel.hidden = false;

    const tag = panel.querySelector(".tag");

    if (tag) {
        tag.textContent = "SETTINGS";
    }

    const audio = GridironAudio.getSettings();

    content.innerHTML = `

        <section id="audio-settings">

            <div class="career-heading">
                <small>PERSONAL PREFERENCES</small>
                <h1>Game Settings</h1>
                <p>Customize your stadium experience.</p>
            </div>

            <div class="audio-settings-grid">

                <article class="career-card">

                    <h2>Master Audio</h2>

                    <label class="audio-toggle">

                        <input
                            id="audio-enabled"
                            type="checkbox"
                            ${audio.enabled ? "checked" : ""}
                        >

                        <span>Enable game sound</span>

                    </label>

                    <small>
                        Turn all game audio on or off.
                    </small>

                </article>

                <article class="career-card">

                    <h2>Stadium Atmosphere</h2>

                    <div class="audio-label">
                        <span>Crowd volume</span>
                        <strong id="crowd-value">
                            ${audio.crowd}%
                        </strong>
                    </div>

                    <input
                        id="crowd-volume"
                        type="range"
                        min="0"
                        max="100"
                        value="${audio.crowd}"
                        aria-label="Crowd volume"
                    >

                    <small>
    Background stadium ambience.
</small>

<button class="secondary" id="preview-crowd">
    Preview Crowd
</button>

                </article>

                <article class="career-card">

                    <h2>Sound Effects</h2>

                    <div class="audio-label">
                        <span>Effects volume</span>
                        <strong id="effects-value">
                            ${audio.effects}%
                        </strong>
                    </div>

                    <input
                        id="effects-volume"
                        type="range"
                        min="0"
                        max="100"
                        value="${audio.effects}"
                        aria-label="Sound effects volume"
                    >

                    <small>
                        Gameplay, celebrations and menu sounds.
                    </small>

                </article>

                <article class="career-card">

                    <h2>Audio Preview</h2>

                    <div class="audio-preview-buttons">

                        <button
                            class="secondary"
                            data-preview="touchdown">
                            Touchdown
                        </button>

                        <button
                            class="secondary"
                            data-preview="tackle">
                            Tackle
                        </button>

                        <button
                            class="secondary"
                            data-preview="powerup">
                            Christmas
                        </button>

                        <button
                            class="secondary"
                            data-preview="championship">
                            Championship
                        </button>

                    </div>

                </article>

            </div>

            <div class="audio-settings-footer">

                <small>
                    Preferences are automatically saved
                    on this device.
                </small>

                <button
                    class="secondary"
                    id="audio-reset">
                    Restore Defaults
                </button>

            </div>

        </section>
    `;

    const enabled = content.querySelector("#audio-enabled");
    const crowd = content.querySelector("#crowd-volume");
    const effects = content.querySelector("#effects-volume");
    const crowdPreview = content.querySelector("#preview-crowd");

    let previewingCrowd = false;

    crowdPreview.onclick = () => {

        GridironAudio.unlock();

        previewingCrowd = !previewingCrowd;

        if (previewingCrowd) {

            GridironAudio.startCrowd();

            crowdPreview.textContent = "Stop Crowd Preview";

        } else {

            GridironAudio.stopCrowd();

            crowdPreview.textContent = "Preview Crowd";
        }
    };
    enabled.onchange = () => {

        GridironAudio.unlock();

        GridironAudio.setSettings({
            enabled: enabled.checked
        });
    };

    crowd.oninput = () => {

        GridironAudio.setSettings({
            crowd: Number(crowd.value)
        });

        content.querySelector(
            "#crowd-value"
        ).textContent = crowd.value + "%";
    };

    effects.oninput = () => {

        GridironAudio.setSettings({
            effects: Number(effects.value)
        });

        content.querySelector(
            "#effects-value"
        ).textContent = effects.value + "%";
    };

    content.querySelectorAll(
        "[data-preview]"
    ).forEach(button => {

        button.onclick = () => {

            GridironAudio.unlock();

            GridironAudio.play(
                button.dataset.preview
            );
        };
    });

    content.querySelector("#audio-reset").onclick = () => {

        GridironAudio.setSettings({
            enabled: true,
            crowd: 35,
            effects: 70
        });

        openAudioSettings();
    };

    window.scrollTo(0, 0);
}

const audioPreviousShow = show;

show = function (id) {

    if (id === "settings") {

        openAudioSettings();

        return;
    }

    audioPreviousShow(id);
};


// ==========================================
// MILESTONE 8.7 — IPHONE APP CONFIGURATION
// ==========================================

const GameDevice = (() => {

    const isPhone =
        /iPhone|iPod|Android.*Mobile/i.test(
            navigator.userAgent
        );

    const portrait = window.matchMedia(
        "(orientation: portrait)"
    );

    const rotateScreen =
        document.querySelector("#rotate-screen");

    let wakeLock = null;
    let gameplayActive = false;
    let wakePending = false;

    function rotationBlocked() {
        return isPhone && portrait.matches;
    }

    function updateOrientation() {

        const blocked = rotationBlocked();

        rotateScreen.hidden = !blocked;

        document.body.classList.toggle(
            "rotation-blocked",
            blocked
        );

        document.querySelector("#app").inert = blocked;

        if (blocked) {

            releaseWakeLock();

        } else if (gameplayActive) {

            requestWakeLock();
        }
    }

    async function requestWakeLock() {

        if (
            !("wakeLock" in navigator) ||
            document.hidden ||
            rotationBlocked() ||
            !gameplayActive ||
            wakePending ||
            (wakeLock && !wakeLock.released)
        ) {
            return;
        }

        wakePending = true;

        try {

            const lock = await navigator.wakeLock.request(
                "screen"
            );

            if (
                !gameplayActive ||
                document.hidden ||
                rotationBlocked()
            ) {
                await lock.release();
                return;
            }

            wakeLock = lock;

            lock.addEventListener("release", () => {

                if (wakeLock === lock) {
                    wakeLock = null;
                }
            });

        } catch {

            // Gameplay continues if wake lock is unavailable.

        } finally {

            wakePending = false;
        }
    }

    function releaseWakeLock() {

        if (!wakeLock) return;

        const lock = wakeLock;

        wakeLock = null;

        lock.release().catch(() => { });
    }

    function startGameplay() {

        gameplayActive = true;

        requestWakeLock();
    }

    function stopGameplay() {

        gameplayActive = false;

        releaseWakeLock();
    }

    function shouldPause() {

        return document.hidden || rotationBlocked();
    }

    portrait.addEventListener(
        "change",
        updateOrientation
    );

    document.addEventListener(
        "visibilitychange",
        () => {

            if (document.hidden) {

                releaseWakeLock();

            } else {

                updateOrientation();
            }
        }
    );

    updateOrientation();

    return {
        startGameplay,
        stopGameplay,
        shouldPause
    };

})();


// ==========================================
// BETA SERVICE WORKER REGISTRATION
// ==========================================

const GAME_VERSION = "0.9.0 Beta";

if (
    "serviceWorker" in navigator &&
    location.protocol === "https:"
) {

    window.addEventListener("load", () => {

        navigator.serviceWorker.register("./sw.js")
            .then(() => {

                console.info(
                    "Gridiron Dynasty " +
                    GAME_VERSION +
                    " — Offline support registered."
                );
            })
            .catch(error => {

                console.warn(
                    "Offline support unavailable:",
                    error
                );
            });
    });
}
