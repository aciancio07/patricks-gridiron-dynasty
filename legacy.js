
"use strict";

/* ==========================================
   MILESTONE 5.6
   CAREER RECORDS, AWARDS & LEGACY
   ========================================== */

const Legacy = (() => {

    const recordNames = {
        receptions: "Receptions",
        receivingYards: "Receiving Yards",
        receivingTouchdowns: "Receiving TDs",
        tackles: "Tackles",
        sacks: "Sacks",
        tacklesForLoss: "Tackles for Loss",
        forcedFumbles: "Forced Fumbles",
        recoveries: "Fumble Recoveries",
        interceptions: "Interceptions",
        defensiveTouchdowns: "Defensive TDs"
    };

    const awardNames = {
        offense: "Offensive Player of the Year",
        defense: "Defensive Player of the Year",
        mvp: "Most Valuable Player"
    };

    const requirements = {
        seasons: 5,
        championships: 2,
        mvp: 2,
        overall: 90
    };


    /* ======================================
       SEASON HISTORY
       ====================================== */

    function allSeasons(career) {

        return [
            ...career.seasonHistory,
            {
                ...career.season,
                stage: career.stage,
                teamId: career.teamId
            }
        ];
    }

    function seasonLabel(season) {

        const team = Teams.getTeam(
            season.stage,
            season.teamId
        );

        const year = season.stage === "professional"
            ? "Season " + season.year
            : [
                "Freshman",
                "Sophomore",
                "Junior",
                "Senior"
            ][season.year - 1] ||
            "Season " + season.year;

        return (
            Career.stageName(season.stage) +
            " · " + year +
            " · " + (team?.name || season.teamId)
        );
    }


    /* ======================================
       ANNUAL AWARDS
       ====================================== */

    function evaluateAwards(season) {

        if (!season.completed) return [];

        const stats = season.stats || {};
        const awards = [];

        const offense =
            (stats.receptions || 0) >= 20 &&
            (stats.receivingTouchdowns || 0) >= 8;

        const defense =
            (stats.tackles || 0) >= 25 &&
            (stats.sacks || 0) >= 8;

        const games =
            (season.wins || 0) +
            (season.losses || 0);

        const winRate = games > 0
            ? season.wins / games
            : 0;

        if (offense) awards.push("offense");
        if (defense) awards.push("defense");

        if (
            winRate >= 0.75 &&
            (offense || defense)
        ) {
            awards.push("mvp");
        }

        return awards;
    }

    function sync(career) {

        if (!career) return [];

        const awards = [];

        allSeasons(career).forEach(season => {

            evaluateAwards(season).forEach(type => {

                awards.push({
                    id:
                        season.stage + "-" +
                        season.year + "-" +
                        type,

                    type,
                    name: awardNames[type],
                    stage: season.stage,
                    year: season.year,
                    teamId: season.teamId
                });

            });

        });

        career.awards = awards;

        career.stats.mvpAwards =
            awards.filter(
                award => award.type === "mvp"
            ).length;

        return awards;
    }


    /* ======================================
       CAREER RECORDS
       ====================================== */

    function records(career) {

        const output = {};

        Object.keys(recordNames).forEach(key => {

            output[key] = {
                name: recordNames[key],
                game: 0,
                gameDetails: null,
                season: 0,
                seasonDetails: null,
                lifetime: Math.round(
                    career.stats[key] || 0
                )
            };

        });

        allSeasons(career).forEach(season => {

            Object.keys(output).forEach(key => {

                const value = Math.round(
                    season.stats?.[key] || 0
                );

                if (value > output[key].season) {

                    output[key].season = value;

                    output[key].seasonDetails =
                        seasonLabel(season);
                }

            });

            (season.schedule || [])
                .filter(game => game.played)
                .forEach(game => {

                    Object.keys(output).forEach(key => {

                        const value = Math.round(
                            game.stats?.[key] || 0
                        );

                        if (value > output[key].game) {

                            output[key].game = value;

                            output[key].gameDetails =
                                seasonLabel(season) +
                                " vs. " +
                                game.opponent;
                        }

                    });

                });

        });

        return output;
    }


    /* ======================================
       HALL OF FAME
       ====================================== */

    function hallOfFame(career) {

        const seasons = allSeasons(career).filter(
            season =>
                season.stage === "professional" &&
                season.completed
        );

        const professionalMVPs = seasons.filter(
            season =>
                evaluateAwards(season).includes("mvp")
        ).length;

        const championships = seasons.filter(
            season => season.championship
        ).length;

        const criteria = [
            {
                name: "Professional Seasons",
                value: seasons.length,
                target: requirements.seasons
            },
            {
                name: "Professional Championships",
                value: championships,
                target: requirements.championships
            },
            {
                name: "Professional MVP Awards",
                value: professionalMVPs,
                target: requirements.mvp
            },
            {
                name: "Overall Rating",
                value: Progression.overall(
                    career.progression
                ),
                target: requirements.overall
            }
        ];

        return {
            criteria,
            eligible: criteria.every(
                item => item.value >= item.target
            ),
            completed: criteria.filter(
                item => item.value >= item.target
            ).length
        };
    }

    function canRetire(career) {

        return career.stage === "professional" &&
            career.season.completed &&
            !career.activeGame &&
            !career.retired;
    }

    function retire(career) {

        if (!canRetire(career)) return false;

        sync(career);

        const hall = hallOfFame(career);

        career.retired = true;

        career.retirement = {
            retiredAt: new Date().toISOString(),
            hallOfFame: hall.eligible,
            finalLevel: career.progression.level,
            finalOverall: Progression.overall(
                career.progression
            ),
            seasons: allSeasons(career).filter(
                season => season.completed
            ).length,
            stats: JSON.parse(
                JSON.stringify(career.stats)
            ),
            awards: JSON.parse(
                JSON.stringify(career.awards)
            ),
            records: records(career)
        };

        return true;
    }


    /* ======================================
       INTERFACE HELPERS
       ====================================== */

    function backButton(container) {

        container.querySelector(
            "#legacy-back"
        ).onclick = () =>
                Career.renderDashboard(container);
    }

    function renderRecords(container, career) {

        const data = records(career);

        container.innerHTML = `
            <div class="career-heading">
                <h2>CAREER RECORDS</h2>
                <p>Patrick #20 — Personal Bests</p>
            </div>

            <section class="career-card">

                <table class="legacy-table">

                    <thead>
                        <tr>
                            <th>STATISTIC</th>
                            <th>GAME</th>
                            <th>SEASON</th>
                            <th>LIFETIME</th>
                        </tr>
                    </thead>

                    <tbody>

                        ${Object.values(data).map(
            item => `
                                <tr>
                                    <td>${item.name}</td>
                                    <td>${item.game}</td>
                                    <td>${item.season}</td>
                                    <td>${item.lifetime}</td>
                                </tr>
                            `
        ).join("")}

                    </tbody>

                </table>

                <p class="legacy-note">
                    Records are calculated from
                    available saved game statistics.
                </p>

            </section>

            <button class="secondary"
                id="legacy-back">
                BACK TO HEADQUARTERS
            </button>
        `;

        backButton(container);
    }

    function renderHistory(container, career) {

        const seasons =
            allSeasons(career).slice().reverse();

        container.innerHTML = `
            <div class="career-heading">
                <h2>SEASON HISTORY</h2>
                <p>Every chapter of your career</p>
            </div>

            <div class="legacy-history">

                ${seasons.map(season => {

            const awards =
                evaluateAwards(season);

            return `
                        <section class="career-card">

                            <h3>
                                ${seasonLabel(season)}
                            </h3>

                            <h2>
                                ${season.wins}–${season.losses}
                            </h2>

                            <p>
                                ${season.completed
                    ? "SEASON COMPLETE"
                    : "IN PROGRESS"}
                            </p>

                            ${season.championship
                    ? `<p class="career-gold">
                                    🏆 CHAMPIONSHIP WINNER
                                   </p>`
                    : ""}

                            <div class="legacy-stat-grid">

                                <div>
                                    <small>RECEPTIONS</small>
                                    <strong>
                                        ${season.stats.receptions || 0}
                                    </strong>
                                </div>

                                <div>
                                    <small>RECEIVING TDs</small>
                                    <strong>
                                        ${season.stats.receivingTouchdowns || 0}
                                    </strong>
                                </div>

                                <div>
                                    <small>TACKLES</small>
                                    <strong>
                                        ${season.stats.tackles || 0}
                                    </strong>
                                </div>

                                <div>
                                    <small>SACKS</small>
                                    <strong>
                                        ${season.stats.sacks || 0}
                                    </strong>
                                </div>

                            </div>

                            ${awards.map(type => `
                                <p class="career-gold">
                                    🏅 ${awardNames[type]}
                                </p>
                            `).join("")}

                        </section>
                    `;

        }).join("")}

            </div>

            <button class="secondary"
                id="legacy-back">
                BACK TO HEADQUARTERS
            </button>
        `;

        backButton(container);
    }

    function renderAwards(container, career) {

        const awards = sync(career);

        const trophies = career.trophies || [];

        container.innerHTML = `
            <div class="career-heading">
                <h2>DYNASTY TROPHY ROOM</h2>
                <p>Earned through greatness</p>
            </div>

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
                : "<p>No championships earned yet.</p>"
            }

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
                        ? "🏆"
                        : "🏅"}
                                </div>

                                <h3>${award.name}</h3>

                                <p>
                                    ${Career.stageName(
                            award.stage
                        )}
                                </p>

                                <small>
                                    Season ${award.year}
                                </small>

                            </div>
                        `).join("")
                : "<p>No individual awards earned yet.</p>"
            }

                </div>

            </section>

            <button class="secondary"
                id="legacy-back">
                BACK TO HEADQUARTERS
            </button>
        `;

        backButton(container);
    }

    function renderHallOfFame(container, career) {

        const hall = hallOfFame(career);

        container.innerHTML = `
            <div class="career-heading">
                <h2>ROAD TO THE HALL OF FAME</h2>
                <p>Build your legacy</p>
            </div>

            <section class="career-card">

                <h2 class="career-gold">
                    ${career.retirement?.hallOfFame
                ? "🏆 HALL OF FAME INDUCTEE"
                : hall.eligible
                    ? "🏆 HALL OF FAME ELIGIBLE"
                    : "BUILDING A LEGACY"}
                </h2>

                ${hall.criteria.map(item => `

                    <div class="legacy-requirement">

                        <div class="legacy-requirement-label">

                            <span>${item.name}</span>

                            <strong>
                                ${item.value} / ${item.target}
                            </strong>

                        </div>

                        <div class="legacy-progress">

                            <div style="
                                width: ${Math.min(
                        100,
                        item.value /
                        item.target * 100
                    )}%;
                                background: ${item.value >= item.target
                            ? "#269b60"
                            : "#d4a843"
                        };
                            "></div>

                        </div>

                    </div>

                `).join("")}

                <h3>
                    ${hall.completed}/4
                    REQUIREMENTS COMPLETE
                </h3>

                <p>
                    Hall of Fame induction occurs
                    upon retirement if all requirements
                    have been met.
                </p>

            </section>

            <button class="secondary"
                id="legacy-back">
                BACK TO HEADQUARTERS
            </button>
        `;

        backButton(container);
    }


    /* ======================================
       RETIREMENT & LEGACY SUMMARY
       ====================================== */

    function renderRetirement(container, career) {

        const hall = hallOfFame(career);

        container.innerHTML = `
            <section class="career-card
                recruitment-celebration">

                <h2>RETIREMENT DECISION</h2>

                <img src="assets/sprites/idle.png"
                    alt="Patrick">

                <h1>PATRICK #20</h1>

                <h3>
                    ${hall.eligible
                ? "HALL OF FAME ELIGIBLE"
                : "CAREER RETIREMENT"}
                </h3>

                <p>
                    Retirement is permanent.
                    Your records, awards and statistics
                    will remain available.
                </p>

                ${!hall.eligible
                ? `<p>
                        You have not yet met all
                        Hall of Fame requirements.
                       </p>`
                : ""}

                <button class="action"
                    id="legacy-confirm-retire">
                    RETIRE FROM FOOTBALL
                </button>

                <button class="secondary"
                    id="legacy-back">
                    CONTINUE MY CAREER
                </button>

            </section>
        `;

        container.querySelector(
            "#legacy-confirm-retire"
        ).onclick = () => {

            if (!confirm(
                "Permanently retire Patrick? " +
                "This career will become read-only."
            )) return;

            if (retire(career)) {

                if (Career.save()) {

                    Celebrations.retirement(
                        career,
                        () => Career.renderDashboard(container)
                    );
                }
            }
        };

        backButton(container);
    }

    function renderSummary(container, career) {

        const retirement = career.retirement;

        container.innerHTML = `
            <section class="career-card
                recruitment-celebration">

                <h2>
                    ${retirement.hallOfFame
                ? "🏆 HALL OF FAME"
                : "CAREER LEGACY"}
                </h2>

                <img src="assets/sprites/idle.png"
                    alt="Patrick">

                <h1>PATRICK #20</h1>

                <h3>
                    ${retirement.hallOfFame
                ? "GRIDIRON LEGEND"
                : "RETIRED ATHLETE"}
                </h3>

                <div class="legacy-stat-grid">

                    ${[
                ["SEASONS", retirement.seasons],
                ["VICTORIES", retirement.stats.wins],
                ["TITLES", retirement.stats.championships],
                ["MVP AWARDS", retirement.stats.mvpAwards],
                ["FINAL OVR", retirement.finalOverall],
                ["FINAL LEVEL", retirement.finalLevel]
            ].map(([name, value]) => `
                        <div>
                            <small>${name}</small>
                            <strong>${value || 0}</strong>
                        </div>
                    `).join("")}

                </div>

                <h2>THE LEGACY LIVES ON</h2>

                <p>
                    From Friday night lights to
                    professional football's greatest stage.
                </p>

                <button class="secondary"
                    id="legacy-back">
                    BACK TO CAREER
                </button>

            </section>
        `;

        backButton(container);
    }


    /* ======================================
       HEADQUARTERS INTEGRATION
       ====================================== */

    function mount(container) {

        const career = Career.getCurrent();

        if (!career) return;

        sync(career);
        Career.save();

        const section =
            document.createElement("section");

        section.className =
            "career-card legacy-headquarters";

        const hall = hallOfFame(career);

        section.innerHTML = `
            <h3>
                ${career.retired
                ? "PATRICK'S LEGACY"
                : "CAREER LEGACY"}
            </h3>

            <div class="legacy-stat-grid">

                <div>
                    <small>CHAMPIONSHIPS</small>
                    <strong>
                        ${career.stats.championships || 0}
                    </strong>
                </div>

                <div>
                    <small>INDIVIDUAL AWARDS</small>
                    <strong>
                        ${career.awards.length}
                    </strong>
                </div>

                <div>
                    <small>MVP AWARDS</small>
                    <strong>
                        ${career.stats.mvpAwards}
                    </strong>
                </div>

            </div>

            <div class="legacy-navigation">

                <button class="secondary"
                    id="legacy-records">
                    CAREER RECORDS
                </button>

                <button class="secondary"
                    id="legacy-history">
                    SEASON HISTORY
                </button>

                <button class="secondary"
                    id="legacy-awards">
                    TROPHY ROOM
                </button>

                <button class="secondary"
                    id="legacy-hall">
                    HALL OF FAME
                    (${hall.completed}/4)
                </button>

            </div>

            ${canRetire(career)
                ? `<button class="secondary"
                    id="legacy-retire">
                    CONSIDER RETIREMENT
                   </button>`
                : ""}

            ${career.retired
                ? `<button class="action"
                    id="legacy-summary">
                    VIEW CAREER LEGACY
                   </button>`
                : ""}
        `;

        container.appendChild(section);

        const handlers = {
            "#legacy-records": renderRecords,
            "#legacy-history": renderHistory,
            "#legacy-awards": renderAwards,
            "#legacy-hall": renderHallOfFame,
            "#legacy-retire": renderRetirement,
            "#legacy-summary": renderSummary
        };

        Object.entries(handlers).forEach(
            ([selector, handler]) => {

                const button =
                    section.querySelector(selector);

                if (button) {

                    button.onclick = () =>
                        handler(container, career);
                }
            }
        );

        if (career.retired) {

            [
                "#career-next-game",
                "#league-next-season",
                "#career-difficulty",
                "[data-career-upgrade]"
            ].forEach(selector => {

                container.querySelectorAll(
                    selector
                ).forEach(element => {

                    element.disabled = true;
                    element.onclick = null;
                    element.onchange = null;

                });

            });

            const nextGame = container.querySelector(
                "#career-next-game"
            );

            if (nextGame) {

                nextGame.textContent =
                    "CAREER RETIRED";
            }

            const nextSeason = container.querySelector(
                "#league-next-season"
            );

            if (nextSeason) {

                nextSeason.textContent =
                    "CAREER COMPLETE";
            }
        }
    }

    return {
        allSeasons,
        evaluateAwards,
        sync,
        records,
        hallOfFame,
        canRetire,
        retire,
        mount
    };

})();
