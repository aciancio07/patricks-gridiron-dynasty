
"use strict";

const Gridiron = (() => {
    let frame = 0;
    let cleanup = null;

    function stop() {
        cancelAnimationFrame(frame);
        if (cleanup) cleanup();
        cleanup = null;

        GridironAudio.stopCrowd();

        GameDevice.stopGameplay();
    }

    function start(
        container,
        mode = "training",
        careerOptions = null
    ) {
        stop();

        GridironAudio.unlock();
        GridironAudio.startCrowd();

        GameDevice.startGameplay();

        const isOffense = mode === "offense";

        const offense = isOffense
            ? Offense.create()
            : null;

        const isDefense = mode === "defense";
        const defense = isDefense ? Defense.create() : null;
        const powerups = PowerUps.create(!careerOptions);

        container.innerHTML = `
            <div class="game-shell">
                <div class="game-hud">

    ${careerOptions ? `
        <div id="live-career-score">
            ${careerOptions.scoreboard()}
        </div>
    ` : ""}

${isDefense ? `
    <div class="defense-hud">

        <span>DOWN <b id="def-down">1</b></span>
        <span>TO GO <b id="def-distance">10</b></span>
        <span>TKL <b id="def-tackles">0</b></span>
        <span>SACK <b id="def-sacks">0</b></span>
        <span>TFL <b id="def-loss">0</b></span>
        <span>FF <b id="def-fumbles">0</b></span>
        <span>INT <b id="def-interceptions">0</b></span>
        <span>REC <b id="def-recoveries">0</b></span>
        <span>LVL <b id="def-level">1</b></span>

    </div>
` : ""}

                ${isOffense ? `
    <div class="offense-hud">
        <span>DOWN <b id="off-down">1</b></span>
        <span>TO GO <b id="off-distance">10</b></span>
        <span>REC <b id="off-rec">0</b></span>
        <span>LVL <b id="off-level">1</b></span>
    </div>
` : ""}
                    <div class="game-position-label">
    #20 · ${isDefense ? "DE" : isOffense ? "WR" : "TRAINING"}
</div>
                    <div>TD: <b id="td-count">0</b></div>

${!careerOptions ? `
    <div class="arcade-score">
        SCORE: <b id="arcade-score">0</b>
    </div>
` : ""}
                    <div>
    ${isOffense ? "TOTAL YDS" : isDefense ? "YDS ALLOWED" : "YARDS"}:
    <b id="yard-count">0</b>
</div>

${isOffense ? `
    <div>
        PLAY YDS: <b id="off-play-yards">0</b>
    </div>
` : ""}

                    <div class="stamina-wrap">
                        STAMINA
                        <div class="stamina-track">
                            <div id="stamina-fill"></div>
                        </div>
                    </div>
                </div>

                
<div class="field-wrap">

    <div class="powerup-hud"
        id="powerup-hud" hidden>
    </div>
    <canvas id="football-field"
        width="1000" height="560">
    </canvas>

    <div id="game-message">
    ${isDefense
                ? "DEFENSIVE CHALLENGE"
                : isOffense
                    ? "RECEIVER CHALLENGE"
                    : "TRAINING CAMP"}
</div>


${isOffense ? `
    <div class="route-selector" id="route-selector">

        <span id="route-name">GO ROUTE</span>

        <button id="change-route">
            CHANGE ROUTE
        </button>

        <select id="off-difficulty"
                aria-label="Difficulty">
            <option value="easy">EASY</option>
            <option value="normal">NORMAL</option>
            <option value="hard">HARD</option>
        </select>

    </div>

    <div class="catch-feedback"
         id="catch-feedback"
         hidden>

        <span id="catch-status">
            TRACK THE BALL
        </span>

        <div class="catch-meter">
            <div id="catch-meter-fill"></div>
        </div>

    </div>
` : ""}


${isDefense ? `
    <div class="defense-selector" id="defense-selector">

        <span id="def-snap-status">
            GET READY
        </span>

        <select id="def-difficulty"
                aria-label="Defensive difficulty">

            <option value="easy">EASY</option>
            <option value="normal">NORMAL</option>
            <option value="hard">HARD</option>

        </select>

    </div>
` : ""}

<div class="game-instruction" id="game-instruction">
    ${isDefense
                ? "READY • SHED BLOCKERS • MAKE THE TACKLE"
                : isOffense
                    ? "SNAP • RUN YOUR ROUTE • TRACK THE BALL"
                    : "COLLECT THE BALL • REACH THE END ZONE"}
</div>

    <div class="game-controls">
        <div class="joystick-base" id="joystick">
            <span class="stick-arrow stick-up">▲</span>
            <span class="stick-arrow stick-down">▼</span>
            <span class="stick-arrow stick-left">◀</span>
            <span class="stick-arrow stick-right">▶</span>

            <div class="joystick-knob" id="joystick-knob">
                MOVE
            </div>
        </div>

        <div class="action-pad">
            <button class="game-action sprint-button"
                    data-key="shift">
                SPRINT
            </button>

            <button class="game-action juke-button"
        id="context-action"
        data-key="j">
    ${isDefense ? "TACKLE" : isOffense ? "SNAP" : "JUKE"}
</button>

            <button class="game-action spin-button"
        data-key=" ">
    ${isDefense ? "SHED" : "SPIN"}
</button>
        </div>
    </div>
</div>

                <div class="game-footer">
                    <small>
                        <small>
    WASD / Arrows • Shift: Sprint •
    ${isDefense
                ? "J: Ready / Tackle • Space: Shed"
                : isOffense
                    ? "J: Snap / Pass / Juke • Space: Spin"
                    : "J: Juke • Space: Spin"}
</small>
                    </small>
                    <div class="game-footer-buttons">
                <button id="game-help" class="secondary">
    ? Help
</button>    
    <button id="reset-drill" class="secondary">
        Reset
    </button>

    <button id="exit-drill" class="secondary">
        Exit
    </button>
</div>
                </div>
            </div>
        `;

        const canvas = container.querySelector("canvas");
        const ctx = canvas.getContext("2d");

        const W = canvas.width;
        const H = canvas.height;

        const keys = new Set();
        const pressed = new Set();
        const pointers = new Map();

        const sprites = {};

        [
            "idle",
            "run",
            "sprint",
            "juke-left",
            "juke-right",
            "spin",
            "touchdown",
            "football",
            "catch",
            "jump-catch",
            "tackle"

        ].forEach(name => {
            const img = new Image();

            img.src = `assets/sprites/${name}.png`;

            sprites[name] = img;
        });

        const player = {
            x: 12,
            y: 26.5,
            stamina: 100,
            careerAttributes: careerOptions?.attributes || null,
            movementPower: 0,
            ball: false,
            pose: "idle",
            moveTime: 0,
            special: "",
            specialTime: 0,
            touchdowns: 0,
            yards: 0,
            celebrating: 0
        };

        const ball = { x: 28, y: 26.5 };

        const snow = Array.from({ length: 100 }, () => ({
            x: Math.random() * W,
            y: Math.random() * H,
            size: Math.random() * 2 + 0.7,
            speed: Math.random() * 35 + 15
        }));

        let messageTime = 3;

        const camera = {
            x: 12,
            y: 26.5
        };

        const view = {
            zoom: 1.65,
            angle: Math.PI / 7,
            tilt: 0.65
        };

        const joystick = {
            x: 0,
            y: 0,
            pointer: null
        };

        let facing = { x: 1, y: 0 };

        const clamp = (v, min, max) =>
            Math.max(min, Math.min(max, v));

        // Convert field coordinates into an angled view.
        function project(x, y) {
            const dx = (x - camera.x) * 8 * view.zoom;
            const dy = (y - camera.y) * 8 * view.zoom;

            const cos = Math.cos(view.angle);
            const sin = Math.sin(view.angle);

            const rx = dx * cos - dy * sin;
            const ry = dx * sin + dy * cos;

            return {
                x: W * 0.40 + rx,
                y: H * 0.48 + ry * view.tilt,
                scale: 0.82
            };
        }

        function updateCamera(dt) {
            const smooth = 1 - Math.exp(-5 * dt);

            camera.x += (player.x - camera.x) * smooth;
            camera.y += (player.y - camera.y) * smooth;
        }

        function screenToField(dx, dy) {
            const cos = Math.cos(view.angle);
            const sin = Math.sin(view.angle);

            const adjustedY = dy / view.tilt;

            const x = dx * cos + adjustedY * sin;
            const y = -dx * sin + adjustedY * cos;

            const length = Math.hypot(x, y);

            return length > 0
                ? { x: x / length, y: y / length }
                : { x: 0, y: 0 };
        }

        function polygon(points, color) {
            ctx.beginPath();

            points.forEach((p, i) => {
                if (i === 0) ctx.moveTo(p.x, p.y);
                else ctx.lineTo(p.x, p.y);
            });

            ctx.closePath();
            ctx.fillStyle = color;
            ctx.fill();
        }

        function fieldRect(x1, y1, x2, y2, color) {
            polygon([
                project(x1, y1),
                project(x2, y1),
                project(x2, y2),
                project(x1, y2)
            ], color);
        }

        function line(x1, y1, x2, y2, color, width = 2) {
            const a = project(x1, y1);
            const b = project(x2, y2);

            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = color;
            ctx.lineWidth = width;
            ctx.stroke();
        }


        function drawStadium() {
            ctx.fillStyle = "#111c29";
            ctx.fillRect(0, 0, W, H);

            // Snow surrounding the playing field.
            fieldRect(-14, -18, 134, 71, "#c7d4df");

            // Stadium foundation.
            fieldRect(-10, -14, 130, -4, "#283544");
            fieldRect(-10, 57, 130, 67, "#283544");

            // Seating rows.
            for (let row = 0; row < 5; row++) {
                const color = row % 2
                    ? "#344658"
                    : "#1e2b38";

                fieldRect(
                    -10, -14 + row * 2,
                    130, -12 + row * 2,
                    color
                );

                fieldRect(
                    -10, 57 + row * 2,
                    130, 59 + row * 2,
                    color
                );
            }

            // Stadium crowd.
            for (let i = 0; i < 180; i++) {
                const x = (i * 7.37) % 138 - 9;
                const y = -13 + (i * 3.17) % 8;

                [y, 53 - y].forEach(crowdY => {
                    const p = project(x, crowdY);

                    ctx.fillStyle = [
                        "#dce4ed",
                        "#a92b39",
                        "#718398",
                        "#45576a"
                    ][i % 4];

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                    ctx.fill();
                });
            }

            // Christmas lights along both sidelines.
            for (let x = -5; x <= 125; x += 2) {
                [-3, 56].forEach(y => {
                    const p = project(x, y);

                    ctx.fillStyle = [
                        "#ff5353",
                        "#75e8a0",
                        "#ffe4a0"
                    ][Math.abs(Math.floor(x / 2)) % 3];

                    ctx.shadowColor = ctx.fillStyle;
                    ctx.shadowBlur = 8;

                    ctx.beginPath();
                    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.shadowBlur = 0;
                });
            }
        }

        function drawField() {
            if (isDefense) {
                drawDefensePlayers();
            }

            fieldRect(0, 0, 120, 53, "#d5e0e4");

            for (let x = 10; x < 110; x += 10) {
                fieldRect(
                    x, 0, x + 10, 53,
                    x % 20 === 0 ? "#355c49" : "#416b53"
                );
            }

            fieldRect(0, 0, 10, 53, "#851d2b");
            fieldRect(110, 0, 120, 53, "#851d2b");

            // Yard lines.
            for (let x = 10; x <= 110; x += 5) {
                line(x, 0, x, 53, "#ffffff99", 1.5);
            }

            // Hash marks.
            for (let x = 11; x < 110; x++) {
                line(x, 22, x, 23, "#ffffff80", 1);
                line(x, 30, x, 31, "#ffffff80", 1);
            }

            // Sidelines.
            line(0, 0, 120, 0, "#ffffff", 3);
            line(0, 53, 120, 53, "#ffffff", 3);
            line(0, 0, 0, 53, "#ffffff", 3);
            line(120, 0, 120, 53, "#ffffff", 3);

            // Yard numbers.
            ctx.textAlign = "center";
            ctx.fillStyle = "#eaf3ef";
            ctx.font = "bold 16px Arial";

            for (let x = 20; x <= 100; x += 10) {
                const yard = Math.min(x - 10, 110 - x);

                [7, 46].forEach(y => {
                    const p = project(x, y);
                    ctx.fillText(yard, p.x, p.y);
                });
            }

            // Original midfield branding.
            const mid = project(60, 26.5);
            ctx.font = "900 46px Arial";
            ctx.fillStyle = "#ffffff40";
            ctx.fillText("20", mid.x, mid.y + 15);

            // End-zone lettering.
            [5, 115].forEach(x => {
                const p = project(x, 26.5);

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(-Math.PI / 2);
                ctx.font = "900 24px Arial";
                ctx.fillStyle = "#ffffffcc";
                ctx.fillText("DYNASTY", 0, 0);
                ctx.restore();
            });
        }

        function drawSprite(name, x, y, height) {
            const p = project(x, y);
            const img = sprites[name];

            if (!img || !img.complete || !img.naturalWidth) {
                ctx.fillStyle = "#c32636";
                ctx.beginPath();
                ctx.arc(p.x, p.y - 12, 12, 0, Math.PI * 2);
                ctx.fill();
                return;
            }

            const h = height * p.scale;
            const w = h * img.naturalWidth / img.naturalHeight;

            ctx.drawImage(
                img,
                p.x - w / 2,
                p.y - h,
                w, h
            );
        }

        function announce(text, seconds = 2) {
            container.querySelector("#game-message").textContent = text;
            messageTime = seconds;

            GridironAudio.announce(text);
        }

        function resetPosition() {
            player.x = 12;
            player.y = 26.5;
            player.ball = false;
            player.stamina = 100;
            player.pose = "idle";
            player.special = "";
            player.specialTime = 0;
            player.celebrating = 0;

            ball.x = 28;
            ball.y = 26.5;

            camera.x = player.x;
            camera.y = player.y;

            facing = { x: 1, y: 0 };
        }


        function resetDrill() {

            Object.assign(
                powerups,
                PowerUps.create(!careerOptions)
            );
            if (isDefense) {

                const selectedDifficulty =
                    defense.difficulty;

                Object.assign(
                    defense,
                    Defense.create()
                );

                defense.difficulty =
                    selectedDifficulty;

                Defense.prepare(defense, player);

                camera.x = player.x;
                camera.y = player.y;

                facing = { x: 1, y: 0 };

                keys.clear();
                pressed.clear();

                announce("GET READY!", 2);

                return;
            }

            resetPosition();

            player.touchdowns = 0;
            player.yards = 0;

            keys.clear();
            pressed.clear();

            if (isOffense) {

                const selectedDifficulty = offense.difficulty;

                Object.assign(
                    offense,
                    Offense.create()
                );

                offense.difficulty = selectedDifficulty;

                Offense.prepare(offense, player);

                camera.x = player.x;
                camera.y = player.y;

                announce("CHOOSE ROUTE • TAP SNAP", 2.5);

            } else {
                announce("PICK UP THE FOOTBALL", 3);
            }
        }

        function update(dt) {
            const livePowerups =
                powerups.enabled &&
                (!isOffense ||
                    !["ready", "dead"].includes(offense.phase)) &&
                (!isDefense ||
                    !["ready", "dead"].includes(defense.phase)) &&
                player.celebrating <= 0;

            if (livePowerups) {

                PowerUps.update(
                    powerups,
                    player,
                    dt,
                    announce
                );
            }

            player.powerupSprint =
                PowerUps.sprintMultiplier(powerups);

            player.powerupOpponent =
                PowerUps.opponentMultiplier(powerups);

            if (isDefense) {

                if (
                    defense.phase === "ready" ||
                    defense.phase === "dead"
                ) {

                    Defense.update(
                        defense,
                        player,
                        dt,
                        { tackle: pressed.has("j"), shed: false },
                        announce
                    );

                    pressed.clear();

                    updateCamera(dt);

                    return;
                }

                let inputX = joystick.x;
                let inputY = joystick.y;

                if (keys.has("arrowleft") || keys.has("a"))
                    inputX--;

                if (keys.has("arrowright") || keys.has("d"))
                    inputX++;

                if (keys.has("arrowup") || keys.has("w"))
                    inputY--;

                if (keys.has("arrowdown") || keys.has("s"))
                    inputY++;

                const strength = Math.min(
                    1,
                    Math.hypot(inputX, inputY)
                );

                const moving = strength > 0.12;

                const direction =
                    screenToField(inputX, inputY);

                if (moving) {

                    facing = {
                        x: direction.x,
                        y: direction.y
                    };
                }

                const sprinting =
                    moving &&
                    keys.has("shift") &&
                    player.stamina > 1;

                let speed = (sprinting ? 25 : 15) *
                    PlayerDevelopment.factor(player, "speed") *
                    (sprinting ? player.powerupSprint : 1);

                if (player.careerAttributes) {

                    player.movementPower = moving
                        ? Math.min(
                            1,
                            player.movementPower +
                            dt * 8 *
                            PlayerDevelopment.factor(
                                player, "acceleration", 2
                            )
                        )
                        : 0;

                    speed *= 0.85 +
                        player.movementPower * 0.15;
                }

                if (
                    defense.blocked &&
                    defense.phase !== "return"
                ) {
                    speed *= Math.min(
                        0.65,
                        0.38 * PlayerDevelopment.factor(
                            player, "strength", 2
                        )
                    );
                }

                player.stamina = clamp(
                    player.stamina +
                    (sprinting
                        ? -24 / PlayerDevelopment.factor(
                            player, "stamina", 1.5
                        )
                        : 15 * PlayerDevelopment.factor(
                            player, "stamina", 1.5
                        )
                    ) * dt,
                    0,
                    100
                );

                player.specialTime = Math.max(
                    0,
                    player.specialTime - dt
                );

                player.x = clamp(
                    player.x +
                    direction.x * speed * strength * dt,
                    2,
                    118
                );

                player.y = clamp(
                    player.y +
                    direction.y * speed * strength * dt,
                    2,
                    51
                );

                player.pose = player.specialTime > 0
                    ? player.special
                    : sprinting
                        ? "sprint"
                        : moving
                            ? "run"
                            : "idle";

                const actions = {
                    tackle: pressed.has("j"),
                    shed: pressed.has(" ")
                };

                pressed.clear();

                Defense.update(
                    defense,
                    player,
                    dt,
                    actions,
                    announce
                );

                updateCamera(dt);

                return;
            }


            // Offensive play waiting for the snap.
            if (isOffense && offense.phase === "ready") {

                if (pressed.has("j")) {
                    Offense.snap(offense, announce);
                }

                pressed.clear();
                updateCamera(dt);
                return;
            }

            // Offensive play has ended.
            if (isOffense && offense.phase === "dead") {

                Offense.update(
                    offense, player, dt,
                    false, facing, announce
                );

                pressed.clear();
                updateCamera(dt);
                return;
            }

            // Original Training Camp celebration.
            if (!isOffense && player.celebrating > 0) {
                player.celebrating -= dt;

                if (player.celebrating <= 0) {
                    resetPosition();
                    announce("NEXT DRIVE", 2);
                }

                updateCamera(dt);
                return;
            }

            // Screen-relative movement.
            let inputX = joystick.x;
            let inputY = joystick.y;

            if (keys.has("arrowleft") || keys.has("a")) inputX--;
            if (keys.has("arrowright") || keys.has("d")) inputX++;
            if (keys.has("arrowup") || keys.has("w")) inputY--;
            if (keys.has("arrowdown") || keys.has("s")) inputY++;

            const strength = Math.min(
                1, Math.hypot(inputX, inputY)
            );

            const moving = strength > 0.12;

            const direction = screenToField(inputX, inputY);

            const dx = direction.x;
            const dy = direction.y;

            if (moving) {
                facing = { x: dx, y: dy };
            }

            const sprinting =
                moving &&
                keys.has("shift") &&
                player.stamina > 1;

            let speed = (sprinting ? 25 : 15) *
                PlayerDevelopment.factor(player, "speed") *
                (sprinting ? player.powerupSprint : 1);
            PlayerDevelopment.factor(player, "speed");

            if (player.careerAttributes) {

                player.movementPower = moving
                    ? Math.min(
                        1,
                        player.movementPower +
                        dt * 8 *
                        PlayerDevelopment.factor(
                            player, "acceleration", 2
                        )
                    )
                    : 0;

                speed *= 0.85 +
                    player.movementPower * 0.15;
            }

            player.stamina = clamp(
                player.stamina +
                (sprinting
                    ? -24 / PlayerDevelopment.factor(
                        player, "stamina", 1.5
                    )
                    : 15 * PlayerDevelopment.factor(
                        player, "stamina", 1.5
                    )
                ) * dt,
                0, 100
            );

            player.specialTime = Math.max(
                0, player.specialTime - dt
            );

            const oldX = player.x;

            const actionPressed = pressed.has("j");

            const canJuke =
                !isOffense ||
                offense.phase === "run";

            // Directional jukes and spins.
            if (
                player.specialTime === 0 &&
                player.stamina >= 10
            ) {
                if (
                    canJuke &&
                    (
                        actionPressed ||
                        pressed.has("q") ||
                        pressed.has("e")
                    )
                ) {
                    let dodge;

                    if (pressed.has("q")) {
                        dodge = screenToField(-1, 0);
                    } else if (pressed.has("e")) {
                        dodge = screenToField(1, 0);
                    } else if (moving) {
                        dodge = direction;
                    } else {
                        dodge = {
                            x: -facing.y,
                            y: facing.x
                        };
                    }

                    player.special = dodge.y < 0
                        ? "juke-left"
                        : "juke-right";

                    player.specialTime = 0.4;

                    const jukeDistance = 5 *
                        PlayerDevelopment.factor(player, "agility", 1.5);

                    player.x += dodge.x * jukeDistance;
                    player.y += dodge.y * jukeDistance;

                    player.stamina -= 10;

                } else if (pressed.has(" ")) {
                    const spinDirection = moving
                        ? direction
                        : facing;

                    player.special = "spin";
                    player.specialTime = 0.45;

                    const spinDistance = 3 *
                        PlayerDevelopment.factor(player, "agility", 1.5);

                    player.x += spinDirection.x * spinDistance;
                    player.y += spinDirection.y * spinDistance;

                    player.stamina -= 10;
                }
            }

            pressed.clear();

            player.x = clamp(
                player.x + dx * speed * strength * dt,
                2, 118
            );

            player.y = clamp(
                player.y + dy * speed * strength * dt,
                2, 51
            );

            player.pose = player.specialTime > 0
                ? player.special
                : sprinting
                    ? "sprint"
                    : moving
                        ? "run"
                        : "idle";

            // Actual offensive gameplay.
            if (isOffense) {

                Offense.update(
                    offense, player, dt,
                    actionPressed, facing, announce
                );

                if (
                    offense.catchPose > 0 &&
                    offense.phase !== "dead"
                ) {
                    player.pose = offense.catchType;
                }

                updateCamera(dt);
                return;
            }

            // Original Training Camp gameplay.
            if (player.ball) {
                player.yards += Math.max(
                    0, player.x - oldX
                );
            }

            if (
                !player.ball &&
                Math.hypot(
                    player.x - ball.x,
                    player.y - ball.y
                ) < 3.5
            ) {
                player.ball = true;
                announce("BALL SECURED!", 1.5);
            }

            if (player.ball && player.x >= 110) {
                player.touchdowns++;
                player.ball = false;
                player.celebrating = 2.5;
                player.pose = "touchdown";

                announce("TOUCHDOWN! #20", 2.5);
            }

            updateCamera(dt);
        }


        function drawRoute() {
            if (!isOffense) return;

            if (
                offense.phase !== "ready" &&
                offense.phase !== "route" &&
                offense.phase !== "pass"
            ) return;

            ctx.save();

            ctx.strokeStyle = "#ffda63";
            ctx.lineWidth = 4;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";
            ctx.setLineDash([10, 7]);

            ctx.beginPath();

            offense.routePoints.forEach((point, index) => {
                const p = project(point.x, point.y);

                if (index === 0) {
                    ctx.moveTo(p.x, p.y);
                } else {
                    ctx.lineTo(p.x, p.y);
                }
            });

            ctx.stroke();
            ctx.setLineDash([]);

            // Route destination.
            const last = offense.routePoints[
                offense.routePoints.length - 1
            ];

            if (last) {
                const p = project(last.x, last.y);

                ctx.strokeStyle = "#ffda63";
                ctx.lineWidth = 3;

                ctx.beginPath();
                ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
                ctx.stroke();
            }

            ctx.restore();
        }

        function drawOtherPlayer(
            x, y, number, color, stunned = false
        ) {
            const p = project(x, y);

            ctx.save();
            ctx.translate(p.x, p.y);

            // Shadow.
            ctx.fillStyle = "#00000055";
            ctx.beginPath();
            ctx.ellipse(0, 0, 17, 6, 0, 0, Math.PI * 2);
            ctx.fill();

            // Legs.
            ctx.strokeStyle = "#d6dde5";
            ctx.lineWidth = 8;
            ctx.lineCap = "round";

            ctx.beginPath();
            ctx.moveTo(-7, -22);
            ctx.lineTo(-9, -4);
            ctx.moveTo(7, -22);
            ctx.lineTo(9, -4);
            ctx.stroke();

            // Shoulder pads and jersey.
            ctx.fillStyle = color;
            ctx.strokeStyle = "#f3f5f7";
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            ctx.moveTo(-18, -47);
            ctx.lineTo(18, -47);
            ctx.lineTo(14, -24);
            ctx.lineTo(-14, -24);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Arms.
            ctx.strokeStyle = color;
            ctx.lineWidth = 9;

            ctx.beginPath();
            ctx.moveTo(-17, -42);
            ctx.lineTo(-21, -25);
            ctx.moveTo(17, -42);
            ctx.lineTo(21, -25);
            ctx.stroke();

            // Helmet.
            ctx.fillStyle = "#d9e2ec";
            ctx.beginPath();
            ctx.arc(0, -55, 12, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = "#3b4758";
            ctx.lineWidth = 2;
            ctx.stroke();

            // Helmet face mask.
            ctx.beginPath();
            ctx.moveTo(4, -56);
            ctx.lineTo(12, -53);
            ctx.lineTo(10, -47);
            ctx.stroke();

            // Jersey number.
            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 15px Arial";
            ctx.textAlign = "center";
            ctx.fillText(number, 0, -31);

            if (stunned) {
                ctx.fillStyle = "#ffda63";
                ctx.font = "bold 18px Arial";
                ctx.fillText("★", 0, -73);
            }

            ctx.restore();
        }

        function drawOffenseBall() {
            if (!isOffense) return;

            if (offense.phase === "ready" ||
                offense.phase === "route") {

                drawSprite(
                    "football",
                    offense.quarterback.x,
                    offense.quarterback.y,
                    20
                );

                return;
            }

            if (
                offense.phase !== "pass" ||
                !offense.pass
            ) return;

            const pass = offense.pass;

            const progress = Math.min(
                1, pass.elapsed / pass.duration
            );

            const p = project(pass.x, pass.y);

            const height = Math.sin(
                progress * Math.PI
            ) * 65;

            // Landing target.
            const target = project(
                pass.toX, pass.toY
            );

            ctx.save();


            const settings =
                Offense.difficulties[offense.difficulty];

            const catchReady =
                progress >= settings.catchWindow;

            ctx.fillStyle = catchReady
                ? "#75f5a035"
                : "#ffda6325";

            ctx.strokeStyle = catchReady
                ? "#75f5a0"
                : "#ffda63";

            ctx.lineWidth = 4;

            ctx.beginPath();

            for (let i = 0; i <= 40; i++) {

                const angle = i / 40 * Math.PI * 2;

                const edge = project(
                    pass.toX + Math.cos(angle) * Offense.CATCH_RADIUS,
                    pass.toY + Math.sin(angle) * Offense.CATCH_RADIUS
                );

                if (i === 0) {
                    ctx.moveTo(edge.x, edge.y);
                } else {
                    ctx.lineTo(edge.x, edge.y);
                }
            }

            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 12px Arial";
            ctx.textAlign = "center";

            ctx.fillText(
                catchReady ? "CATCH ZONE" : "PASS TARGET",
                target.x,
                target.y + 5
            );


            // Ball shadow.
            ctx.fillStyle = "#00000044";

            ctx.beginPath();
            ctx.ellipse(
                p.x, p.y, 9, 4, 0, 0, Math.PI * 2
            );
            ctx.fill();

            // Airborne football.
            ctx.translate(p.x, p.y - height - 12);
            ctx.rotate(progress * Math.PI * 4);

            ctx.fillStyle = "#8b4c29";
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;

            ctx.beginPath();
            ctx.ellipse(
                0, 0, 11, 6, 0, 0, Math.PI * 2
            );
            ctx.fill();
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(-5, 0);
            ctx.lineTo(5, 0);
            ctx.stroke();

            ctx.restore();
        }

        function drawOffensePlayers() {
            if (!isOffense) return;

            drawOtherPlayer(
                offense.quarterback.x,
                offense.quarterback.y,
                "12",
                "#a62334"
            );

            offense.defenders.forEach((d, index) => {
                drawOtherPlayer(
                    d.x, d.y,
                    [24, 31, 45][index],
                    "#315c92",
                    d.stunned > 0
                );
            });
        }


        function updateOffenseHUD() {

            if (!isOffense) return;

            container.querySelector("#off-down").textContent =
                offense.down;

            container.querySelector("#off-distance").textContent =
                Math.max(
                    1,
                    Math.ceil(
                        offense.firstDown -
                        offense.lineOfScrimmage
                    )
                );

            container.querySelector("#off-rec").textContent =
                offense.receptions;

            container.querySelector("#off-level").textContent =
                offense.level;

            container.querySelector("#td-count").textContent =
                offense.touchdowns;

            container.querySelector("#yard-count").textContent =
                Math.round(offense.receivingYards);

            container.querySelector("#off-play-yards").textContent =
                offense.phase === "run"
                    ? Math.round(
                        Math.min(player.x, 110) -
                        offense.lineOfScrimmage
                    )
                    : 0;

            const action = container.querySelector(
                "#context-action"
            );

            const labels = {
                ready: "SNAP",
                route: "PASS",
                pass: Offense.AUTO_CATCH
                    ? "AUTO"
                    : "CATCH",
                run: "JUKE",
                dead: "WAIT"
            };

            action.textContent = labels[offense.phase];

            const feedback = container.querySelector(
                "#catch-feedback"
            );

            const status = container.querySelector(
                "#catch-status"
            );

            const meter = container.querySelector(
                "#catch-meter-fill"
            );

            const passActive =
                offense.phase === "pass" &&
                offense.pass !== null;

            feedback.hidden = !passActive;

            let catchReady = false;

            if (passActive) {

                const pass = offense.pass;

                const progress = Math.min(
                    1,
                    pass.elapsed / pass.duration
                );

                const settings =
                    Offense.difficulties[offense.difficulty];

                catchReady =
                    progress >= settings.catchWindow;

                const distance = Math.hypot(
                    player.x - pass.x,
                    player.y - pass.y
                );

                const inRange =
                    distance <= Offense.CATCH_RADIUS;

                meter.style.width =
                    `${progress * 100}%`;

                feedback.classList.toggle(
                    "ready",
                    catchReady
                );

                if (catchReady && inRange) {

                    status.textContent = Offense.AUTO_CATCH
                        ? "AUTO CATCH READY!"
                        : "CATCH NOW!";

                } else if (catchReady) {

                    status.textContent =
                        "MOVE TOWARD THE BALL!";

                } else {

                    status.textContent =
                        "TRACK THE BALL";
                }
            }

            action.classList.toggle(
                "catch-ready",
                catchReady
            );

            const selector = container.querySelector(
                "#route-selector"
            );

            selector.hidden =
                offense.phase !== "ready";

            container.querySelector("#route-name").textContent =
                offense.route.name + " ROUTE";

            container.querySelector("#off-difficulty").value =
                offense.difficulty;
        }


        function drawDefensePlayers() {

            if (!isDefense) return;

            const blue = "#315c92";
            const red = "#a62334";

            line(
                defense.lineOfScrimmage,
                0,
                defense.lineOfScrimmage,
                53,
                "#70baff",
                3
            );

            line(
                defense.firstDown,
                0,
                defense.firstDown,
                53,
                "#ffda63",
                3
            );

            const opponents = [
                defense.quarterback,
                defense.runningBack,
                defense.receiver,
                ...defense.blockers
            ];

            opponents.forEach(o => {

                drawOtherPlayer(
                    o.x,
                    o.y,
                    o.number,
                    blue,
                    o.stunned > 0
                );
            });

            defense.teammates.forEach(t => {

                drawOtherPlayer(
                    t.x,
                    t.y,
                    t.number,
                    red
                );
            });

            if (defense.carrier) {

                const carrier = defense.carrier;
                const p = project(carrier.x, carrier.y);

                ctx.save();

                ctx.strokeStyle = "#ffda63";
                ctx.lineWidth = 3;

                ctx.beginPath();

                ctx.ellipse(
                    p.x,
                    p.y,
                    20,
                    10,
                    0,
                    0,
                    Math.PI * 2
                );

                ctx.stroke();
                ctx.restore();

                drawSprite(
                    "football",
                    carrier.x,
                    carrier.y,
                    22
                );
            }

            if (defense.looseBall) {

                const ball = defense.looseBall;
                const p = project(ball.x, ball.y);

                ctx.save();

                ctx.strokeStyle = "#ffda63";
                ctx.lineWidth = 4;

                ctx.beginPath();

                ctx.arc(
                    p.x,
                    p.y,
                    22 + Math.sin(
                        performance.now() / 120
                    ) * 4,
                    0,
                    Math.PI * 2
                );

                ctx.stroke();
                ctx.restore();

                drawSprite(
                    "football",
                    ball.x,
                    ball.y,
                    28
                );
            }

            if (defense.pass) {

                const pass = defense.pass;

                const progress = Math.min(
                    1,
                    pass.elapsed / pass.duration
                );

                const p = project(pass.x, pass.y);

                const height =
                    Math.sin(progress * Math.PI) * 65;

                ctx.save();

                ctx.translate(p.x, p.y - height);

                ctx.rotate(progress * Math.PI * 2);

                ctx.fillStyle = "#925b35";

                ctx.beginPath();

                ctx.ellipse(
                    0, 0,
                    10, 6,
                    0, 0,
                    Math.PI * 2
                );

                ctx.fill();

                ctx.strokeStyle = "#ffffff";
                ctx.lineWidth = 2;

                ctx.beginPath();
                ctx.moveTo(-4, 0);
                ctx.lineTo(4, 0);
                ctx.stroke();

                ctx.restore();
            }
        }

        function updateDefenseHUD() {

            if (!isDefense) return;

            const values = {
                "def-down": defense.down,

                "def-distance": Math.max(
                    1,
                    Math.ceil(
                        defense.lineOfScrimmage -
                        defense.firstDown
                    )
                ),

                "def-tackles": defense.tackles,
                "def-sacks": defense.sacks,
                "def-loss": defense.tacklesForLoss,
                "def-fumbles": defense.forcedFumbles,
                "def-interceptions": defense.interceptions,
                "def-recoveries": defense.recoveries,
                "def-level": defense.level
            };

            Object.entries(values).forEach(
                ([id, value]) => {

                    container.querySelector(
                        "#" + id
                    ).textContent = value;
                }
            );

            container.querySelector(
                "#td-count"
            ).textContent = defense.touchdowns;

            container.querySelector(
                "#yard-count"
            ).textContent = Math.round(defense.yardsAllowed);

            const selector = container.querySelector(
                "#defense-selector"
            );

            selector.hidden =
                defense.phase !== "ready";


            container.querySelector(
                "#def-snap-status"
            ).textContent =
                defense.snapTimer === null
                    ? "TAP READY TO START"
                    : "SNAP IN " +
                    Math.max(
                        1,
                        Math.ceil(defense.snapTimer)
                    );

            container.querySelector(
                "#def-difficulty"
            ).disabled =
                defense.snapTimer !== null;


            container.querySelector(
                "#def-difficulty"
            ).value = defense.difficulty;

            const tackleButton =
                container.querySelector("#context-action");

            const settings =
                Defense.difficulties[defense.difficulty];

            const inRange =
                defense.carrier &&
                defense.phase !== "ready" &&
                defense.phase !== "dead" &&
                Math.hypot(
                    player.x - defense.carrier.x,
                    player.y - defense.carrier.y
                ) <= settings.powerRadius;

            tackleButton.classList.toggle(
                "tackle-ready",
                Boolean(inRange)
            );


            tackleButton.textContent =
                defense.phase === "ready"
                    ? defense.snapTimer === null
                        ? "READY"
                        : "WAIT"
                    : defense.phase === "return"
                        ? "BREAK"
                        : defense.phase === "dead"
                            ? "WAIT"
                            : "TACKLE";

        }

        function updateInstructions() {

            const instruction = container.querySelector(
                "#game-instruction"
            );

            if (!instruction) return;

            let message = "";

            if (isOffense) {

                const messages = {

                    ready: "CHOOSE ROUTE • TAP SNAP",

                    route: "FOLLOW YOUR ROUTE • TAP PASS",

                    pass: Offense.AUTO_CATCH
                        ? "TRACK THE FOOTBALL • MOVE INTO RANGE"
                        : "TRACK THE FOOTBALL • TIME YOUR CATCH",

                    run: "SPRINT • JUKE • SPIN • SCORE",

                    dead: "PLAY COMPLETE • GET READY"
                };

                message = messages[offense.phase] || "";

            } else if (isDefense) {

                if (defense.phase === "ready") {

                    message = defense.snapTimer === null
                        ? "TAP READY TO BEGIN"
                        : "WATCH THE SNAP • GET READY";

                } else if (defense.phase === "dead") {

                    message = "PLAY COMPLETE • GET READY";

                } else if (defense.phase === "return") {

                    message = "TURNOVER! • RETURN TO THE END ZONE";

                } else if (defense.blocked) {

                    message = "BLOCKED! • TAP SHED";

                } else {

                    message = "CHASE THE BALL • TAP TACKLE";
                }

            } else {

                message = player.celebrating > 0
                    ? "TOUCHDOWN!"
                    : player.ball
                        ? "SPRINT • JUKE • REACH THE END ZONE"
                        : "COLLECT THE FOOTBALL";
            }

            if (instruction.textContent !== message) {
                instruction.textContent = message;
            }
        }

        function draw(dt) {
            drawStadium();
            drawField();

            PowerUps.draw(
                ctx,
                powerups,
                project
            );

            PowerUps.renderHUD(
                container.querySelector("#powerup-hud"),
                powerups
            );

            if (isDefense) {
                drawDefensePlayers();
            }

            if (isOffense) {
                drawRoute();
                drawOffensePlayers();
                drawOffenseBall();
            }

            if (!isOffense && !isDefense && !player.ball && player.celebrating <= 0) {
                drawSprite("football", ball.x, ball.y, 26);
            }

            const p = project(player.x, player.y);

            // Player shadow.
            ctx.beginPath();
            ctx.ellipse(
                p.x, p.y, 20 * p.scale,
                6 * p.scale, 0, 0, Math.PI * 2
            );
            ctx.fillStyle = "#00000055";
            ctx.fill();

            drawSprite(player.pose, player.x, player.y, 110);

            ctx.fillStyle = "#ffffff";
            ctx.font = "bold 13px Arial";
            ctx.textAlign = "center";
            ctx.fillText("#20", p.x, p.y + 17);

            if (player.ball) {
                ctx.fillStyle = "#ffd86b";
                ctx.fillText("●", p.x, p.y - 115 * p.scale);
            }

            // Animated snowfall.
            snow.forEach(s => {
                s.y += s.speed * dt;
                s.x += 12 * dt;

                if (s.y > H) s.y = -5;
                if (s.x > W) s.x = 0;

                ctx.beginPath();
                ctx.fillStyle = "#ffffffb0";
                ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
                ctx.fill();
            });

            container.querySelector("#td-count").textContent =
                player.touchdowns;

            container.querySelector("#yard-count").textContent =
                Math.floor(player.yards);

            container.querySelector("#stamina-fill").style.width =
                `${player.stamina}%`;

            updateOffenseHUD();
            updateDefenseHUD();

            if (powerups.enabled) {

                const touchdowns = isOffense
                    ? offense.touchdowns
                    : isDefense
                        ? defense.touchdowns
                        : player.touchdowns;

                container.querySelector(
                    "#arcade-score"
                ).textContent =
                    touchdowns * 7 + powerups.bonusPoints;
            }

            updateInstructions();

            messageTime -= dt;

            container.querySelector("#game-message").style.opacity =
                messageTime > 0 ? "1" : "0";
        }


        const stick = container.querySelector("#joystick");
        const knob = container.querySelector("#joystick-knob");

        function moveJoystick(e) {
            if (joystick.pointer !== e.pointerId) return;

            const rect = stick.getBoundingClientRect();

            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            let dx = e.clientX - centerX;
            let dy = e.clientY - centerY;

            const radius = rect.width * 0.32;
            const distance = Math.hypot(dx, dy);

            if (distance > radius) {
                dx = dx / distance * radius;
                dy = dy / distance * radius;
            }

            joystick.x = dx / radius;
            joystick.y = dy / radius;

            if (Math.hypot(joystick.x, joystick.y) < 0.12) {
                joystick.x = 0;
                joystick.y = 0;
            }

            knob.style.transform =
                `translate(${dx}px, ${dy}px)`;
        }

        function releaseJoystick(e) {
            if (e && joystick.pointer !== e.pointerId) return;

            joystick.pointer = null;
            joystick.x = 0;
            joystick.y = 0;

            knob.style.transform = "translate(0px, 0px)";
        }

        stick.addEventListener("pointerdown", e => {
            e.preventDefault();

            if (joystick.pointer !== null) return;

            joystick.pointer = e.pointerId;

            stick.setPointerCapture(e.pointerId);

            moveJoystick(e);
        });

        stick.addEventListener("pointermove", moveJoystick);
        stick.addEventListener("pointerup", releaseJoystick);
        stick.addEventListener("pointercancel", releaseJoystick);
        stick.addEventListener(
            "lostpointercapture", releaseJoystick
        );


        const allowed = [
            "arrowup", "arrowdown", "arrowleft", "arrowright",
            "w", "a", "s", "d", "shift", "q", "e", "j", " "
        ];

        function keyDown(e) {
            if (tutorialOpen) return;
            const key = e.key.toLowerCase();

            if (!allowed.includes(key)) return;

            e.preventDefault();

            if (!keys.has(key)) pressed.add(key);
            keys.add(key);
        }

        function keyUp(e) {
            keys.delete(e.key.toLowerCase());
        }

        function clearKeys() {
            keys.clear();
            pressed.clear();
            pointers.clear();
            releaseJoystick();
        }

        window.addEventListener("keydown", keyDown);
        window.addEventListener("keyup", keyUp);
        window.addEventListener("blur", clearKeys);

        function releaseActionPointer(e) {

            const key = pointers.get(e.pointerId);

            if (key === undefined) return;

            pointers.delete(e.pointerId);

            if (![...pointers.values()].includes(key)) {
                keys.delete(key);
                pressed.delete(key);
            }
        }

        function handleVisibilityChange() {

            if (document.hidden) {
                clearKeys();
            }
        }

        window.addEventListener(
            "pointerup", releaseActionPointer
        );

        window.addEventListener(
            "pointercancel", releaseActionPointer
        );

        document.addEventListener(
            "visibilitychange", handleVisibilityChange
        );

        container.querySelectorAll("[data-key]").forEach(btn => {
            btn.addEventListener("pointerdown", e => {
                e.preventDefault();

                const key = btn.dataset.key;

                btn.setPointerCapture(e.pointerId);
                pointers.set(e.pointerId, key);
                keys.add(key);
                pressed.add(key);
            });

            const release = e => {
                const key = pointers.get(e.pointerId);

                pointers.delete(e.pointerId);

                if (![...pointers.values()].includes(key)) {
                    keys.delete(key);
                }
            };

            btn.addEventListener("pointerup", release);
            btn.addEventListener("pointercancel", release);
            btn.addEventListener("lostpointercapture", release);
        });

        container.querySelector("#reset-drill").onclick =
            resetDrill;

        if (careerOptions) {

            container.querySelector(
                "#reset-drill"
            ).style.display = "none";

            const difficultySelector =
                container.querySelector(
                    isOffense
                        ? "#off-difficulty"
                        : "#def-difficulty"
                );

            if (difficultySelector) {

                difficultySelector.style.display = "none";
            }
        }

        if (isOffense) {

            container.querySelector("#change-route").onclick = () => {

                Offense.nextRoute(offense, player);

                camera.x = player.x;
                camera.y = player.y;

                announce(
                    offense.route.name + " ROUTE",
                    1
                );
            };

            container.querySelector("#off-difficulty").onchange = e => {

                if (offense.phase !== "ready") return;

                offense.difficulty = e.target.value;

                Offense.prepare(offense, player);

                camera.x = player.x;
                camera.y = player.y;

                announce(
                    offense.difficulty.toUpperCase() +
                    " DIFFICULTY",
                    1.5
                );
            };
        }


        if (isDefense) {

            container.querySelector(
                "#def-difficulty"
            ).onchange = e => {

                if (defense.phase !== "ready") return;

                defense.difficulty = e.target.value;

                Defense.prepare(defense, player);

                camera.x = player.x;
                camera.y = player.y;

                announce(
                    defense.difficulty.toUpperCase() +
                    " DIFFICULTY",
                    1.5
                );
            };
        }

        container.querySelector("#exit-drill").onclick = () => {

            if (careerOptions) {

                if (!confirm(
                    "Leave this drive? Leaving during a live play forfeits the possession."
                )) return;

                stop();
                careerOptions.onExit();
                return;
            }

            stop();
            document.querySelector("#back").click();
        };

        cleanup = () => {

            window.removeEventListener("keydown", keyDown);
            window.removeEventListener("keyup", keyUp);
            window.removeEventListener("blur", clearKeys);

            window.removeEventListener(
                "pointerup", releaseActionPointer
            );

            window.removeEventListener(
                "pointercancel", releaseActionPointer
            );

            document.removeEventListener(
                "visibilitychange", handleVisibilityChange
            );

            clearKeys();
        };



        /* ==========================================
           FIRST-TIME GAMEPLAY TUTORIALS
           ========================================== */

        let tutorialOpen = false;

        const tutorialKey =
            "patrick-gridiron-tutorial-" + mode;

        const tutorialContent = {

            offense: {

                title: "OWN THE FIELD",

                subtitle: "WIDE RECEIVER",

                instructions: [

                    ["🕹️", "MOVEMENT",
                        "Use the joystick to move Patrick."],

                    ["🏈", "SNAP & PASS",
                        "Choose a route, tap SNAP, then run your route. Tap PASS to call for the football."],

                    ["🎯", "MAKE THE CATCH",
                        Offense.AUTO_CATCH
                            ? "Move toward the football. Patrick catches automatically when in range at the right time."
                            : "Move toward the football and tap CATCH when ready."],

                    ["⚡", "BREAK AWAY",
                        "Sprint, juke and spin to escape defenders and reach the end zone."]
                ]
            },

            defense: {

                title: "SHUT THEM DOWN",

                subtitle: "DEFENSIVE END",

                instructions: [

                    ["🕹️", "MOVEMENT",
                        "Use the joystick to pursue the opposing offense."],

                    ["🏈", "WATCH THE SNAP",
                        "Tap READY and wait for the snap."],

                    ["💪", "SHED BLOCKERS",
                        "Tap SHED to break away from blockers."],

                    ["🎯", "MAKE THE TACKLE",
                        "Close in on the ball carrier and tap TACKLE. Recover loose footballs and return turnovers for touchdowns."]
                ]
            },

            training: {

                title: "BUILD YOUR SKILLS",

                subtitle: "TRAINING CAMP",

                instructions: [

                    ["🕹️", "MOVEMENT",
                        "Use the joystick to move around the field."],

                    ["🏈", "COLLECT THE BALL",
                        "Move Patrick toward the football to pick it up."],

                    ["⚡", "SPECIAL MOVES",
                        "Practice sprinting, juking and spinning."],

                    ["🏆", "SCORE",
                        "Carry the football into the end zone."]
                ]
            }
        };

        function showTutorial() {

            if (tutorialOpen) return;

            tutorialOpen = true;

            clearKeys();

            const tutorial =
                tutorialContent[mode] ||
                tutorialContent.training;

            const overlay =
                document.createElement("div");

            overlay.id = "game-tutorial";
            overlay.className = "game-tutorial";

            overlay.setAttribute("role", "dialog");
            overlay.setAttribute("aria-modal", "true");
            overlay.setAttribute(
                "aria-labelledby",
                "tutorial-title"
            );

            overlay.innerHTML = `

                <section class="tutorial-card">

                    <div class="tutorial-heading">

                        <small>TRAINING BRIEFING</small>

                        <span>${tutorial.subtitle}</span>

                    </div>

                    <h2 id="tutorial-title">
                        ${tutorial.title}
                    </h2>

                    <div class="tutorial-grid">

                        ${tutorial.instructions.map(
                ([icon, title, description]) => `

                                <div class="tutorial-item">

                                    <span class="tutorial-icon">
                                        ${icon}
                                    </span>

                                    <div>
                                        <strong>${title}</strong>
                                        <p>${description}</p>
                                    </div>

                                </div>

                            `
            ).join("")}

                    </div>

                    ${powerups.enabled ? `

                        <p class="tutorial-bonus">
                            🎁 Collect Christmas presents
                            for special power-ups and
                            bonus points!
                        </p>

                    ` : ""}

                    <div class="tutorial-footer">

                        <label>
                            <input
                                type="checkbox"
                                id="tutorial-remember"
                                checked>
                            Don't show automatically again
                        </label>

                        <button
                            class="action"
                            id="tutorial-continue">
                            LET'S PLAY →
                        </button>

                    </div>

                </section>
            `;

            container.appendChild(overlay);

            overlay.querySelector(
                "#tutorial-continue"
            ).onclick = () => {

                try {

                    if (
                        overlay.querySelector(
                            "#tutorial-remember"
                        ).checked
                    ) {

                        localStorage.setItem(
                            tutorialKey,
                            "seen"
                        );

                    } else {

                        localStorage.removeItem(
                            tutorialKey
                        );
                    }

                } catch (error) {

                    console.warn(
                        "Tutorial preference unavailable."
                    );
                }

                overlay.remove();

                clearKeys();

                tutorialOpen = false;

                last = performance.now();
            };

            overlay.querySelector(
                "#tutorial-continue"
            ).focus();
        }

        container.querySelector(
            "#game-help"
        ).onclick = showTutorial;

        let last = performance.now();

        const careerState = isOffense
            ? offense
            : defense;

        let possessionEnding = false;
        let possessionEndTimer = 0;

        function loop(now) {

    if (GameDevice.shouldPause()) {

        clearKeys();

        last = now;

        frame = requestAnimationFrame(loop);

        return;
    }

    if (tutorialOpen) {

        last = now;

        frame = requestAnimationFrame(loop);

        return;
    }

            const dt = Math.min(
                (now - last) / 1000,
                0.05
            );

            last = now;

            if (possessionEnding) {

                possessionEndTimer -= dt;

                draw(dt);

                if (possessionEndTimer <= 0) {

                    stop();

                    careerOptions.onPossessionEnd();

                    return;
                }

                frame = requestAnimationFrame(loop);
                return;
            }

            const previousPhase =
                careerState?.phase;

            const previousSnap =
                defense?.snapTimer;

            const touchdownsBefore =
                careerState?.touchdowns ??
                player.touchdowns;

            update(dt);

            const touchdownsAfter =
                careerState?.touchdowns ??
                player.touchdowns;

            if (
                powerups.enabled &&
                touchdownsAfter > touchdownsBefore
            ) {

                PowerUps.scoreTouchdown(
                    powerups,
                    announce
                );
            }

            if (careerOptions && careerState) {

                const playStarted =
                    previousPhase === "ready" &&
                    careerState.phase !== "ready";

                const defenseCountdownStarted =
                    isDefense &&
                    previousPhase === "ready" &&
                    previousSnap === null &&
                    defense.snapTimer !== null;

                if (
                    playStarted ||
                    defenseCountdownStarted
                ) {
                    careerOptions.onPlayStart();
                }

                if (
                    previousPhase !== "dead" &&
                    careerState.phase === "dead"
                ) {

                    const ended =
                        careerOptions.onPlayEnd(
                            careerState,
                            player
                        );

                    if (ended) {

                        possessionEnding = true;
                        possessionEndTimer = 2.5;
                    }

                    const scoreboard =
                        container.querySelector(
                            "#live-career-score"
                        );

                    if (scoreboard) {
                        scoreboard.innerHTML =
                            careerOptions.scoreboard();
                    }
                }

                // Fatigue limits available stamina
                // throughout the career game.

                player.stamina = Math.min(
                    player.stamina,
                    careerOptions.getEnergy()
                );
            }

            draw(dt);

            frame = requestAnimationFrame(loop);
        }

        resetDrill();

        if (careerOptions && careerState) {

            careerState.difficulty =
                careerOptions.difficulty;

            if (careerOptions.checkpoint) {

                Object.assign(
                    careerState,
                    careerOptions.checkpoint.state
                );

                if (isOffense) {
                    careerState.routeIndex++;
                }
            }

            if (isOffense) {

                Offense.prepare(
                    careerState,
                    player
                );

            } else {

                Defense.prepare(
                    careerState,
                    player
                );
            }

            player.stamina =
                careerOptions.getEnergy();

            camera.x = player.x;
            camera.y = player.y;

            const difficultySelector =
                container.querySelector(
                    isOffense
                        ? "#off-difficulty"
                        : "#def-difficulty"
                );

            if (difficultySelector) {

                difficultySelector.value =
                    careerOptions.difficulty;
            }
        }

        draw(0);

        try {

            if (
                localStorage.getItem(tutorialKey)
                !== "seen"
            ) {

                showTutorial();
            }

        } catch (error) {

            showTutorial();
        }

        frame = requestAnimationFrame(loop);

    }

    return { start, stop };

})();
