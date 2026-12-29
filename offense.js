
"use strict";

// =================================
// MILESTONE 3 - OFFENSIVE GAMEPLAY
// =================================

const Offense = (() => {


    // Temporary automatic catching for gameplay testing.
    const AUTO_CATCH = true;
    const CATCH_RADIUS = 5;

    const difficulties = {
        easy: {
            defenders: 2,
            speed: 0.75,
            assistance: 10,
            protection: 1.5,
            catchWindow: 0.55
        },
        normal: {
            defenders: 3,
            speed: 1,
            assistance: 6,
            protection: 1,
            catchWindow: 0.65
        },
        hard: {
            defenders: 3,
            speed: 1.15,
            assistance: 3,
            protection: 0.8,
            catchWindow: 0.70
        }
    };

    const routes = [
        {
            name: "GO",
            points: [[0, 0], [12, 0], [32, 0]]
        },
        {
            name: "SLANT",
            points: [[0, 0], [7, 0], [22, -13]]
        },
        {
            name: "CURL",
            points: [[0, 0], [17, 0], [12, 4]]
        },
        {
            name: "POST",
            points: [[0, 0], [15, 0], [32, -14]]
        }
    ];

    function create() {
        return {
            phase: "ready",
            difficulty: "easy",
            route: null,
            routeIndex: 0,
            routePoints: [],
            routeProgress: 0,
            down: 1,
            firstDown: 22,
            lineOfScrimmage: 12,
            level: 1,
            plays: 0,
            targets: 0,
            receptions: 0,
            receivingYards: 0,
            touchdowns: 0,
            interceptions: 0,
            incompletions: 0,
            brokenTackles: 0,
            perfectCatches: 0,
            clock: 0,
            endTimer: 0,
            catchFlash: 0,
            catchPose: 0,
            catchType: "catch",
            evadeCooldown: 0,
            quarterback: { x: 7, y: 26.5 },
            defenders: [],
            pass: null,
            result: ""
        };
    }

    function prepare(state, player) {
        state.phase = "ready";
        state.clock = 0;
        state.endTimer = 0;
        state.pass = null;
        state.catchFlash = 0;
        state.catchPose = 0;
        state.evadeCooldown = 0;
        state.routeProgress = 0;
        state.result = "";

        state.route = routes[
            state.routeIndex % routes.length
        ];

        player.x = state.lineOfScrimmage;
        player.y = 32;
        player.ball = false;
        player.stamina = 100;
        player.pose = "idle";
        player.specialTime = 0;
        player.celebrating = 0;

        state.routePoints = state.route.points.map(
            ([x, y]) => ({
                x: Math.min(116, player.x + x),
                y: Math.max(3, Math.min(50, player.y + y))
            })
        );

        state.quarterback = {
            x: Math.max(2, state.lineOfScrimmage - 5),
            y: 26.5
        };


        state.defenders = [
            {
                x: Math.min(116, player.x + 12),
                y: player.y - 6,
                speed: 10,
                stunned: 0
            },
            {
                x: Math.min(116, player.x + 24),
                y: 17,
                speed: 11,
                stunned: 0
            },
            {
                x: Math.min(116, player.x + 30),
                y: 42,
                speed: 10,
                stunned: 0
            }
        ].slice(
            0,
            difficulties[state.difficulty].defenders
        );

    }

    function snap(state, announce) {
        if (state.phase !== "ready") return;

        state.phase = "route";
        state.clock = 0;
        state.plays++;

        announce("RUN YOUR ROUTE!", 1.5);
    }

    function nextRoute(state, player) {
        if (state.phase !== "ready") return;

        state.routeIndex++;
        prepare(state, player);
    }


    function throwPass(state, player, facing, announce) {

        if (state.phase !== "route") return;

        const targetX = Math.max(
            2,
            Math.min(117, player.x + facing.x * 5)
        );

        const targetY = Math.max(
            2,
            Math.min(51, player.y + facing.y * 5)
        );

        const distance = Math.hypot(
            targetX - state.quarterback.x,
            targetY - state.quarterback.y
        );

        state.pass = {
            fromX: state.quarterback.x,
            fromY: state.quarterback.y,
            toX: targetX,
            toY: targetY,
            x: state.quarterback.x,
            y: state.quarterback.y,
            elapsed: 0,
            duration: Math.max(
                0.9,
                Math.min(1.8, distance / 38)
            )
        };

        state.targets++;
        state.phase = "pass";

        announce("BALL IN THE AIR!", 1);
    }

    function finish(state, player, result, announce) {
        if (state.phase === "dead") return;

        const caught = player.ball;
        const gain = Math.max(
            0,
            Math.round(
                Math.min(player.x, 110) -
                state.lineOfScrimmage
            )
        );

        if (caught) {
            state.receivingYards += gain;
        }

        if (result === "TOUCHDOWN!") {
            state.touchdowns++;
            player.pose = "touchdown";
            player.celebrating = 0;

            state.lineOfScrimmage = 12;
            state.firstDown = 22;
            state.down = 1;

        } else if (result === "INTERCEPTED!") {
            state.interceptions++;
            state.lineOfScrimmage = 12;
            state.firstDown = 22;
            state.down = 1;

        } else {
            if (result === "INCOMPLETE PASS") {
                state.incompletions++;
            }

            if (caught) {
                state.lineOfScrimmage = Math.max(
                    2,
                    Math.min(109, player.x)
                );
            }

            if (
                caught &&
                state.lineOfScrimmage >= state.firstDown
            ) {
                state.down = 1;

                state.firstDown = Math.min(
                    110, state.lineOfScrimmage + 10
                );

                result += " • FIRST DOWN!";

            } else {
                state.down++;

                if (state.down > 4) {
                    state.down = 1;
                    state.lineOfScrimmage = 12;
                    state.firstDown = 22;

                    result += " • TURNOVER ON DOWNS";
                }
            }
        }

        state.level = Math.min(
            10,
            1 + Math.floor(state.plays / 4)
        );

        player.ball = false;

        state.phase = "dead";
        state.result = result;
        state.endTimer = 2.5;

        announce(result, 2.5);
    }

    function update(
        state, player, dt,
        actionPressed, facing, announce
    ) {
        if (state.phase === "ready") return;

        if (state.phase === "dead") {
            state.endTimer -= dt;

            if (state.endTimer <= 0) {
                state.routeIndex++;
                prepare(state, player);

                announce(
                    "NEXT PLAY • " + state.route.name,
                    1.5
                );
            }

            return;
        }

        state.clock += dt;

        state.catchFlash = Math.max(
            0, state.catchFlash - dt
        );

        state.catchPose = Math.max(
            0, state.catchPose - dt
        );

        state.evadeCooldown = Math.max(
            0, state.evadeCooldown - dt
        );

        // Track progress along the suggested route.
        const target = state.routePoints[
            state.routeProgress + 1
        ];

        if (
            target &&
            Math.hypot(
                player.x - target.x,
                player.y - target.y
            ) < 5
        ) {
            state.routeProgress++;
        }

        // Quarterback automatically releases the pass.
        if (
            state.phase === "route" &&
            (state.clock >= 2.6 || actionPressed)
        ) {
            throwPass(
                state, player, facing, announce
            );

            actionPressed = false;
        }

        // Defensive coverage and pursuit.
        state.defenders.forEach((defender, index) => {

            if (defender.stunned > 0) {
                defender.stunned -= dt;
                return;
            }

            let targetX = player.x;
            let targetY = player.y;

            if (!player.ball) {
                targetX += 2 + index * 2;
                targetY += index === 1
                    ? -5
                    : index === 2 ? 5 : 0;
            }

            const dx = targetX - defender.x;
            const dy = targetY - defender.y;

            const distance = Math.hypot(dx, dy);

            const settings = difficulties[state.difficulty];

            const speed =
    (
        defender.speed +
        (state.level - 1) * 0.6
    ) * settings.speed *
    (player.powerupOpponent ?? 1);

            if (distance > 0.5) {
                const movement = Math.min(
                    distance, speed * dt
                );

                defender.x += dx / distance * movement;
                defender.y += dy / distance * movement;
            }

            defender.x = Math.max(
                2, Math.min(118, defender.x)
            );

            defender.y = Math.max(
                2, Math.min(51, defender.y)
            );
        });


        // Passing and automatic catching.
        if (state.phase === "pass" && state.pass) {

            const pass = state.pass;
            const settings = difficulties[state.difficulty];

            pass.elapsed += dt;

            const progress = Math.min(
                1,
                pass.elapsed / pass.duration
            );

            // Receiver tracking assistance during flight.
            // Stop adjusting near the end of the pass.
            if (progress < 0.80) {

                const remaining = Math.max(
                    0,
                    pass.duration - pass.elapsed
                );

                const desiredX = Math.max(
                    2,
                    Math.min(
                        117,
                        player.x + facing.x * remaining * 5
                    )
                );

                const desiredY = Math.max(
                    2,
                    Math.min(
                        51,
                        player.y + facing.y * remaining * 5
                    )
                );

                const dx = desiredX - pass.toX;
                const dy = desiredY - pass.toY;

                const distance = Math.hypot(dx, dy);

                if (distance > 0.01) {

                    const adjustment = Math.min(
                        distance,
                        settings.assistance * dt
                    );

                    pass.toX += dx / distance * adjustment;
                    pass.toY += dy / distance * adjustment;
                }
            }

            pass.x = pass.fromX +
                (pass.toX - pass.fromX) * progress;

            pass.y = pass.fromY +
                (pass.toY - pass.fromY) * progress;

            // Preserve manual catching for future testing.
            if (actionPressed) {

                state.catchFlash =
                    state.difficulty === "easy"
                        ? 0.8
                        : state.difficulty === "normal"
                            ? 0.5
                            : 0.28;

                state.catchPose = 0.45;
                state.catchType = "jump-catch";
            }

            const distance = Math.hypot(
                player.x - pass.x,
                player.y - pass.y
            );

            const catchWindow =
                progress >= settings.catchWindow;

            const canCatch =
                AUTO_CATCH || state.catchFlash > 0;

            if (
                catchWindow &&
                distance <= CATCH_RADIUS *
                PlayerDevelopment.factor(
                    player, "catching", 1.5
                ) &&
                canCatch
            ) {

                const contested = state.defenders.some(
                    d => Math.hypot(
                        d.x - player.x,
                        d.y - player.y
                    ) < 4
                );

                const perfect =
                    progress >= 0.85 &&
                    distance <= 3;

                state.receptions++;

                player.ball = true;
                state.phase = "run";
                state.pass = null;

                state.catchPose = 0.5;
                state.catchType = "catch";

                state.evadeCooldown =
                    settings.protection;

                if (perfect) {
                    state.perfectCatches++;
                }

                announce(
                    perfect
                        ? "PERFECT CATCH!"
                        : contested
                            ? "CONTESTED CATCH!"
                            : "RECEPTION!",
                    1.2
                );

            } else if (progress >= 1) {

                const intercepted = state.defenders.some(
                    d => Math.hypot(
                        d.x - pass.toX,
                        d.y - pass.toY
                    ) < 3
                );

                finish(
                    state,
                    player,
                    intercepted
                        ? "INTERCEPTED!"
                        : "INCOMPLETE PASS",
                    announce
                );
            }
        }


        // Running after the catch.
        if (state.phase === "run") {

            if (player.x >= 110) {
                finish(
                    state, player,
                    "TOUCHDOWN!", announce
                );

                return;
            }

            const nearby = state.defenders.filter(
                d =>
                    d.stunned <= 0 &&
                    Math.hypot(
                        d.x - player.x,
                        d.y - player.y
                    ) < 3.2
            );

            if (
                nearby.length &&
                state.evadeCooldown <= 0
            ) {
                if (player.specialTime > 0) {
                    nearby.forEach(d => {
                        d.stunned = 1.4;
                    });

                    state.brokenTackles++;
                    state.evadeCooldown = 0.7;

                    announce("BROKEN TACKLE!", 1.2);

                } else {
                    finish(
                        state, player,
                        "TACKLED!", announce
                    );
                }
            }
        }

        // Prevent an endless play.
        if (
            state.clock > 22 &&
            state.phase !== "dead"
        ) {
            finish(
                state, player,
                player.ball
                    ? "PLAY COMPLETE"
                    : "INCOMPLETE PASS",
                announce
            );
        }
    }

    return {
        create,
        prepare,
        snap,
        nextRoute,
        update,
        difficulties,
        AUTO_CATCH,
        CATCH_RADIUS
    };

})();

