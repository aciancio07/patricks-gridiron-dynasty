
"use strict";

/* ==========================================
   MILESTONE 7.1
   ACHIEVEMENT ENGINE
   ========================================== */

const Achievements = (() => {

    /* ======================================
       CAREER DATA HELPERS
       ====================================== */

    function seasons(career) {

        return [
            ...(career.seasonHistory || []),
            {
                ...career.season,
                stage: career.stage,
                teamId: career.teamId
            }
        ];
    }

    function games(career) {

        return seasons(career).flatMap(season =>
            (season.schedule || []).filter(
                game => game.played
            )
        );
    }

    function stat(career, key) {

        return Number(career.stats?.[key] || 0);
    }


    /* ======================================
       ACHIEVEMENT DEFINITIONS
       ====================================== */

    const definitions = [

        {
            id: "first-steps",
            name: "First Steps",
            icon: "🏈",
            description: "Complete your first career game.",
            target: 1,
            progress: c => stat(c, "games")
        },

        {
            id: "first-catch",
            name: "First Catch",
            icon: "🙌",
            description: "Record your first reception.",
            target: 1,
            progress: c => stat(c, "receptions")
        },

        {
            id: "touchdown-machine",
            name: "Touchdown Machine",
            icon: "🔥",
            description: "Score 10 career receiving touchdowns.",
            target: 10,
            progress: c => stat(c, "receivingTouchdowns")
        },

        {
            id: "century-club",
            name: "Century Club",
            icon: "💯",
            description: "Record 100 receiving yards in one game.",
            target: 100,
            progress: c => Math.max(
                0,
                ...games(c).map(g =>
                    Math.round(g.stats?.receivingYards || 0)
                )
            )
        },

        {
            id: "sack-attack",
            name: "Sack Attack",
            icon: "💥",
            description: "Record 10 career sacks.",
            target: 10,
            progress: c => stat(c, "sacks")
        },

        {
            id: "defensive-nightmare",
            name: "Defensive Nightmare",
            icon: "🛡️",
            description: "Record 50 career tackles.",
            target: 50,
            progress: c => stat(c, "tackles")
        },

        {
            id: "pick-six",
            name: "Pick Six",
            icon: "⚡",
            description: "Return an interception for a touchdown.",
            target: 1,
            progress: c => stat(c, "pickSixes")
        },

        {
            id: "two-way-threat",
            name: "Two-Way Threat",
            icon: "⚔️",
            description: "Score on offense and defense in the same game.",
            target: 1,
            progress: c => games(c).some(g =>
                (g.stats?.receivingTouchdowns || 0) > 0 &&
                (g.stats?.defensiveTouchdowns || 0) > 0
            ) ? 1 : 0
        },

        {
            id: "perfect-season",
            name: "Perfect Season",
            icon: "⭐",
            description: "Finish the regular season undefeated.",
            target: 8,
            progress: c => Math.max(
                0,
                ...seasons(c).map(s => {

                    const regular = (s.schedule || [])
                        .filter(g => !g.playoff)
                        .slice(0, 8);

                    if (regular.some(
                        g => g.played && g.result === "L"
                    )) return 0;

                    return regular.filter(
                        g => g.played && g.result === "W"
                    ).length;
                })
            )
        },

        {
            id: "championship-dna",
            name: "Championship DNA",
            icon: "🏆",
            description: "Win your first championship.",
            target: 1,
            progress: c => stat(c, "championships")
        },

        {
            id: "college-bound",
            name: "College Bound",
            icon: "🎓",
            description: "Accept a college scholarship.",
            target: 1,
            progress: c =>
                ["college", "professional"].includes(c.stage)
                    ? 1 : 0
        },

        {
            id: "draft-day",
            name: "Draft Day",
            icon: "📣",
            description: "Enter the professional league.",
            target: 1,
            progress: c =>
                c.stage === "professional" ? 1 : 0
        },

        {
            id: "dynasty-legend",
            name: "Dynasty Legend",
            icon: "👑",
            description: "Reach Level 50.",
            target: 50,
            progress: c => c.progression.level
        },

        {
            id: "immortal",
            name: "Immortal",
            icon: "🏛️",
            description: "Retire as a Hall of Famer.",
            target: 1,
            progress: c =>
                c.retired && c.retirement?.hallOfFame
                    ? 1 : 0
        }

    ];



    /* ======================================
       MILESTONE 7.3
       MOM'S SECRET ACHIEVEMENT
       ====================================== */

    const secretAchievement = {
        id: "more-than-a-game",
        name: "More Than a Game",
        icon: "❤️",
        message:
            "No matter how many touchdowns you score, " +
            "tackles you make, or championships you win, " +
            "nothing makes me prouder than the young man " +
            "you're becoming. Keep working hard, " +
            "believing in yourself, and chasing your dreams. " +
            "I'll always be your biggest fan."
    };

    function hasSecret(career) {

        return (career.achievements || []).some(
            a => a.id === secretAchievement.id
        );
    }

    function unlockSecret(career) {

        if (
            hasSecret(career) ||
            stat(career, "championships") < 1
        ) return null;

        const achievement = {
            id: secretAchievement.id,
            name: secretAchievement.name,
            earnedAt: new Date().toISOString(),
            stage: career.stage,
            year: career.season.year,
            secret: true
        };

        career.achievements.push(achievement);

        return achievement;
    }

    function showSecret(container, celebrate = false) {

        const career = Career.getCurrent();

        if (!career || !hasSecret(career)) return;

        if (document.querySelector("#mom-secret-overlay")) {
            return;
        }

        const overlay = document.createElement("div");

        overlay.id = "mom-secret-overlay";
        overlay.className = "mom-secret-overlay";

        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute(
            "aria-labelledby",
            "mom-secret-title"
        );

        const previousFocus = document.activeElement;

        const confetti = celebrate
            ? Array.from({ length: 65 }, () => {

                const colors = [
                    "#ffdb70",
                    "#d4af37",
                    "#ffffff",
                    "#b51f32",
                    "#f2c15b"
                ];

                const color = colors[
                    Math.floor(
                        Math.random() * colors.length
                    )
                ];

                return `
                    <span class="mom-confetti-piece"
                        style="
                            left:${Math.random() * 100}%;
                            background:${color};
                            animation-delay:${Math.random() * 2}s;
                            animation-duration:${3 + Math.random() * 3}s;
                            --drift:${Math.random() * 160 - 80}px;
                        ">
                    </span>
                `;

            }).join("")
            : "";

        overlay.innerHTML = `

            <div class="mom-confetti"
                aria-hidden="true">
                ${confetti}
            </div>

            <section class="mom-secret-card">

                <div class="mom-secret-trophy">
                    🏆
                </div>

                <p class="mom-secret-eyebrow">

                    ${celebrate
                ? "SECRET ACHIEVEMENT UNLOCKED"
                : "A MESSAGE FROM MOM"}

                </p>

                <h2 id="mom-secret-title">
                    MORE THAN A GAME
                </h2>

                <div class="mom-secret-subtitle">
                    PATRICK #20
                </div>

                <div class="mom-secret-divider"></div>

                <p class="mom-secret-message">
                    ${secretAchievement.message}
                </p>

                <p class="mom-secret-signature">
                    Love, Mom ❤️
                </p>

                <div class="mom-secret-divider"></div>

                <p class="mom-secret-keepsake">
                    A message to keep forever.
                </p>

                <button class="mom-secret-close"
                    id="mom-secret-close">
                    ${celebrate
                ? "CONTINUE MY LEGACY"
                : "BACK TO ACHIEVEMENTS"}
                </button>

            </section>

        `;

        function close() {

            if (celebrate) {

                const secret = career.achievements.find(
                    a => a.id === "more-than-a-game"
                );

                if (secret) {
                    secret.celebrationSeen = true;
                    Career.save();
                }
            }

            overlay.remove();

            document.removeEventListener(
                "keydown", handleKey
            );

            if (previousFocus?.isConnected) {
                previousFocus.focus();
            }
        }

        function handleKey(event) {

            if (event.key === "Escape") {
                close();
            }

            if (event.key === "Tab") {

                event.preventDefault();

                overlay.querySelector(
                    "#mom-secret-close"
                ).focus();
            }
        }

        document.body.appendChild(overlay);

        GridironAudio.play("secret");

        const closeButton = overlay.querySelector(
            "#mom-secret-close"
        );

        closeButton.onclick = close;

        document.addEventListener(
            "keydown", handleKey
        );

        closeButton.focus();
    }

    function renderSecretCard(career) {

        if (!hasSecret(career)) {

            return `

                <section class="achievement-card achievement-locked">

                    <div class="achievement-icon">
                        🔒
                    </div>

                    <div class="achievement-info">

                        <h3>SECRET ACHIEVEMENT</h3>

                        <p>Keep chasing greatness...</p>

                        <small>???</small>

                    </div>

                </section>

            `;
        }

        return `

            <section class="achievement-card
                achievement-earned mom-achievement-card">

                <div class="achievement-icon">
                    ❤️
                </div>

                <div class="achievement-info">

                    <h3>More Than a Game</h3>

                    <p>A special message from Mom.</p>

                    <small>✓ UNLOCKED</small>

                    <button class="mom-read-message"
                        id="mom-read-message">

                        READ MESSAGE ❤️

                    </button>

                </div>

            </section>

        `;
    }


    /* ======================================
       ACHIEVEMENT TRACKING
       ====================================== */

    function sync(career) {

        if (!career) return [];

        if (!Array.isArray(career.achievements)) {

            career.achievements = [];
        }

        const newlyUnlocked = [];

        definitions.forEach(definition => {

            const alreadyEarned =
                career.achievements.some(
                    a => a.id === definition.id
                );

            if (alreadyEarned) return;

            const progress =
                definition.progress(career);

            if (progress >= definition.target) {

                const achievement = {
                    id: definition.id,
                    name: definition.name,
                    earnedAt: new Date().toISOString(),
                    stage: career.stage,
                    year: career.season.year
                };

                career.achievements.push(achievement);

                newlyUnlocked.push(achievement);
            }
        });

        const secret = unlockSecret(career);

        if (secret) {
            newlyUnlocked.push(secret);
        }

        return newlyUnlocked;
    }

    function getProgress(career, definition) {

        const earned = (
            career.achievements || []
        ).find(a => a.id === definition.id);

        const progress = earned
            ? definition.target
            : Math.min(
                definition.target,
                Math.max(
                    0,
                    definition.progress(career)
                )
            );

        return {
            earned: Boolean(earned),
            earnedAt: earned?.earnedAt || null,
            progress,
            target: definition.target,
            percent: progress / definition.target * 100
        };
    }

    function count(career) {

        return definitions.filter(definition =>
            (career.achievements || []).some(
                a => a.id === definition.id
            )
        ).length;
    }


    /* ======================================
       ACHIEVEMENT NOTIFICATIONS
       ====================================== */

    function notify(container, achievements) {

        if (!achievements.length) return;

        const section =
            document.createElement("section");

        section.className =
            "achievement-notifications";

        section.innerHTML = `

            <h3>🏆 ACHIEVEMENT UNLOCKED!</h3>

            ${achievements.map(achievement => {

            const definition = definitions.find(
                d => d.id === achievement.id
            );

            return `

                    <div class="achievement-notification">

                        <span>
                            ${definition?.icon || "🏆"}
                        </span>

                        <div>
                            <strong>
                                ${achievement.name}
                            </strong>

                            <small>
                                ${definition?.description || ""}
                            </small>
                        </div>

                    </div>

                `;

        }).join("")}

            <button class="secondary"
                id="dismiss-achievements">
                AWESOME!
            </button>

        `;

        container.prepend(section);

        section.querySelector(
            "#dismiss-achievements"
        ).onclick = () => section.remove();
    }


    /* ======================================
       ACHIEVEMENT COLLECTION SCREEN
       ====================================== */

    function render(container, career, onBack) {

        const earnedCount = count(career);

        container.innerHTML = `

            <div class="career-heading">

                <h2>ACHIEVEMENTS</h2>

                <p>
                    PATRICK #20 · CAREER ${career.slot + 1}
                </p>

            </div>

            <section class="career-card achievement-summary">

                <h2>
                    ${earnedCount} / ${definitions.length}
                </h2>

                <p>ACHIEVEMENTS UNLOCKED</p>

                <div class="achievement-progress">

                    <div style="width:
                        ${earnedCount / definitions.length * 100}%">
                    </div>

                </div>

            </section>

            <div class="achievement-grid">

                ${definitions.map(definition => {

            const progress =
                getProgress(career, definition);

            return `

                        <section class="achievement-card
                            ${progress.earned
                    ? "achievement-earned"
                    : "achievement-locked"}">

                            <div class="achievement-icon">
                                ${definition.icon}
                            </div>

                            <div class="achievement-info">

                                <h3>${definition.name}</h3>

                                <p>${definition.description}</p>

                                <div class="achievement-progress">

                                    <div style="width:
                                        ${progress.percent}%">
                                    </div>

                                </div>

                                <small>

                                    ${progress.earned
                    ? "✓ UNLOCKED"
                    : Math.round(progress.progress) +
                    " / " + progress.target}

                                </small>

                            </div>

                        </section>

                    `;

        }).join("")}

                ${renderSecretCard(career)}

            </div>

            <button class="secondary"
                id="achievement-back">
                BACK TO HEADQUARTERS
            </button>

        `;

        container.querySelector(
            "#achievement-back"
        ).onclick = onBack;

        const readMessage = container.querySelector(
            "#mom-read-message"
        );

        if (readMessage) {

            readMessage.onclick = () =>
                showSecret(container, false);
        }
    }


    /* ======================================
       HEADQUARTERS INTEGRATION
       ====================================== */

    function mount(container) {

        const career = Career.getCurrent();

        if (!career) return;

        const newlyUnlocked = sync(career);

        if (newlyUnlocked.length) {

            Career.save();
        }

        const section =
            document.createElement("section");

        section.className =
            "career-card achievement-hq";

        section.innerHTML = `

            <h3>🏆 ACHIEVEMENTS</h3>

            <p>
                ${count(career)} / ${definitions.length}
                unlocked
            </p>

            <div class="achievement-progress">

                <div style="width:
                    ${count(career) / definitions.length * 100}%">
                </div>

            </div>

            <button class="action"
                id="career-achievements">
                VIEW ACHIEVEMENTS
            </button>

        `;

        container.appendChild(section);

        section.querySelector(
            "#career-achievements"
        ).onclick = () => {

            render(container, career, () =>
                Career.renderDashboard(container)
            );
        };

        notify(
            container,
            newlyUnlocked.filter(a => !a.secret)
        );

        const secret = career.achievements.find(
            a => a.id === "more-than-a-game"
        );

        if (secret && !secret.celebrationSeen) {

            showSecret(container, true);
        }
    }

    return {
        definitions,
        seasons,
        games,
        sync,
        getProgress,
        count,
        notify,
        render,
        mount,
        hasSecret,
        unlockSecret,
        showSecret
    };

})();
