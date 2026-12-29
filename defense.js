
"use strict";

const Defense = (() => {

    const clamp = (v, min, max) =>
        Math.max(min, Math.min(max, v));

    const distance = (a, b) =>
        Math.hypot(a.x - b.x, a.y - b.y);

    const difficulties = {
        easy: {
            speed: 0.8,
            blockers: 2,
            tackleRadius: 3.5,
            powerRadius: 5,
            fumbleChance: .35
        },
        normal: {
            speed: 1,
            blockers: 3,
            tackleRadius: 3,
            powerRadius: 4.5,
            fumbleChance: 0.25
        },
        hard: {
            speed: 1.2,
            blockers: 4,
            tackleRadius: 2.5,
            powerRadius: 4,
            fumbleChance: 0.18
        }
    };

    function create() {

        return {
            difficulty: "easy",
            phase: "ready",
            playType: "",
            lineOfScrimmage: 75,
            firstDown: 65,
            down: 1,
            level: 1,
            plays: 0,
            clock: 0,
            snapTimer: 0,
            endTimer: 0,

            tackles: 0,
            sacks: 0,
            tacklesForLoss: 0,
            forcedFumbles: 0,
            recoveries: 0,
            interceptions: 0,
            pickSixes: 0,
            returnType: null,
            touchdowns: 0,
            yardsAllowed: 0,
            stops: 0,
            sheds: 0,
            opponentTD: 0,

            quarterback: null,
            runningBack: null,
            receiver: null,
            blockers: [],
            teammates: [],
            carrier: null,
            pass: null,
            looseBall: null,
            blocked: false,
            shedCooldown: 0,
            tackleCooldown: 0,
            returnProtection: 0,
            result: ""
        };
    }

    function prepare(state, player) {

        const line = state.lineOfScrimmage;
        const settings =
            difficulties[state.difficulty];

        state.phase = "ready";
        state.clock = 0;
        state.snapTimer = null;
        state.endTimer = 0;

        state.playType =
            Math.random() < 0.5 ? "run" : "pass";

        state.pass = null;
        state.looseBall = null;
        state.blocked = false;
        state.shedCooldown = 0;
        state.tackleCooldown = 0;
        state.returnProtection = 0;
        state.returnType = null;
        state.result = "";

        player.x = line - 2;
        player.y = 39;
        player.ball = false;
        player.stamina = 100;
        player.pose = "idle";
        player.special = "";
        player.specialTime = 0;
        player.celebrating = 0;

        state.quarterback = {
            x: line + 6,
            y: 26.5,
            number: 12
        };

        state.runningBack = {
            x: line + 10,
            y: 32,
            number: 28
        };

        state.receiver = {
            x: line + 1,
            y: 9,
            number: 81
        };

        state.blockers = [
            { x: line + 1, y: 36, number: 72 },
            { x: line + 1, y: 27, number: 65 },
            { x: line + 1, y: 19, number: 68 },
            { x: line + 1, y: 43, number: 77 }
        ].slice(0, settings.blockers)
            .map(b => ({ ...b, stunned: 0 }));

        state.teammates = [
            { x: line - 6, y: 18, number: 52 },
            { x: line - 12, y: 30, number: 44 },
            { x: line - 10, y: 9, number: 31 }
        ];

        state.carrier = state.quarterback;
    }

    function moveToward(actor, target, speed, dt) {

        const dx = target.x - actor.x;
        const dy = target.y - actor.y;
        const d = Math.hypot(dx, dy);

        if (d > 0.1) {

            const movement =
                Math.min(d, speed * dt);

            actor.x += dx / d * movement;
            actor.y += dy / d * movement;
        }

        actor.x = clamp(actor.x, 2, 118);
        actor.y = clamp(actor.y, 2, 51);
    }

    function newDrive(state) {

        state.lineOfScrimmage = 75;
        state.firstDown = 65;
        state.down = 1;
    }

    function finish(
        state,
        player,
        result,
        announce,
        spot = null,
        turnover = false
    ) {

        if (state.phase === "dead") return;

        if (turnover) {

            state.stops++;
            newDrive(state);

        } else if (result === "OPPONENT TOUCHDOWN!") {

            state.opponentTD++;

            state.yardsAllowed += Math.max(
                0,
                state.lineOfScrimmage - 10
            );

            newDrive(state);

        } else {

            const oldLine = state.lineOfScrimmage;

            const newLine = spot === null
                ? oldLine
                : clamp(spot, 11, 109);

            const gain = oldLine - newLine;

            state.yardsAllowed += gain;
            state.lineOfScrimmage = newLine;

            if (newLine <= state.firstDown) {

                state.down = 1;
                state.firstDown = Math.max(
                    10,
                    newLine - 10
                );

                result += " • FIRST DOWN";

            } else {

                state.down++;

                if (state.down > 4) {

                    state.stops++;
                    newDrive(state);

                    result += " • DEFENSIVE STOP!";
                }
            }
        }

        state.level = Math.min(
            10,
            1 + Math.floor(state.plays / 4)
        );

        state.phase = "dead";
        state.endTimer = 2.5;
        state.result = result;
        state.carrier = null;
        state.pass = null;
        state.looseBall = null;

        player.ball = false;

        announce(result, 2.5);
    }

    function tackle(
        state,
        player,
        power,
        announce
    ) {

        const carrier = state.carrier;

        if (!carrier) return;

        const settings =
            difficulties[state.difficulty];

        const spot = carrier.x;

        const sack =
            carrier === state.quarterback &&
            spot > state.lineOfScrimmage;

        const loss =
            spot > state.lineOfScrimmage;

        state.tackles++;

        if (sack) state.sacks++;
        if (loss) state.tacklesForLoss++;

        player.pose = "tackle";

        player.special = "tackle";
        player.specialTime = 0.45;

        if (
            power &&
            Math.random() < Math.min(
                0.65,
                settings.fumbleChance *
                PlayerDevelopment.factor(
                    player, "strength", 1.5
                )
            )
        ) {

            state.forcedFumbles++;

            state.looseBall = {
                x: clamp(carrier.x + 2, 2, 118),
                y: clamp(
                    carrier.y + Math.random() * 4 - 2,
                    2,
                    51
                ),
                timer: 0.35,
                elapsed: 0
            };

            state.carrier = null;
            state.phase = "fumble";

            announce("FORCED FUMBLE!", 2);

            return;
        }

        finish(
            state,
            player,
            sack
                ? "QUARTERBACK SACK!"
                : loss
                    ? "TACKLE FOR LOSS!"
                    : power
                        ? "POWER TACKLE!"
                        : "TACKLE!",
            announce,
            spot
        );
    }

    function startReturn(
        state,
        player,
        interception,
        announce
    ) {

        if (interception) {
            state.interceptions++;
            state.returnType = "interception";
        } else {
            state.recoveries++;
            state.returnType = "fumble";
        }

        state.phase = "return";
        state.clock = 0;
        state.returnProtection = 1.2;
        state.pass = null;
        state.looseBall = null;
        state.carrier = null;

        player.ball = true;

        announce(
            interception
                ? "INTERCEPTION! RETURN IT!"
                : "FUMBLE RECOVERED! RETURN IT!",
            2
        );
    }

    function throwPass(state, announce) {

        const qb = state.quarterback;
        const receiver = state.receiver;

        state.pass = {
            fromX: qb.x,
            fromY: qb.y,
            toX: clamp(receiver.x - 8, 3, 117),
            toY: receiver.y,
            x: qb.x,
            y: qb.y,
            elapsed: 0,
            duration: 1.3
        };

        state.carrier = null;
        state.phase = "pass";

        announce("PASS IN THE AIR!", 1.5);
    }

    function update(
        state,
        player,
        dt,
        actions,
        announce
    ) {

        const settings =
            difficulties[state.difficulty];

        const speed =
    settings.speed *
    (1 + (state.level - 1) * 0.045) *
    (player.powerupOpponent ?? 1);

        if (state.phase === "dead") {

            state.endTimer -= dt;

            if (state.endTimer <= 0) {

                prepare(state, player);

                announce("GET READY!", 1.5);
            }

            return;
        }


        if (state.phase === "ready") {

            if (state.snapTimer === null) {

                if (actions.tackle) {

                    state.snapTimer = 1 + Math.random() * 2;

                    announce("WATCH THE SNAP!", 2);
                }

                return;
            }

            state.snapTimer -= dt;

            if (state.snapTimer <= 0) {

                state.phase = "live";
                state.clock = 0;
                state.plays++;

                announce("HUT! HUT!", 1);
            }

            return;
        }

        state.clock += dt;

        state.shedCooldown = Math.max(
            0,
            state.shedCooldown - dt
        );

        state.tackleCooldown = Math.max(
            0,
            state.tackleCooldown - dt
        );

        state.returnProtection = Math.max(
            0,
            state.returnProtection - dt
        );

        if (state.phase === "fumble") {

            const ball = state.looseBall;

            ball.timer -= dt;
            ball.elapsed += dt;

            if (
                ball.timer <= 0 &&
                distance(player, ball) < 4
            ) {

                startReturn(
                    state,
                    player,
                    false,
                    announce
                );

                return;
            }

            if (ball.elapsed > 1.5) {

                const opponents = [
                    state.quarterback,
                    state.runningBack,
                    state.receiver,
                    ...state.blockers
                ];

                opponents.forEach(o => {
                    moveToward(o, ball, 8 * speed, dt);
                });

                if (
                    opponents.some(
                        o => distance(o, ball) < 2.5
                    ) ||
                    ball.elapsed > 8
                ) {

                    finish(
                        state,
                        player,
                        "OFFENSE RECOVERS",
                        announce,
                        ball.x
                    );
                }
            }

            return;
        }

        if (state.phase === "return") {

            if (player.x >= 110) {

                state.touchdowns++;

                const isPickSix =
                    state.returnType === "interception";

                if (isPickSix) {
                    state.pickSixes =
                        (state.pickSixes || 0) + 1;
                }

                player.pose = "touchdown";

                finish(
                    state,
                    player,
                    isPickSix
                        ? "PICK SIX!"
                        : "DEFENSIVE TOUCHDOWN!",
                    announce,
                    null,
                    true
                );

                return;
            }

            const opponents = [
                state.quarterback,
                state.runningBack,
                state.receiver,
                ...state.blockers
            ];

            opponents.forEach(o => {
                moveToward(
                    o,
                    player,
                    9 * speed,
                    dt
                );
            });

            const nearby = opponents.filter(
                o => distance(o, player) < 2.7
            );

            if (
                nearby.length &&
                state.returnProtection <= 0
            ) {

                if (actions.shed || actions.tackle) {

                    state.returnProtection = 0.8;

                    announce("BROKEN TACKLE!", 1);

                } else {

                    finish(
                        state,
                        player,
                        "RETURN COMPLETE!",
                        announce,
                        null,
                        true
                    );
                }
            }

            if (state.clock > 25) {

                finish(
                    state,
                    player,
                    "RETURN COMPLETE!",
                    announce,
                    null,
                    true
                );
            }

            return;
        }

        // Offensive line blocking.

        state.blocked = false;

        state.blockers.forEach((blocker, index) => {

            if (blocker.stunned > 0) {

                blocker.stunned -= dt;
                return;
            }

            const target = {
                x: player.x + 1.5,
                y: player.y + (index - 1) * 2
            };

            moveToward(
                blocker,
                target,
                7.5 * speed,
                dt
            );

            if (distance(blocker, player) < 3.2) {

                state.blocked = true;
            }
        });

        if (
            actions.shed &&
            state.shedCooldown <= 0 &&
            player.stamina >= 8
        ) {

            const nearby = state.blockers.filter(
                b => distance(b, player) < 5
            );

            if (nearby.length) {

                nearby.forEach(b => {

                    b.stunned = 1.8 *
                        PlayerDevelopment.factor(
                            player, "shedding", 2
                        );

                    b.x = clamp(b.x + 2, 2, 118);
                });

                state.sheds++;
                state.blocked = false;
                state.shedCooldown = 0.8 /
                    PlayerDevelopment.factor(
                        player, "shedding", 1.5
                    );

                player.stamina -= 8;

                const moves = [
                    "SWIM MOVE!",
                    "SPIN MOVE!",
                    "BULL RUSH!"
                ];

                const move =
                    moves[(state.sheds - 1) % 3];

                player.special =
                    move === "SPIN MOVE!"
                        ? "spin"
                        : "juke-right";

                player.specialTime = 0.4;

                announce(move, 1);
            }
        }

        // Opposing offensive plays.

        if (state.phase === "live") {

            if (
                state.playType === "run" &&
                state.clock >= 0.8 &&
                state.carrier === state.quarterback
            ) {

                state.carrier = state.runningBack;

                announce("RUNNING PLAY!", 1);
            }

            if (state.carrier === state.quarterback) {

                state.quarterback.x = clamp(
                    state.quarterback.x + 2 * dt,
                    2,
                    118
                );
            }

            if (state.carrier === state.runningBack) {

                moveToward(
                    state.runningBack,
                    { x: 8, y: 37 },
                    13 * speed,
                    dt
                );
            }

            moveToward(
                state.receiver,
                { x: 8, y: 12 },
                14 * speed,
                dt
            );
        }

        // Hybrid tackling.

        if (state.carrier) {

            const carrierDistance =
                distance(player, state.carrier);

            const powerTackle =
                actions.tackle &&
                state.tackleCooldown <= 0 &&
                carrierDistance <= settings.powerRadius *
                PlayerDevelopment.factor(
                    player, "tackling", 1.5
                ) &&
                player.stamina >= 5;

            if (powerTackle) {

                player.stamina -= 5;
                state.tackleCooldown = 0.8;

                tackle(
                    state,
                    player,
                    true,
                    announce
                );

                return;
            }

            if (
                carrierDistance <= settings.tackleRadius *
                PlayerDevelopment.factor(
                    player, "tackling", 1.5
                )
            ) {

                tackle(
                    state,
                    player,
                    false,
                    announce
                );

                return;
            }
        }

        // Quarterback releases the football.

        if (
            state.phase === "live" &&
            state.playType === "pass" &&
            state.clock >= 3.1
        ) {

            throwPass(state, announce);
        }

        // Passing and interceptions.

        if (state.phase === "pass" && state.pass) {

            const pass = state.pass;

            pass.elapsed += dt;

            const progress = Math.min(
                1,
                pass.elapsed / pass.duration
            );

            pass.x = pass.fromX +
                (pass.toX - pass.fromX) * progress;

            pass.y = pass.fromY +
                (pass.toY - pass.fromY) * progress;

            moveToward(
                state.receiver,
                { x: pass.toX, y: pass.toY },
                14 * speed,
                dt
            );

            if (
                progress >= 0.65 &&
                distance(player, pass) <= 4
            ) {

                player.pose = "catch";
                player.special = "catch";
                player.specialTime = 0.5;

                startReturn(
                    state,
                    player,
                    true,
                    announce
                );

                return;
            }

            if (progress >= 1) {

                if (
                    distance(state.receiver, pass) <= 5
                ) {

                    state.carrier = state.receiver;
                    state.phase = "chase";
                    state.pass = null;

                    announce("PASS COMPLETE!", 1);

                } else {

                    finish(
                        state,
                        player,
                        "INCOMPLETE PASS!",
                        announce
                    );

                    return;
                }
            }
        }

        if (state.phase === "chase") {

            moveToward(
                state.receiver,
                { x: 8, y: 12 },
                13 * speed,
                dt
            );
        }

        // AI defensive teammates.

        state.teammates.forEach((teammate, index) => {

            const target = state.carrier ||
                state.receiver;

            moveToward(
                teammate,
                target,
                (7 + index) * dt * 0 + 7.5,
                dt
            );
        });

        if (
            state.carrier &&
            state.clock > 2 &&
            state.carrier !== state.quarterback &&
            state.teammates.some(
                t => distance(t, state.carrier) < 2.2
            )
        ) {

            finish(
                state,
                player,
                "TEAM TACKLE!",
                announce,
                state.carrier.x
            );

            return;
        }

        if (
            state.carrier &&
            state.carrier.x <= 10
        ) {

            finish(
                state,
                player,
                "OPPONENT TOUCHDOWN!",
                announce
            );

            return;
        }

        if (state.clock > 22) {

            finish(
                state,
                player,
                "PLAY COMPLETE",
                announce,
                state.carrier
                    ? state.carrier.x
                    : state.lineOfScrimmage
            );
        }
    }

    return {
        create,
        prepare,
        update,
        difficulties
    };

})();

