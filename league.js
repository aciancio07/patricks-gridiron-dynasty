
"use strict";

/* ==========================================
   MILESTONE 5.4 — LEAGUE & CHAMPIONSHIPS
   ========================================== */

const League = (() => {

    function ensure(career) {

        const season = career.season;

        if (season.league) return season.league;

        const teams = Teams.getLeague(career.stage);

        const league = {
            records: teams.map(team => ({
                id: team.id,
                name: team.name,
                rating: team.rating,
                wins: 0,
                losses: 0,
                pointsFor: 0,
                pointsAgainst: 0
            })),
            processedWeeks: [],
            results: [],
            rounds: [],
            playoffs: null,
            champion: null,
            finished: false
        };

        // Generate a complete round-robin schedule.
        // Nine teams means one team has a bye each round.

        let rotation = [
            ...teams.map(team => team.id),
            null
        ];

        for (let round = 0;
            round < rotation.length - 1;
            round++) {

            const games = [];

            for (let i = 0;
                i < rotation.length / 2;
                i++) {

                const a = rotation[i];
                const b =
                    rotation[rotation.length - 1 - i];

                if (a && b) {
                    games.push({ a, b });
                }
            }

            league.rounds.push(games);

            rotation.splice(
                1,
                0,
                rotation.pop()
            );
        }

        season.league = league;

        return league;
    }

    function record(league, id) {

        return league.records.find(
            team => team.id === id
        );
    }

    function addResult(
        league,
        a,
        b,
        scoreA,
        scoreB
    ) {

        const teamA = record(league, a);
        const teamB = record(league, b);

        if (!teamA || !teamB) return;

        teamA.pointsFor += scoreA;
        teamA.pointsAgainst += scoreB;

        teamB.pointsFor += scoreB;
        teamB.pointsAgainst += scoreA;

        if (scoreA > scoreB) {
            teamA.wins++;
            teamB.losses++;
        } else {
            teamB.wins++;
            teamA.losses++;
        }

        league.results.push({
            a,
            b,
            scoreA,
            scoreB
        });
    }

    function simulate(league, a, b, count = true) {

        const teamA = record(league, a);
        const teamB = record(league, b);

        const probability = Math.max(
            0.20,
            Math.min(
                0.80,
                0.5 +
                (teamA.rating - teamB.rating) / 50
            )
        );

        const winner =
            Math.random() < probability ? a : b;

        const loserScore =
            Math.floor(Math.random() * 4) * 7;

        const winnerScore =
            loserScore +
            (1 + Math.floor(Math.random() * 3)) * 7;

        const scoreA =
            winner === a ? winnerScore : loserScore;

        const scoreB =
            winner === b ? winnerScore : loserScore;

        if (count) {
            addResult(
                league,
                a,
                b,
                scoreA,
                scoreB
            );
        }

        return {
            a,
            b,
            scoreA,
            scoreB,
            winner
        };
    }

    function standings(career) {

    const league = ensure(career);

    const winPercentage = team =>
        team.wins /
        Math.max(1, team.wins + team.losses);

    return [...league.records].sort(
        (a, b) =>
            winPercentage(b) - winPercentage(a) ||
            (b.pointsFor - b.pointsAgainst) -
            (a.pointsFor - a.pointsAgainst) ||
            b.pointsFor - a.pointsFor ||
            a.id.localeCompare(b.id)
    );
}

    function processRegularGame(career, matchup) {

        const league = ensure(career);

        if (
            league.processedWeeks.includes(matchup.week)
        ) return;

        addResult(
            league,
            career.teamId,
            matchup.opponentId,
            matchup.playerScore,
            matchup.opponentScore
        );

        const round = league.rounds.find(
            games => games.some(game =>
                (
                    game.a === career.teamId &&
                    game.b === matchup.opponentId
                ) ||
                (
                    game.b === career.teamId &&
                    game.a === matchup.opponentId
                )
            )
        );

        if (round) {

            round.forEach(game => {

                if (
                    game.a !== career.teamId &&
                    game.b !== career.teamId
                ) {
                    simulate(
                        league,
                        game.a,
                        game.b
                    );
                }
            });
        }

        league.processedWeeks.push(matchup.week);

        // Simulate the round in which Patrick's
        // team has its bye after the regular season.

        if (league.processedWeeks.length === 8) {

            const byeRound = league.rounds.find(
                games => !games.some(game =>
                    game.a === career.teamId ||
                    game.b === career.teamId
                )
            );

            if (byeRound) {

                byeRound.forEach(game =>
                    simulate(
                        league,
                        game.a,
                        game.b
                    )
                );
            }

            beginPlayoffs(career);
        }
    }

    function addPlayoffGame(
        career,
        opponentId,
        round
    ) {

        const opponent = Teams.getTeam(
            career.stage,
            opponentId
        );

        const week = round === "semifinal"
            ? 9
            : 10;

        career.season.schedule.push({
            week,
            opponentId,
            opponent: opponent.name,
            rating: opponent.rating,
            home: true,
            played: false,
            result: null,
            playerScore: null,
            opponentScore: null,
            playoff: round
        });

        career.season.week = week;
        career.season.playoffRound = round;
        career.season.completed = false;
    }

    function beginPlayoffs(career) {

        const league = ensure(career);

        if (league.playoffs) return;

        const seeds = standings(career).slice(0, 4);

        const pairs = [
            [seeds[0].id, seeds[3].id],
            [seeds[1].id, seeds[2].id]
        ];

        league.playoffs = {
            seeds: seeds.map(team => team.id),
            semifinals: [],
            finalists: [],
            championship: null
        };

        let qualified = false;

        pairs.forEach(([a, b]) => {

            if (
                a === career.teamId ||
                b === career.teamId
            ) {

                qualified = true;

                league.playoffs.semifinals.push({
                    a,
                    b,
                    winner: null
                });

                addPlayoffGame(
                    career,
                    a === career.teamId ? b : a,
                    "semifinal"
                );

            } else {

                league.playoffs.semifinals.push(
                    simulate(league, a, b, false)
                );
            }
        });

        if (!qualified) {

            league.playoffs.finalists =
                league.playoffs.semifinals.map(
                    game => game.winner
                );

            const [a, b] =
                league.playoffs.finalists;

            league.playoffs.championship =
                simulate(league, a, b, false);

            finishSeason(
                career,
                league.playoffs.championship.winner
            );
        }
    }

    function processPlayoffGame(career, matchup) {

        const league = ensure(career);

        const won = matchup.result === "W";

        const winner = won
            ? career.teamId
            : matchup.opponentId;

        if (matchup.playoff === "semifinal") {

            const semifinal =
                league.playoffs.semifinals.find(
                    game =>
                        game.a === career.teamId ||
                        game.b === career.teamId
                );

            semifinal.scoreA =
                semifinal.a === career.teamId
                    ? matchup.playerScore
                    : matchup.opponentScore;

            semifinal.scoreB =
                semifinal.b === career.teamId
                    ? matchup.playerScore
                    : matchup.opponentScore;

            semifinal.winner = winner;

            league.playoffs.finalists =
                league.playoffs.semifinals.map(
                    game => game.winner
                );

            const [a, b] =
                league.playoffs.finalists;

            if (won) {

                addPlayoffGame(
                    career,
                    a === career.teamId ? b : a,
                    "championship"
                );

            } else {

                league.playoffs.championship =
                    simulate(league, a, b, false);

                finishSeason(
                    career,
                    league.playoffs.championship.winner
                );
            }

        } else {

            league.playoffs.championship = {
                a: career.teamId,
                b: matchup.opponentId,
                scoreA: matchup.playerScore,
                scoreB: matchup.opponentScore,
                winner
            };

            finishSeason(career, winner);
        }
    }

    function finishSeason(career, champion) {

        const season = career.season;
        const league = ensure(career);

        if (league.finished) return;

        league.champion = champion;
        league.finished = true;

        season.completed = true;
        season.playoffRound = null;

        if (champion === career.teamId) {

            season.championship = true;

            career.stats.championships++;
            season.stats.championships++;

            const levelsGained = Progression.addXP(
                career.progression,
                Progression.rewards.championship
            );

            season.championshipReward = {
                xp: Progression.rewards.championship,
                levelsGained,
                skillPoints: levelsGained * 3
            };

            career.trophies.push({
                type: "championship",
                stage: career.stage,
                year: season.year,
                team: career.teamId,
                name:
                    Career.stageName(career.stage) +
                    " Championship",
                earnedAt: new Date().toISOString()
            });
        }
    }

    function afterGame(career, matchup) {

        if (matchup.playoff) {
            processPlayoffGame(career, matchup);
        } else {
            processRegularGame(career, matchup);
        }
    }

    function sync(career) {

        // Reconstruct league standings for existing
        // careers created before Milestone 5.4.

        ensure(career);

        career.season.schedule
            .filter(game =>
                game.played && !game.playoff
            )
            .forEach(game =>
                processRegularGame(career, game)
            );
    }

    function advanceSeason(career) {
        if (career.retired) return false;
        if (!career.season.completed) return false;
        if (career.activeGame) return false;

        // Recruitment and drafting will be
        // introduced in Milestone 5.5.

        if (
            career.stage !== "professional" &&
            career.season.year >= 4
        ) return false;

        const previous = career.season;

        career.seasonHistory.push(
            JSON.parse(JSON.stringify({
                ...previous,
                stage: career.stage,
                teamId: career.teamId
            }))
        );

        const stats = Object.fromEntries(
            Object.keys(previous.stats).map(
                key => [key, 0]
            )
        );

        career.careerYear++;

        career.season = {
            year: previous.year + 1,
            week: 1,
            wins: 0,
            losses: 0,
            completed: false,
            playoffRound: null,
            championship: false,
            schedule: Teams.createSchedule(
                career.stage,
                career.teamId
            ),
            stats
        };

        ensure(career);

        return Career.save();
    }

    function teamName(career, id) {

        return Teams.getTeam(
            career.stage,
            id
        )?.name || "TBD";
    }

    function render(career) {

        const league = ensure(career);

        const rows = standings(career);

        const playoffs = league.playoffs;

        const bracketGame = game => `
            <div class="league-bracket-game">
                <div>
                    ${teamName(career, game.a)}
                    <strong>
                        ${game.scoreA ?? "—"}
                    </strong>
                </div>
                <div>
                    ${teamName(career, game.b)}
                    <strong>
                        ${game.scoreB ?? "—"}
                    </strong>
                </div>
                ${game.winner ? `
                    <small class="career-gold">
                        WINNER:
                        ${teamName(career, game.winner)}
                    </small>
                ` : `
                    <small>UPCOMING</small>
                `}
            </div>
        `;

        return `
            <section class="career-card league-card">

                <h3>
    ${playoffs
                ? "REGULAR SEASON STANDINGS"
                : "LEAGUE STANDINGS"}
</h3>

                <p>
                    Top four teams qualify for playoffs.
                </p>

                <table class="league-table">
                    <thead>
                        <tr>
                            <th>RK</th>
                            <th>TEAM</th>
<th>GP</th>
<th>W</th>
<th>L</th>
<th>PCT</th>
                            <th>PF</th>
                            <th>PA</th>
                            <th>DIFF</th>
                        </tr>
                    </thead>

                    <tbody>
                        ${rows.map((team, index) => `
                            <tr class="
                                ${team.id === career.teamId
                        ? "league-player-team"
                        : ""}
                                ${index < 4
                        ? "league-qualified"
                        : ""}
                            ">
                                <td>${index + 1}</td>
                                <td>${team.name}</td>

<td>${team.wins + team.losses}</td>

<td>${team.wins}</td>

<td>${team.losses}</td>

<td>
    ${(team.wins + team.losses > 0
                        ? team.wins / (team.wins + team.losses)
                        : 0
                    ).toFixed(3).replace(/^0/, "")}
</td>
                                <td>${team.pointsFor}</td>
                                <td>${team.pointsAgainst}</td>
                                <td>
                                    ${team.pointsFor -
                    team.pointsAgainst}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>

                <small>
                    PF: Points For · PA: Points Against
                </small>

            </section>

            ${playoffs ? `
                <section class="career-card league-card">

                    <h3>CHAMPIONSHIP PLAYOFFS</h3>

                    <h4>SEMIFINALS</h4>

                    <div class="league-bracket">
                        ${playoffs.semifinals.map(
                        bracketGame
                    ).join("")}
                    </div>

                    <h4>CHAMPIONSHIP</h4>

                    ${playoffs.championship
                    ? bracketGame(
                        playoffs.championship
                    )
                    : playoffs.finalists.length === 2
                        ? bracketGame({
                            a: playoffs.finalists[0],
                            b: playoffs.finalists[1]
                        })
                        : "<p>Awaiting semifinal results</p>"}

                    ${league.champion ? `
                        <div class="league-champion">
                            <h2>🏆 LEAGUE CHAMPION</h2>
                            <h3>
                                ${teamName(
                            career,
                            league.champion
                        )}
                            </h3>
                        </div>
                    ` : ""}

                </section>
            ` : ""}

            ${league.finished ? `
                <section class="career-card league-card">

                    <h3>SEASON COMPLETE</h3>

                    <p>
                        ${Career.yearName(career)}
                        · ${Career.stageName(career.stage)}
                    </p>

                    <h2>
                        ${career.season.wins}–
                        ${career.season.losses}
                    </h2>

                    <p>
                        ${career.season.championship
                    ? "🏆 CHAMPIONSHIP WINNER"
                    : playoffs.seeds.includes(
                        career.teamId
                    )
                        ? "PLAYOFF SEASON COMPLETE"
                        : "REGULAR SEASON COMPLETE"}
                    </p>

                    ${career.season.championship ? `
                        <p class="career-gold">
                            +500 CHAMPIONSHIP XP
                        </p>
                    ` : ""}

                    <button
                        class="action"
                        id="league-next-season"
                        ${career.stage !== "professional" &&
                    career.season.year >= 4
                    ? "disabled"
                    : ""}>
                        ${career.stage !== "professional" &&
                    career.season.year >= 4
                    ? "CAREER ADVANCEMENT — COMING SOON"
                    : "START NEXT SEASON"}
                    </button>

                </section>
            ` : ""}
        `;
    }

    function mount(container) {

        const career = Career.getCurrent();

        if (!career) return;

        sync(career);
        Career.save();

        const section =
            document.createElement("div");

        section.className = "league-section";
        section.innerHTML = render(career);

        container.appendChild(section);

        const nextSeason = section.querySelector(
            "#league-next-season"
        );

        if (nextSeason) {

            nextSeason.onclick = () => {

                if (!confirm(
                    "Advance to the next season? Your completed season will be archived."
                )) return;

                if (advanceSeason(career)) {
                    Career.renderDashboard(container);
                }
            };
        }
    }

    return {
        ensure,
        standings,
        afterGame,
        sync,
        advanceSeason,
        mount
    };

})();
