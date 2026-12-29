
"use strict";

/* ==========================================
   MILESTONE 7.2
   CHRISTMAS POWER-UPS
   ========================================== */

const PowerUps = (() => {

    const definitions = [

        {
            id: "reindeer",
            name: "REINDEER RUSH",
            icon: "⚡",
            duration: 6,
            color: "#ffdb70"
        },

        {
            id: "frozen",
            name: "FROZEN DEFENSE",
            icon: "❄️",
            duration: 5,
            color: "#87ceeb"
        },

        {
            id: "spirit",
            name: "CHRISTMAS SPIRIT",
            icon: "🎄",
            duration: 0,
            color: "#49c878"
        },

        {
            id: "golden",
            name: "GOLDEN FOOTBALL",
            icon: "⭐",
            duration: 15,
            color: "#d4af37"
        },

        {
            id: "mystery",
            name: "MYSTERY PRESENT",
            icon: "🎁",
            duration: 0,
            color: "#e94b62"
        }

    ];

    function randomDelay() {
        return 8 + Math.random() * 7;
    }

    function create(enabled = false) {

        return {
            enabled: Boolean(enabled),
            present: null,
            active: null,
            remaining: 0,
            spawnTimer: randomDelay(),
            collected: 0,
            bonusPoints: 0
        };
    }

    function getDefinition(id) {

        return definitions.find(
            item => item.id === id
        );
    }

    function activate(state, id, player, announce) {

        if (!state.enabled) return false;

        let definition = getDefinition(id);

        if (!definition) return false;

        if (definition.id === "mystery") {

            const choices = definitions.filter(
                item => item.id !== "mystery"
            );

            definition = choices[
                Math.floor(Math.random() * choices.length)
            ];

            announce(
                "🎁 MYSTERY PRESENT: " +
                definition.name,
                2.5
            );

        } else {

            announce(
                definition.icon + " " + definition.name,
                2.5
            );
        }

        state.collected++;

        GridironAudio.play("powerup");

        if (definition.id === "spirit") {

            player.stamina = 100;

            return true;
        }

        state.active = definition.id;
        state.remaining = definition.duration;

        return true;
    }

    function spawn(state, player) {

        if (!state.enabled) return false;

        const definition = definitions[
            Math.floor(
                Math.random() * definitions.length
            )
        ];

        const direction =
            player.x < 60 ? 1 : -1;

        state.present = {

            id: definition.id,

            x: Math.max(
                12,
                Math.min(
                    108,
                    player.x +
                    direction * (8 + Math.random() * 10)
                )
            ),

            y: Math.max(
                4,
                Math.min(
                    49,
                    player.y + Math.random() * 16 - 8
                )
            ),

            age: 0
        };

        return true;
    }

    function update(state, player, dt, announce) {

        if (!state.enabled) return;

        if (state.active) {

            state.remaining = Math.max(
                0,
                state.remaining - dt
            );

            if (state.remaining === 0) {

                state.active = null;
            }
        }

        if (state.present) {

            state.present.age += dt;

            const distance = Math.hypot(
                player.x - state.present.x,
                player.y - state.present.y
            );

            if (distance <= 3) {

                activate(
                    state,
                    state.present.id,
                    player,
                    announce
                );

                state.present = null;
                state.spawnTimer = randomDelay();

            } else if (state.present.age >= 12) {

                state.present = null;
                state.spawnTimer = randomDelay();
            }

        } else {

            state.spawnTimer -= dt;

            if (state.spawnTimer <= 0) {

                spawn(state, player);
            }
        }
    }

    function sprintMultiplier(state) {

        return state.enabled &&
            state.active === "reindeer"
            ? 1.35
            : 1;
    }

    function opponentMultiplier(state) {

        return state.enabled &&
            state.active === "frozen"
            ? 0.5
            : 1;
    }

    function scoreTouchdown(state, announce) {

        if (
            !state.enabled ||
            state.active !== "golden"
        ) return 0;

        state.bonusPoints += 7;
        state.active = null;
        state.remaining = 0;

        announce(
            "⭐ GOLDEN TOUCHDOWN! +7 BONUS POINTS",
            3
        );

        return 7;
    }

    function draw(ctx, state, project) {

        if (!state.enabled || !state.present) return;

        const present = state.present;

        const definition =
            getDefinition(present.id);

        const position = project(
            present.x,
            present.y
        );

        const bob =
            Math.sin(present.age * 4) * 4;

        ctx.save();

        ctx.translate(
            position.x,
            position.y - 15 + bob
        );

        // Glowing ground marker

        ctx.fillStyle = "rgba(255,219,112,0.18)";

        ctx.beginPath();
        ctx.ellipse(
            0, 18, 23, 9,
            0, 0, Math.PI * 2
        );
        ctx.fill();

        // Present box

        ctx.shadowColor = definition.color;
        ctx.shadowBlur = 14;

        ctx.fillStyle = definition.color;
        ctx.fillRect(-13, -9, 26, 24);

        ctx.shadowBlur = 0;

        // Ribbon

        ctx.fillStyle = "#fff1c4";
        ctx.fillRect(-3, -9, 6, 24);
        ctx.fillRect(-13, 0, 26, 5);

        // Lid

        ctx.fillStyle = definition.color;
        ctx.fillRect(-15, -13, 30, 6);

        ctx.fillStyle = "#fff1c4";
        ctx.fillRect(-3, -13, 6, 6);

        // Bow

        ctx.strokeStyle = "#fff1c4";
        ctx.lineWidth = 3;

        ctx.beginPath();

        ctx.moveTo(0, -13);
        ctx.bezierCurveTo(
            -23, -28,
            -20, -5,
            0, -13
        );

        ctx.bezierCurveTo(
            20, -5,
            23, -28,
            0, -13
        );

        ctx.stroke();

        // Floating power-up icon

        ctx.font = "20px Arial";
        ctx.textAlign = "center";

        ctx.fillText(
            definition.icon,
            0,
            -31
        );

        ctx.restore();
    }


    function renderHUD(element, state) {

        if (!element) return;

        element.hidden = !state.enabled;

        if (!state.enabled) return;

        const definition =
            getDefinition(state.active);

        const descriptions = {

            reindeer: "+35% SPRINT SPEED",

            frozen: "OPPONENTS AT HALF SPEED",

            golden: "NEXT TOUCHDOWN: +7 BONUS"
        };

        element.classList.toggle(
            "powerup-active",
            Boolean(definition)
        );

        element.style.borderColor = definition
            ? definition.color
            : "";

        const html = `

            <div class="powerup-status">

                ${definition ? `

                    <strong style="color:${definition.color}">
                        ${definition.icon}
                        ${definition.name}
                    </strong>

                    <b class="powerup-countdown">
                        ${Math.ceil(state.remaining)}s
                    </b>

                ` : `

                    <span>
                        🎁 CHRISTMAS POWER-UPS
                    </span>

                `}

            </div>

            ${definition ? `

                <div class="powerup-timer">

                    <div style="
                        width:${state.remaining /
                definition.duration * 100}%;
                        background:${definition.color}
                    "></div>

                </div>

                <div class="powerup-description">
                    ${descriptions[definition.id] || ""}
                </div>

            ` : `

                <div class="powerup-description">
                    ${state.present
                ? "GIFT ON THE FIELD!"
                : "WATCH FOR PRESENTS"}
                </div>

            `}

            <div class="powerup-stats">

                <span>
                    GIFTS: ${state.collected}
                </span>

                <strong>
                    BONUS: +${state.bonusPoints}
                </strong>

            </div>
        `;

        if (element._lastPowerupHTML !== html) {

            element.innerHTML = html;

            element._lastPowerupHTML = html;
        }
    }

    return {
        definitions,
        create,
        activate,
        spawn,
        update,
        sprintMultiplier,
        opponentMultiplier,
        scoreTouchdown,
        draw,
        renderHUD
    };

})();
