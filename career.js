
"use strict";

const Career = (() => {

    const STORAGE_KEY = "patrick-gridiron-careers-v1";

    let activeSlot = null;
    let current = null;

    function emptyStats() {
        return {
            games: 0,
            wins: 0,
            losses: 0,
            receptions: 0,
            receivingYards: 0,
            receivingTouchdowns: 0,
            tackles: 0,
            sacks: 0,
            tacklesForLoss: 0,
            forcedFumbles: 0,
            recoveries: 0,
            interceptions: 0,
            pickSixes: 0,
            defensiveTouchdowns: 0,
            championships: 0,
            mvpAwards: 0
        };
    }

    function createSeason(stage, teamId, year) {

        return {
            year,
            week: 1,
            wins: 0,
            losses: 0,
            completed: false,
            playoffRound: null,
            championship: false,
            schedule: Teams.createSchedule(stage, teamId),
            stats: emptyStats()
        };
    }

    function createCareer(slot) {

        return {
            version: 1,
            slot,
            playerName: "Patrick",
            jersey: 20,
            positions: ["WR", "DE"],
            stage: "highschool",
            teamId: "redhawks",
            difficulty: "easy",
            careerYear: 1,
            retired: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),

            progression: Progression.create(),

            stats: emptyStats(),

            season: createSeason(
                "highschool",
                "redhawks",
                1
            ),

            seasonHistory: [],
            trophies: [],
            achievements: [],
            unlockedStadiums: ["home"],
            unlockedUniforms: ["default"],

            activeGame: null
        };
    }

    function readSlots() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            if (Array.isArray(saved)) {

                return [0, 1, 2].map(
                    index => saved[index] || null
                );
            }

        } catch (error) {
            console.error("Career load error:", error);
        }

        return [null, null, null];
    }

    function writeSlots(slots) {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(slots)
            );

            return true;

        } catch (error) {

            console.error("Career save error:", error);

            alert(
                "Career could not be saved. " +
                "Check your browser storage settings."
            );

            return false;
        }
    }

    function save() {

        if (current === null || activeSlot === null) {
            return false;
        }

        current.updatedAt = new Date().toISOString();

        const slots = readSlots();

        slots[activeSlot] = current;

        return writeSlots(slots);
    }

    function startNew(slot) {

        if (!Number.isInteger(slot) ||
            slot < 0 || slot > 2) return null;

        const slots = readSlots();

        if (slots[slot]) return null;

        activeSlot = slot;
        current = createCareer(slot);

        if (!save()) {
            activeSlot = null;
            current = null;
            return null;
        }

        return current;
    }

    function load(slot) {

        const slots = readSlots();

        if (!slots[slot]) return null;

        activeSlot = slot;
        current = slots[slot];

        return current;
    }

    function remove(slot) {

        const slots = readSlots();

        slots[slot] = null;

        if (!writeSlots(slots)) return false;

        if (activeSlot === slot) {
            activeSlot = null;
            current = null;
        }

        return true;
    }

    function getCurrent() {
        return current;
    }

    function stageName(stage) {

        const names = {
            highschool: "High School",
            college: "College",
            professional: "Professional"
        };

        return names[stage] || stage;
    }

    function yearName(career) {

        if (career.stage === "professional") {
            return "Season " + career.season.year;
        }

        const years = [
            "Freshman",
            "Sophomore",
            "Junior",
            "Senior"
        ];

        return years[career.season.year - 1]
            || "Season " + career.season.year;
    }

    function slotScreen() {

        const slots = readSlots();

        return `
            <div class="career-heading">
                <h2>DYNASTY CAREER</h2>
                <p>Choose your legacy.</p>
            </div>

            <div class="career-slots">

                ${slots.map((career, index) => `

                    <article class="career-slot">

                        <small>
                            CAREER SLOT 0${index + 1}
                        </small>

                        ${career ? `

                            <h3>PATRICK #20</h3>

                            <p class="career-gold">
                                ${stageName(career.stage)}
                                · ${yearName(career)}
                            </p>

                            <div class="career-slot-stats">

                                <div>
                                    <small>LEVEL</small>
                                    <strong>
                                        ${career.progression.level}
                                    </strong>
                                </div>

                                <div>
                                    <small>RECORD</small>
                                    <strong>
                                        ${career.season.wins}–${career.season.losses}
                                    </strong>
                                </div>

                                <div>
                                    <small>OVR</small>
                                    <strong>
                                        ${Progression.overall(career.progression)}
                                    </strong>
                                </div>

                            </div>

                            <button
                                class="action"
                                data-career-load="${index}">
                                CONTINUE
                            </button>

                            <button
                                class="secondary career-delete"
                                data-career-delete="${index}">
                                Delete Career
                            </button>

                        ` : `

                            <div class="career-empty">+</div>

                            <h3>EMPTY SLOT</h3>

                            <p>Begin a new football legacy.</p>

                            <button
                                class="action"
                                data-career-new="${index}">
                                START CAREER
                            </button>

                        `}

                    </article>

                `).join("")}

            </div>
        `;
    }

    function dashboard() {

        if (!current) return slotScreen();

        const career = current;
        const progression = career.progression;
        const season = career.season;

        const team = Teams.getTeam(
            career.stage,
            career.teamId
        );

        const required = Progression.xpRequired(
            progression.level
        );

        const xpPercent = Math.min(
            100,
            progression.xp / required * 100
        );

        const nextGame = season.schedule.find(
            game => !game.played
        );

        return `

            <div class="career-heading">

                <h2>DYNASTY HEADQUARTERS</h2>

                <p>
                    ${stageName(career.stage)}
                    · ${yearName(career)}
                    · ${team ? team.name : "Free Agent"}
                </p>

            </div>

            <div class="career-dashboard">

                <section class="career-card">

                    <div class="career-player">

                        <img
                            src="assets/sprites/idle.png"
                            alt="Patrick #20">

                        <div>

                            <small>WR / DE</small>

                            <h2>PATRICK #20</h2>

                            <p class="career-gold">
                                ${Progression.rank(progression.level)}
                            </p>

                            <p>
                                LEVEL ${progression.level}
                                · OVR ${Progression.overall(progression)}
                            </p>

                        </div>

                    </div>

                    <div class="career-xp-track">
                        <div style="width:${xpPercent}%"></div>
                    </div>

                    <small>
                        ${progression.xp} / ${required} XP
                    </small>

                    <div class="career-slot-stats">

                        <div>
                            <small>WINS</small>
                            <strong>${season.wins}</strong>
                        </div>

                        <div>
                            <small>LOSSES</small>
                            <strong>${season.losses}</strong>
                        </div>

                        <div>
                            <small>TITLES</small>
                            <strong>
                                ${career.stats.championships}
                            </strong>
                        </div>

                    </div>

                    <label for="career-difficulty">
                        CAREER DIFFICULTY
                    </label>

                    <select id="career-difficulty">

                        ${["easy", "normal", "hard"]
                .map(value => `

                            <option
                                value="${value}"
                                ${career.difficulty === value
                        ? "selected" : ""}>
                                ${value.toUpperCase()}
                            </option>

                        `).join("")}

                    </select>

<button
    class="action"
    id="career-next-game"
    ${nextGame || career.activeGame ? "" : "disabled"}>

    ${career.activeGame
                ? "RESUME GAME"
                : nextGame
                    ? "NEXT GAME"
                    : "SEASON COMPLETE"}

</button>

                </section>

                <section class="career-card">

                    <h3>SEASON SCHEDULE</h3>

                    ${season.schedule.map(game => `

                        <div class="career-schedule-row
                            ${game.week === season.week
                            ? "career-current-week" : ""}">

                            <small>${game.playoff === "semifinal"
                            ? "SEMI"
                            : game.playoff === "championship"
                                ? "FINAL"
                                : "WK " + game.week}</small>

                            <span>
                                ${game.home ? "vs." : "@"}
                                ${game.opponent}
                            </span>

                            <strong>
                                ${game.played
                            ? `${game.result} ${game.playerScore}–${game.opponentScore}`
                            : game.week === season.week
                                ? "NEXT" : "—"}
                            </strong>

                        </div>

                    `).join("")}

                </section>

                <section class="career-card">

                    <h3>PLAYER DEVELOPMENT</h3>

                    <p class="career-gold">
                        ${progression.skillPoints}
                        AVAILABLE SKILL POINTS
                    </p>

                    ${Object.entries(progression.attributes)
                .map(([key, value]) => `

                        <div class="career-attribute">

                            <span>
                                ${Progression.attributeNames[key]}
                            </span>

                            <div class="career-attribute-track">

                                <div style="width:${value}%"></div>

                            </div>

                            <strong>${value}</strong>

                            <button
                                class="career-upgrade"
                                data-career-upgrade="${key}"
                                ${progression.skillPoints < 1 ||
                        value >= 99
                        ? "disabled" : ""}>
                                +
                            </button>

                        </div>

                    `).join("")}

                </section>

                <section class="career-card">

                    <h3>CAREER STATISTICS</h3>

                    ${[
                ["Games", career.stats.games],
                ["Receptions", career.stats.receptions],
                ["Receiving Yards", career.stats.receivingYards],
                ["Receiving TDs", career.stats.receivingTouchdowns],
                ["Tackles", career.stats.tackles],
                ["Sacks", career.stats.sacks],
                ["Tackles for Loss", career.stats.tacklesForLoss],
                ["Forced Fumbles", career.stats.forcedFumbles],
                ["Recoveries", career.stats.recoveries],
                ["Interceptions", career.stats.interceptions],
                ["Pick Sixes", career.stats.pickSixes || 0],
                ["Defensive TDs", career.stats.defensiveTouchdowns]
            ].map(([label, value]) => `

                        <div class="career-stat-row">

                            <span>${label}</span>

                            <strong>${Math.round(value)}</strong>

                        </div>

                    `).join("")}

                </section>

            </div>

            <div class="career-footer">

                <button
                    class="secondary"
                    id="career-change-slot">
                    Change Career
                </button>

                <small>PROGRESS SAVED AUTOMATICALLY</small>

            </div>
        `;
    }

    function renderSlots(container) {

        container.innerHTML = slotScreen();

        container.querySelectorAll(
            "[data-career-new]"
        ).forEach(button => {

            button.onclick = () => {

                const slot = Number(
                    button.dataset.careerNew
                );

                if (startNew(slot)) {
                    renderDashboard(container);
                }
            };
        });

        container.querySelectorAll(
            "[data-career-load]"
        ).forEach(button => {

            button.onclick = () => {

                const slot = Number(
                    button.dataset.careerLoad
                );

                if (load(slot)) {
                    renderDashboard(container);
                }
            };
        });

        container.querySelectorAll(
            "[data-career-delete]"
        ).forEach(button => {

            button.onclick = () => {

                const slot = Number(
                    button.dataset.careerDelete
                );

                const confirmed = confirm(
                    "Permanently delete this career? " +
                    "All progress in this slot will be lost."
                );

                if (confirmed && remove(slot)) {
                    renderSlots(container);
                }
            };
        });
    }



    /* ==========================================
       MILESTONE 8.4 — STATISTICS CENTER
       ========================================== */

    function getStatistics(career, scope) {

        if (scope === "lifetime") {
            return career.stats;
        }

        if (scope === "season") {
            return career.season.stats;
        }

        const totals = emptyStats();

        const games = career.season.schedule.filter(
            game => game.played &&
                (scope === "playoffs"
                    ? Boolean(game.playoff)
                    : !game.playoff)
        );

        games.forEach(game => {

            totals.games++;

            if (game.result === "W") totals.wins++;
            if (game.result === "L") totals.losses++;

            Object.entries(game.stats || {}).forEach(
                ([key, value]) => {

                    if (
                        key in totals &&
                        !["games", "wins", "losses"].includes(key)
                    ) {
                        totals[key] += Number(value) || 0;
                    }
                }
            );
        });

        return totals;
    }

    function renderStatistics(
        container,
        career,
        scope = "lifetime"
    ) {

        const stats = getStatistics(career, scope);

        const format = key =>
            Math.round(Number(stats[key]) || 0)
                .toLocaleString();

        const statRows = rows => rows.map(
            ([name, key]) => `

                <div class="career-stat-row">
                    <span>${name}</span>
                    <strong>${format(key)}</strong>
                </div>

            `
        ).join("");

        container.innerHTML = `

            <div class="stats-scope-tabs">

                ${[
                ["regular", "REGULAR SEASON"],
                ["playoffs", "PLAYOFFS"],
                ["season", "FULL SEASON"],
                ["lifetime", "LIFETIME"]
            ].map(([id, name]) => `

                    <button
                        class="secondary
                        ${scope === id ? "stats-tab-active" : ""}"
                        data-stats-scope="${id}">
                        ${name}
                    </button>

                `).join("")}

            </div>

            <div class="stats-summary">

                ${[
                ["GAMES", "games"],
                ["WINS", "wins"],
                ["LOSSES", "losses"]
            ].map(([name, key]) => `

                    <div>
                        <small>${name}</small>
                        <strong>${format(key)}</strong>
                    </div>

                `).join("")}

            </div>

            <div class="stats-columns">

                <section class="career-card">

                    <h3>OFFENSIVE STATS</h3>

                    ${statRows([
                ["Receptions", "receptions"],
                ["Receiving Yards", "receivingYards"],
                ["Receiving TDs", "receivingTouchdowns"]
            ])}

                </section>

                <section class="career-card">

                    <h3>DEFENSIVE STATS</h3>

                    ${statRows([
                ["Tackles", "tackles"],
                ["Sacks", "sacks"],
                ["Tackles for Loss", "tacklesForLoss"],
                ["Forced Fumbles", "forcedFumbles"],
                ["Recoveries", "recoveries"],
                ["Interceptions", "interceptions"],
                ["Pick Sixes", "pickSixes"],
                ["Defensive TDs", "defensiveTouchdowns"]
            ])}

                </section>

            </div>

            ${["lifetime", "season"].includes(scope) ? `

                <div class="stats-summary">

                    <div>
                        <small>CHAMPIONSHIPS</small>
                        <strong>${format("championships")}</strong>
                    </div>

                    <div>
                        <small>MVP AWARDS</small>
                        <strong>${format("mvpAwards")}</strong>
                    </div>

                </div>

            ` : ""}

            ${["regular", "playoffs"].includes(scope) &&
                career.season.schedule.some(game =>
                    game.played &&
                    !game.stats &&
                    (scope === "playoffs"
                        ? Boolean(game.playoff)
                        : !game.playoff)
                ) ? `

                    <p class="legacy-note">
                        Some older games do not contain
                        individual player statistics.
                    </p>

                ` : ""}

        `;

        container.querySelectorAll(
            "[data-stats-scope]"
        ).forEach(button => {

            button.onclick = () => {

                renderStatistics(
                    container,
                    career,
                    button.dataset.statsScope
                );
            };
        });
    }


    /* ==========================================
       MILESTONE 8.1 / 8.2
       DYNASTY HEADQUARTERS REDESIGN
       ========================================== */

    function organizeHeadquarters(container) {

        const career = current;

        if (!career) return;

        const dashboard = container.querySelector(
            ".career-dashboard"
        );

        if (!dashboard) return;

        const cards = Array.from(dashboard.children);

        const playerCard = cards[0];
        const scheduleCard = cards[1];
        const developmentCard = cards[2];
        const statsCard = cards[3];

        statsCard.classList.add("hq-statistics-card");

        renderStatistics(statsCard, career);

        scheduleCard.classList.add("hq-schedule-card");

        developmentCard.classList.add("hq-development-card");

        const league = container.querySelector(
            ".league-section"
        );

        const recruitment = container.querySelector(
            ".recruitment-status"
        );

        const legacy = container.querySelector(
            ".legacy-headquarters"
        );

        const locker = container.querySelector(
            ".locker-hq"
        );

        const achievements = container.querySelector(
            ".achievement-hq"
        );

        const footer = container.querySelector(
            ".career-footer"
        );

        const heading = container.querySelector(
            ".career-heading"
        );

        const team = Teams.getTeam(
            career.stage,
            career.teamId
        );

        const progression = career.progression;

        const season = career.season;

        const nextGame = season.schedule.find(
            game => !game.played
        );

        const standings = League.standings(career);

        const ranking = standings.findIndex(
            entry =>
                entry.teamId === career.teamId ||
                entry.id === career.teamId
        ) + 1;

        const difficulty = playerCard.querySelector(
            "#career-difficulty"
        );

        const difficultyLabel = playerCard.querySelector(
            'label[for="career-difficulty"]'
        );

        const playButton = playerCard.querySelector(
            "#career-next-game"
        );

        const hq = document.createElement("div");

        hq.className = "dynasty-hq";

        hq.innerHTML = `

            <div class="hq-heading">

                <div>
                    <small>GRIDIRON DYNASTY</small>
                    <h2>DYNASTY HQ</h2>
                </div>

                <div class="hq-season-label">
                    ${stageName(career.stage)}
                    <br>
                    ${yearName(career)}
                </div>

            </div>

            <div class="hq-main-grid">

                <section class="hq-card hq-player-card">

                    <div class="hq-player-profile">

                        <img
                            src="assets/sprites/idle.png"
                            alt="Patrick #20">

                        <div>

                            <small>WR / DE</small>

                            <h2>PATRICK #20</h2>

                            <strong>
                                ${team?.name || "Free Agent"}
                            </strong>

                            <p class="career-gold">
                                ${Progression.rank(
            progression.level
        )}
                            </p>

                        </div>

                    </div>

                    <div class="hq-metrics">

                        <div>
                            <small>LEVEL</small>
                            <strong>${progression.level}</strong>
                        </div>

                        <div>
                            <small>OVR</small>
                            <strong>
                                ${Progression.overall(progression)}
                            </strong>
                        </div>

                        <div>
                            <small>RECORD</small>
                            <strong>
                                ${season.wins}–${season.losses}
                            </strong>
                        </div>

                    </div>

                    <div class="hq-xp-label">
                        <span>CAREER XP</span>
                        <span>
                            ${progression.xp} /
                            ${Progression.xpRequired(
            progression.level
        )}
                        </span>
                    </div>

                    <div class="career-xp-track">

                        <div style="width:${Math.min(
            100,
            progression.xp /
            Progression.xpRequired(
                progression.level
            ) * 100
        )
            }%"></div>

                    </div>

                </section>

                <section class="hq-card hq-matchup-card">

                    <small class="hq-gold-label">

                        ${career.retired
                ? "CAREER COMPLETE"
                : nextGame
                    ? nextGame.playoff
                        ? nextGame.playoff.toUpperCase()
                        : "NEXT MATCHUP · WEEK " +
                        nextGame.week
                    : "SEASON COMPLETE"}

                    </small>

                    <div class="hq-matchup">

                        <div class="hq-team">

                            <div class="hq-team-mark"
                                style="color:${team?.color || "#fff"}">

                                ${(team?.name || "Patrick")
                .split(" ")
                .map(word => word[0])
                .join("")
                .slice(0, 3)}

                            </div>

                            <strong>
                                ${team?.name || "Patrick"}
                            </strong>

                        </div>

                        <span class="hq-versus">
                            ${nextGame ? "VS" : "🏆"}
                        </span>

                        <div class="hq-team">

                            <div class="hq-team-mark">

                                ${nextGame
                ? nextGame.opponent
                    .split(" ")
                    .map(word => word[0])
                    .join("")
                    .slice(0, 3)
                : "—"}

                            </div>

                            <strong>
                                ${nextGame?.opponent ||
            "Season Complete"}
                            </strong>

                        </div>

                    </div>

                    <div class="hq-ranking">

                        <span>LEAGUE RANKING</span>

                        <strong>
                            ${ranking > 0
                ? "#" + ranking +
                " OF " + standings.length
                : "—"}
                        </strong>

                    </div>

                    <div id="hq-game-controls"></div>

                </section>

            </div>

            <nav class="hq-navigation">

                <button data-hq-view="season">
                    <span>📅</span>
                    <strong>SEASON</strong>
                    <small>Schedule & standings</small>
                </button>

                <button data-hq-view="development">
                    <span>📈</span>
                    <strong>DEVELOPMENT</strong>
                    <small>
                        ${progression.skillPoints} skill points
                    </small>
                </button>

                <button data-hq-view="locker">
                    <span>👕</span>
                    <strong>LOCKER ROOM</strong>
                    <small>Player equipment</small>
                </button>

                <button data-hq-view="stats">
                    <span>📊</span>
                    <strong>PLAYER STATS</strong>
                    <small>Career performance</small>
                </button>

                <button data-hq-view="achievements">
                    <span>🏅</span>
                    <strong>ACHIEVEMENTS</strong>
                    <small>
                        ${Achievements.count(career)} /
                        ${Achievements.definitions.length}
                        unlocked
                    </small>
                </button>

                <button data-hq-view="legacy">
                    <span>🏆</span>
                    <strong>CAREER LEGACY</strong>
                    <small>Awards & future</small>
                </button>

            </nav>

            <div class="hq-footer">

                <div id="hq-slot-control"></div>

                <small>
                    CAREER SLOT ${activeSlot + 1}
                    · AUTOSAVED ✓
                </small>

            </div>

        `;

        container.prepend(hq);

        const gameControls = hq.querySelector(
            "#hq-game-controls"
        );

        // Move the original controls.
        // Their existing event handlers are preserved.

        if (difficultyLabel) {
            gameControls.appendChild(difficultyLabel);
        }

        gameControls.appendChild(difficulty);

        if (
            nextGame &&
            !career.activeGame &&
            !career.retired &&
            playButton.textContent.trim() === "NEXT GAME"
        ) {
            playButton.textContent =
                nextGame.playoff === "semifinal"
                    ? "PLAY SEMIFINAL"
                    : nextGame.playoff === "championship"
                        ? "PLAY CHAMPIONSHIP"
                        : "PLAY WEEK " + nextGame.week;
        }

        gameControls.appendChild(playButton);

        const changeSlot = footer?.querySelector(
            "#career-change-slot"
        );

        if (changeSlot) {
            hq.querySelector(
                "#hq-slot-control"
            ).appendChild(changeSlot);
        }

        const detail = document.createElement("div");

        detail.className = "hq-detail";
        detail.hidden = true;

        detail.innerHTML = `

            <div class="hq-detail-header">

                <button class="secondary"
                    id="hq-detail-back">
                    ← Dynasty HQ
                </button>

                <h2 id="hq-detail-title"></h2>

            </div>

            <div id="hq-detail-content"></div>

        `;

        container.appendChild(detail);

        const detailContent = detail.querySelector(
            "#hq-detail-content"
        );

        const views = {

            season: {
                title: "SEASON",
                sections: [scheduleCard, league]
            },

            development: {
                title: "PLAYER DEVELOPMENT",
                sections: [developmentCard]
            },

            stats: {
                title: "PLAYER STATISTICS",
                sections: [statsCard]
            },

            locker: {
                title: "LOCKER ROOM",
                sections: [locker]
            },

            achievements: {
                title: "ACHIEVEMENTS",
                sections: [achievements]
            },

            legacy: {
                title: "CAREER LEGACY",
                sections: [recruitment, legacy]
            }

        };

        const storage = document.createElement("div");

        storage.hidden = true;

        container.appendChild(storage);

        Object.values(views).forEach(view => {

            view.sections.filter(Boolean).forEach(
                section => storage.appendChild(section)
            );
        });

        // Preserve the original sections until
        // their controls have been relocated.

        dashboard.remove();
        heading?.remove();
        footer?.remove();

        function openView(name) {

            const view = views[name];

            if (!view) return;

            while (detailContent.firstChild) {

                storage.appendChild(
                    detailContent.firstChild
                );
            }

            detail.querySelector(
                "#hq-detail-title"
            ).textContent = view.title;

            view.sections.filter(Boolean).forEach(
                section => detailContent.appendChild(section)
            );

            hq.hidden = true;
            detail.hidden = false;

            container.closest(".panel")?.scrollTo(0, 0);
            window.scrollTo(0, 0);
        }

        detail.querySelector(
            "#hq-detail-back"
        ).onclick = () => {

            detail.hidden = true;
            hq.hidden = false;
        };

        hq.querySelectorAll(
            "[data-hq-view]"
        ).forEach(button => {

            button.onclick = () => {

                const view = button.dataset.hqView;

                // Open existing full-featured screens
                // directly where available.

                if (view === "locker") {

                    const existing = locker?.querySelector(
                        "#career-locker"
                    );

                    if (existing) {
                        existing.click();
                        return;
                    }
                }

                if (view === "achievements") {

                    const existing =
                        achievements?.querySelector(
                            "#career-achievements"
                        );

                    if (existing) {
                        existing.click();
                        return;
                    }
                }

                openView(view);
            };
        });
    }

    function renderDashboard(container) {

        if (current) {
            League.sync(current);
            Legacy.sync(current);
        }

        container.innerHTML = dashboard();
        if (current) {
            League.mount(container);
        }

        if (!current) {
            renderSlots(container);
            return;
        }

        container.querySelector(
            "#career-next-game"
        ).onclick = () => {

            CareerGame.open(container);
        };

        container.querySelector(
            "#career-difficulty"
        ).disabled = Boolean(current.activeGame);

        container.querySelector(
            "#career-change-slot"
        ).onclick = () => {

            if (save()) {
                renderSlots(container);
            }
        };

        container.querySelector(
            "#career-difficulty"
        ).onchange = event => {

            current.difficulty = event.target.value;

            save();
        };


        container.querySelectorAll(
            "[data-career-upgrade]"
        ).forEach(button => {

            button.onclick = () => {

                if (current.retired) return;

                if (Progression.upgrade(
                    current.progression,
                    button.dataset.careerUpgrade
                )) {

                    save();
                    renderDashboard(container);

                    container.querySelector(
                        '[data-hq-view="development"]'
                    )?.click();
                }
            };
        });

        Recruitment.mount(container);
        Legacy.mount(container);
        Locker.mount(container);
        Achievements.mount(container);
        organizeHeadquarters(container);
    }

    return {
        readSlots,
        startNew,
        load,
        remove,
        save,
        getCurrent,
        stageName,
        yearName,
        renderSlots,
        renderDashboard,
        renderStatistics
    };

})();
