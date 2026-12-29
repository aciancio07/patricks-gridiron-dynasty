
"use strict";

/* ==========================================
   MILESTONE 8.5 — CAREER CELEBRATIONS
   ========================================== */

const Celebrations = (() => {

    function show(options = {}) {

        document.querySelector(
            "#career-celebration-overlay"
        )?.remove();

        const previousFocus = document.activeElement;

        const overlay = document.createElement("div");

        overlay.id = "career-celebration-overlay";
        overlay.className = "career-celebration-overlay";

        overlay.setAttribute("role", "dialog");
        overlay.setAttribute("aria-modal", "true");
        overlay.setAttribute(
            "aria-labelledby", "celebration-title"
        );

        overlay.style.setProperty(
            "--celebration-color",
            options.color || "#d4af37"
        );

        const colors = [
            "#ffdb70",
            "#ffffff",
            "#d4af37",
            options.color || "#a62334"
        ];

        const confetti = Array.from(
            { length: 55 },
            (_, index) => `

                <i class="celebration-confetti"
                    style="
                        --left:${Math.random() * 100}%;
                        --delay:${Math.random() * 1.5}s;
                        --duration:${2 + Math.random() * 2}s;
                        --rotation:${Math.random() * 720}deg;
                        --piece-color:${colors[index % colors.length]};
                    ">
                </i>

            `
        ).join("");

        overlay.innerHTML = `

            <div class="celebration-particles"
                aria-hidden="true">
                ${confetti}
            </div>

            <section class="celebration-card">

                <div class="celebration-brand">
                    GRIDIRON DYNASTY
                </div>

                <h2 id="celebration-title">
                    ${options.title || "CONGRATULATIONS!"}
                </h2>

                <div class="celebration-layout">

                    <div class="celebration-visual">

                        ${options.player ? `

                            <img
                                src="assets/sprites/idle.png"
                                alt="Patrick #20">

                        ` : `

                            <div class="celebration-symbol">
                                ${options.symbol || "🏆"}
                            </div>

                        `}

                    </div>

                    <div class="celebration-details">

                        <h3>${options.headline || ""}</h3>

                        <p>${options.subtitle || ""}</p>

                        <div class="celebration-rewards">

                            ${(options.rewards || []).map(
                                ([label, value]) => `

                                    <div>
                                        <small>${label}</small>
                                        <strong>${value}</strong>
                                    </div>

                                `
                            ).join("")}

                        </div>

                    </div>

                </div>

                <button class="action"
                    id="celebration-continue">

                    ${options.button || "CONTINUE →"}

                </button>

            </section>

        `;

        document.body.appendChild(overlay);

        const continueButton = overlay.querySelector(
            "#celebration-continue"
        );

        function close() {

            overlay.remove();

            if (previousFocus?.isConnected) {
                previousFocus.focus();
            }

            if (typeof options.onContinue === "function") {
                options.onContinue();
            }
        }

        continueButton.onclick = close;

        overlay.addEventListener("keydown", event => {

            if (event.key === "Escape") {
                event.preventDefault();
                close();
            }

            if (event.key === "Tab") {
                event.preventDefault();
                continueButton.focus();
            }
        });

        continueButton.focus();

        // Audio integration point for Milestone 8.6.

        document.dispatchEvent(
            new CustomEvent("gridiron-celebration", {
                detail: {
                    type: options.type || "achievement"
                }
            })
        );
    }

    function levelUp(career, levels, points, onContinue) {

        show({

            type: "level-up",

            title: "LEVEL UP!",

            symbol: career.progression.level,

            headline: Progression.rank(
                career.progression.level
            ).toUpperCase(),

            subtitle: `PATRICK #20 • ${
                levels > 1
                    ? levels + " LEVELS GAINED"
                    : "KEEP BUILDING YOUR LEGACY"
            }`,

            rewards: [
                ["SKILL POINTS EARNED", "+" + points],
                ["OVERALL RATING",
                    Progression.overall(career.progression)]
            ],

            onContinue
        });
    }

    function championship(career, onContinue) {

        const team = Teams.getTeam(
            career.stage,
            career.teamId
        );

        show({

            type: "championship",

            title: "CHAMPIONS!",

            symbol: "🏆",

            headline: team.name.toUpperCase(),

            subtitle: "PATRICK #20 • CHAMPIONSHIP WON",

            rewards: [
                ["BONUS XP", "+500"],
                ["CAREER TITLES",
                    career.stats.championships || 0]
            ],

            onContinue
        });
    }

    function signing(offer) {

        show({

            type: "signing",

            title: "NATIONAL SIGNING DAY",

            player: true,

            color: offer.color,

            headline: offer.name.toUpperCase(),

            subtitle: "PATRICK #20 • OFFICIALLY COMMITTED",

            rewards: [
                ["SCHOLARSHIP", "FULL"],
                ["NEXT CHAPTER", "COLLEGE"]
            ],

            button: "LET'S GO! →"
        });
    }

    function draft(career) {

        const draft = career.draft;

        const team = Teams.getTeam(
            career.stage,
            career.teamId
        );

        show({

            type: "draft",

            title: "YOU'VE BEEN DRAFTED!",

            player: true,

            color: team?.color,

            headline: draft.teamName.toUpperCase(),

            subtitle: "WELCOME TO PROFESSIONAL FOOTBALL",

            rewards: [
                ["ROUND", draft.round],
                ["PICK", draft.pick],
                ["OVERALL", "#" + draft.overallPick]
            ],

            button: "BEGIN THE NEXT CHAPTER →"
        });
    }

    function retirement(career, onContinue) {

        const hall = career.retirement.hallOfFame;

        show({

            type: hall ? "hall-of-fame" : "retirement",

            title: hall
                ? "HALL OF FAME"
                : "THE LEGACY LIVES ON",

            player: true,

            headline: "PATRICK #20",

            subtitle: hall
                ? "FOREVER A GRIDIRON LEGEND"
                : "CONGRATULATIONS ON YOUR CAREER",

            rewards: [
                ["VICTORIES", career.stats.wins || 0],
                ["CHAMPIONSHIPS",
                    career.stats.championships || 0],
                ["MVP AWARDS",
                    career.stats.mvpAwards || 0]
            ],

            onContinue
        });
    }

    return {
        show,
        levelUp,
        championship,
        signing,
        draft,
        retirement
    };

})();
