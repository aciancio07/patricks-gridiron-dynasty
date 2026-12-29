
"use strict";

// ==========================================
// MILESTONE 5.2 — CAREER GAME CONTROLLER
// ==========================================

const CareerGame = (() => {

    const statNames = {
        receptions: "Receptions",
        receivingYards: "Receiving Yards",
        receivingTouchdowns: "Receiving TDs",
        tackles: "Tackles",
        sacks: "Sacks",
        tacklesForLoss: "Tackles for Loss",
        forcedFumbles: "Forced Fumbles",
        recoveries: "Recoveries",
        interceptions: "Interceptions",
        pickSixes: "Pick Sixes",
        defensiveTouchdowns: "Defensive TDs"
    };

    function emptyStats() {
        return Object.fromEntries(
            Object.keys(statNames).map(key => [key, 0])
        );
    }

    function getMode(game) {
        return game.possession % 2 === 0
            ? "offense"
            : "defense";
    }

    function quarterName(game) {
        return game.possession < 4
            ? "QUARTER " + (game.possession + 1)
            : "OVERTIME " +
            Math.floor((game.possession - 4) / 2 + 1);
    }

    function teamName(career) {
        return Teams.getTeam(
            career.stage,
            career.teamId
        ).name;
    }

    function scoreboard(career, game) {
        return `
            <div class="dynasty-scoreboard">
                <div>
                    <small>${teamName(career)}</small>
                    <strong>${game.playerScore}</strong>
                </div>
                <div>
                   <small>
    ${game.week === 9
                ? "SEMIFINAL"
                : game.week === 10
                    ? "CHAMPIONSHIP"
                    : "WEEK " + game.week}
</small>
                    <b>${quarterName(game)}</b>
                </div>
                <div>
                    <small>${game.opponent}</small>
                    <strong>${game.opponentScore}</strong>
                </div>
            </div>
        `;
    }

    function open(container) {
        const career = Career.getCurrent();

        if (!career || career.retired) return;

        if (!career.activeGame) {

            const matchup = career.season.schedule.find(
                game => !game.played
            );

            if (!matchup) return;

            career.activeGame = {
                week: matchup.week,
                opponent: matchup.opponent,
                opponentId: matchup.opponentId,
                difficulty: career.difficulty,
                playerScore: 0,
                opponentScore: 0,
                possession: 0,
                fatigue: 0,
                stats: emptyStats(),
                checkpoint: null,
                inPlay: false,
                history: [],
                finished: false
            };

            if (!Career.save()) {
                career.activeGame = null;
                return;
            }
        }

        const game = career.activeGame;

        // An interrupted live play cannot be replayed
        // to erase an unfavorable result.

        if (game.inPlay) {

            const mode = getMode(game);

            if (mode === "defense") {
                game.opponentScore += 7;
            }

            completePossession(
                game,
                "INTERRUPTED DRIVE — FORFEITED"
            );

            Career.save();
        }

        render(container);
    }

    function completePossession(game, result) {

        game.history.push({
            quarter: quarterName(game),
            mode: getMode(game),
            result,
            playerScore: game.playerScore,
            opponentScore: game.opponentScore
        });

        game.possession++;
        game.checkpoint = null;
        game.inPlay = false;

        const regulationComplete =
            game.possession >= 4;

        const pairedPossessionsComplete =
            game.possession % 2 === 0;

        if (
            regulationComplete &&
            pairedPossessionsComplete &&
            game.playerScore !== game.opponentScore
        ) {
            game.finished = true;
        }
    }

    function render(container) {

        Gridiron.stop();

        document.querySelector("#panel")
            .classList.remove("game-active");
        document.querySelector("#panel").scrollTop = 0;
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;

        requestAnimationFrame(() => {
            window.scrollTo(0, 0);
        });

        const career = Career.getCurrent();
        const game = career.activeGame;

        if (!game) {
            Career.renderDashboard(container);
            return;
        }

        if (game.finished) {
            finalize(container);
            return;
        }

        const mode = getMode(game);

        const lastDrive =
            game.history[game.history.length - 1];

        container.innerHTML = `
            <div class="career-heading">
                <h2>
                    ${game.possession === 0
                ? "GAME DAY"
                : quarterName(game)}
                </h2>
                <p>DYNASTY CAREER</p>
            </div>

            <section class="career-card">

                ${scoreboard(career, game)}

                ${lastDrive ? `
                    <p class="career-gold">
                        ${lastDrive.result}
                    </p>
                ` : ""}

                <div class="dynasty-matchup">

                    <img
                        src="assets/sprites/idle.png"
                        alt="Patrick #20">

                    <div>
                        <h2>
                            ${mode === "offense"
                ? "WIDE RECEIVER"
                : "DEFENSIVE END"}
                        </h2>

                        <p>
                            ${mode === "offense"
                ? "Move the chains and score a touchdown."
                : "Stop the opposing offense or force a turnover."}
                        </p>

                        <p>
                            Difficulty:
                            ${game.difficulty.toUpperCase()}
                        </p>

                        <p>
                            Energy:
                            ${100 - game.fatigue}%
                        </p>
                    </div>

                </div>

                <button
                    class="action"
                    id="career-start-possession">
                    ${game.checkpoint
                ? "RESUME DRIVE"
                : game.possession === 0
                    ? "KICKOFF"
                    : "START NEXT POSSESSION"}
                </button>

                <button
                    class="secondary"
                    id="career-save-exit">
                    Save & Return to Headquarters
                </button>

                <p>
                    <small>
                        Completed plays save automatically.
                        Leaving during a live play forfeits
                        the current drive.
                    </small>
                </p>

            </section>

            ${game.history.length ? `
                <section class="career-card">
                    <h3>GAME SUMMARY</h3>
                    ${game.history.map(drive => `
                        <div class="career-stat-row">
                            <span>
                                ${drive.quarter}
                                · ${drive.mode.toUpperCase()}
                            </span>
                            <strong>${drive.result}</strong>
                        </div>
                    `).join("")}
                </section>
            ` : ""}
        `;

        container.querySelector(
            "#career-start-possession"
        ).onclick = () => play(container);

        container.querySelector(
            "#career-save-exit"
        ).onclick = () => {

            if (Career.save()) {
                Career.renderDashboard(container);
            }
        };
    }

    function play(container) {

        const career = Career.getCurrent();
        const game = career.activeGame;
        const mode = getMode(game);

        document.querySelector("#panel")
            .classList.add("game-active");

        Gridiron.start(container, mode, {

            difficulty: game.difficulty,

            attributes: {
                ...career.progression.attributes
            },

            checkpoint: game.checkpoint,

            getEnergy: () => 100 - game.fatigue,

            scoreboard: () => scoreboard(career, game),

            onPlayStart() {

                game.inPlay = true;
                Career.save();
            },

            onPlayEnd(state, player) {

                game.inPlay = false;

                const previous =
                    game.checkpoint?.state || {};

                const statMap = mode === "offense"
                    ? {
                        receptions: "receptions",
                        receivingYards: "receivingYards",
                        touchdowns: "receivingTouchdowns"
                    }
                    : {
                        tackles: "tackles",
                        sacks: "sacks",
                        tacklesForLoss: "tacklesForLoss",
                        forcedFumbles: "forcedFumbles",
                        recoveries: "recoveries",
                        iinterceptions: "interceptions",
                        pickSixes: "pickSixes",
                        touchdowns: "defensiveTouchdowns"
                    };

                Object.entries(statMap).forEach(
                    ([source, destination]) => {

                        const change =
                            (state[source] || 0) -
                            (previous[source] || 0);

                        game.stats[destination] =
                            (game.stats[destination] || 0) +
                            Math.max(0, change);
                    }
                );

                // Fatigue persists throughout this game.

                const exertion = Math.max(
                    0,
                    100 - game.fatigue - player.stamina
                );

                game.fatigue = Math.min(
                    40,
                    game.fatigue +
                    2 +
                    Math.round(exertion * 0.12)
                );

                let driveEnded = false;

                if (mode === "offense") {

                    if (
                        state.touchdowns >
                        (previous.touchdowns || 0)
                    ) {
                        game.playerScore += 7;
                        driveEnded = true;
                    }

                    if (
                        state.interceptions >
                        (previous.interceptions || 0) ||
                        state.result.includes(
                            "TURNOVER ON DOWNS"
                        )
                    ) {
                        driveEnded = true;
                    }

                } else {

                    if (
                        state.opponentTD >
                        (previous.opponentTD || 0)
                    ) {
                        game.opponentScore += 7;
                        driveEnded = true;
                    }

                    if (
                        state.touchdowns >
                        (previous.touchdowns || 0)
                    ) {
                        game.playerScore += 7;
                        driveEnded = true;
                    }

                    if (
                        state.stops >
                        (previous.stops || 0)
                    ) {
                        driveEnded = true;
                    }
                }

                if (driveEnded) {

                    completePossession(
                        game,
                        state.result
                    );

                } else {

                    game.checkpoint = {
                        state: JSON.parse(
                            JSON.stringify(state)
                        )
                    };
                }

                Career.save();

                return driveEnded;
            },

            onPossessionEnd() {
                render(container);
            },

            onExit() {

                Gridiron.stop();

                if (game.inPlay) {
                    open(container);
                } else {
                    render(container);
                }
            }
        });
    }

    function finalize(container) {

        const career = Career.getCurrent();
        const game = career.activeGame;
        const season = career.season;

        const matchup = season.schedule.find(
            item => item.week === game.week
        );

        const won =
            game.playerScore > game.opponentScore;

        const newlyCompleted = !matchup.played;

        const levelBefore = career.progression.level;

        // Prevent duplicate career statistics.

        if (!matchup.played) {

            matchup.played = true;
            matchup.result = won ? "W" : "L";
            matchup.playerScore = game.playerScore;
            matchup.opponentScore = game.opponentScore;
            matchup.stats = { ...game.stats };
            matchup.history = [...game.history];

            matchup.development = PlayerDevelopment.awardGame(
                career,
                game.stats,
                won
            );

            if (won) {
                season.wins++;
            } else {
                season.losses++;
            }

            for (const stats of [
                career.stats,
                season.stats
            ]) {

                stats.games++;
                stats[won ? "wins" : "losses"]++;

                Object.entries(game.stats).forEach(
                    ([key, value]) => {
                        stats[key] =
                            (stats[key] || 0) + value;
                    }
                );
            }

            season.week = game.week + 1;

            season.completed = season.schedule.every(
                item => item.played
            );

            League.afterGame(career, matchup);
        }

        career.activeGame = null;

        const saved = Career.save();


        container.innerHTML = `
            <div class="final-results">

                <div class="results-heading">
                    <h2>FINAL SCORE</h2>

                    <strong class="${won ? "result-victory" : "result-defeat"
            }">
                        ${won ? "VICTORY!" : "DEFEAT"}
                    </strong>
                </div>

                <div class="dynasty-scoreboard">
                    <div>
                        <small>${teamName(career)}</small>
                        <strong>${game.playerScore}</strong>
                    </div>

                    <b>FINAL</b>

                    <div>
                        <small>${game.opponent}</small>
                        <strong>${game.opponentScore}</strong>
                    </div>
                </div>

                <div class="results-columns">

                    <section class="results-development">

                        ${PlayerDevelopment.renderReward(
                matchup.development
            )}

                        ${matchup.playoff === "championship"
                && won ? `

                            <section class="career-card league-champion">

                                <h2>🏆 CHAMPIONS!</h2>
                                <h3>PATRICK #20</h3>

                                <p>
                                    CHAMPIONSHIP TROPHY UNLOCKED
                                </p>

                                <h2>+500 BONUS XP</h2>

                                ${season.championshipReward
                ?.levelsGained > 0 ? `
                                    <p>
                                        LEVEL UP!
                                        +${season.championshipReward.skillPoints}
                                        Skill Points
                                    </p>
                                ` : ""}

                            </section>

                        ` : ""}

                    </section>

                    <section class="career-card results-stats">

                        <h3>PATRICK #20 — GAME STATISTICS</h3>

                        ${Object.entries(game.stats).map(
                    ([key, value]) => `
                                <div class="career-stat-row">
                                    <span>${statNames[key] || key}</span>
                                    <strong>
                                        ${Math.round(value)}
                                    </strong>
                                </div>
                            `
                ).join("")}

                    </section>

                </div>

                <div class="results-footer">

                    <div>
                        <strong>
                            SEASON RECORD:
                            ${season.wins}–${season.losses}
                        </strong>

                        <small class="${saved ? "result-saved" : "result-defeat"
            }">
                            ${saved
                ? "✓ GAME RESULT SAVED"
                : "SAVE FAILED — CHECK BROWSER STORAGE"}
                        </small>
                    </div>

                    <button
                        class="action"
                        id="career-game-finish">
                        CONTINUE TO DYNASTY HQ →
                    </button>

                </div>

            </div>
        `;

        container.querySelector(
    "#career-game-finish"
).onclick = () => {

    if (Career.save()) {
        Career.renderDashboard(container);
    }
};

if (saved && newlyCompleted) {

    const levelsGained =
        career.progression.level - levelBefore;

    const showLevelUp = () => {

        if (levelsGained > 0) {

            Celebrations.levelUp(
                career,
                levelsGained,
                levelsGained * 3
            );
        }
    };

    if (matchup.playoff === "championship" && won) {

        Celebrations.championship(
            career,
            showLevelUp
        );

    } else {

        showLevelUp();
    }
}
    }

    return { open };

})();
