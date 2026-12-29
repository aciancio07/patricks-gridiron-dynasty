
"use strict";

/* ==========================================
   MILESTONE 5.5
   RECRUITMENT & PROFESSIONAL DRAFT
   ========================================== */

const Recruitment = (() => {

    function stageStats(career) {

        const totals = {};

        const seasons = [
            ...career.seasonHistory.filter(
                season => season.stage === career.stage
            ),
            career.season
        ];

        seasons.forEach(season => {

            Object.entries(season.stats).forEach(
                ([key, value]) => {
                    totals[key] =
                        (totals[key] || 0) + value;
                }
            );

        });

        return totals;
    }

    function prospectScore(career) {

        const stats = stageStats(career);

        const games = Math.max(
            1, stats.games || 0
        );

        const winRate =
            (stats.wins || 0) / games;

        const production = (
            (stats.receptions || 0) +
            (stats.receivingTouchdowns || 0) * 3 +
            (stats.tackles || 0) +
            (stats.sacks || 0) * 2 +
            (stats.interceptions || 0) * 3 +
            (stats.forcedFumbles || 0) * 2 +
            (stats.defensiveTouchdowns || 0) * 4
        ) / games;

        return Math.min(
            100,
            Math.round(
                Progression.overall(
                    career.progression
                ) * 0.75 +
                winRate * 15 +
                Math.min(15, production * 1.5) +
                Math.min(
                    5,
                    (stats.championships || 0) * 2
                )
            )
        );
    }

    function starRating(score) {

        if (score >= 90) return 5;
        if (score >= 82) return 4;
        if (score >= 74) return 3;
        if (score >= 65) return 2;

        return 1;
    }

    function eligibleForCollege(career) {

        return career.stage === "highschool" &&
            career.season.year >= 4 &&
            career.season.completed &&
            !career.activeGame;
    }

    function eligibleForDraft(career) {

        return career.stage === "college" &&
            career.season.year >= 3 &&
            career.season.completed &&
            !career.activeGame;
    }

    function getOffers(career) {

        if (!eligibleForCollege(career)) return [];

        if (career.recruitment?.offers) {
            return career.recruitment.offers;
        }

        const score = prospectScore(career);
        const stars = starRating(score);

        const colleges = [
            ...Teams.getLeague("college")
        ].sort((a, b) => a.rating - b.rating);

        const offerCount =
            stars === 5 ? 9 :
                stars === 4 ? 7 :
                    stars === 3 ? 5 :
                        stars === 2 ? 3 : 2;

        const offers = colleges
            .slice(0, offerCount)
            .reverse()
            .map(team => ({
                teamId: team.id,
                name: team.name,
                rating: team.rating,
                color: team.color,
                scholarship: "Full Scholarship"
            }));

        career.recruitment = {
            score,
            stars,
            offers,
            accepted: null
        };

        return offers;
    }

    function transition(career, stage, teamId) {

        const team = Teams.getTeam(stage, teamId);

        if (!team) return false;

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

        career.stage = stage;
        career.teamId = teamId;
        career.careerYear++;
        career.activeGame = null;

        career.season = {
            year: 1,
            week: 1,
            wins: 0,
            losses: 0,
            completed: false,
            playoffRound: null,
            championship: false,
            schedule: Teams.createSchedule(
                stage,
                teamId
            ),
            stats
        };

        League.ensure(career);

        return true;
    }

    function commitCollege(career, teamId) {

        if (!eligibleForCollege(career)) {
            return false;
        }

        const offer = getOffers(career).find(
            item => item.teamId === teamId
        );

        if (!offer) return false;

        if (!transition(
            career,
            "college",
            teamId
        )) return false;

        career.recruitment.accepted = teamId;

        return true;
    }

    function draftRound(score) {

        if (score >= 90) return 1;
        if (score >= 85) return 2;
        if (score >= 80) return 3;
        if (score >= 75) return 4;
        if (score >= 70) return 5;
        if (score >= 65) return 6;

        return 7;
    }

    function draftProjection(career) {

        const score = prospectScore(career);

        return {
            score,
            round: draftRound(score),
            overall: Progression.overall(
                career.progression
            )
        };
    }

    function enterDraft(career) {

        if (!eligibleForDraft(career)) {
            return false;
        }

        const projection =
            draftProjection(career);

        const teams = [
            ...Teams.getLeague("professional")
        ];

        if (!teams.length) return false;

        const pick =
            1 + Math.floor(Math.random() * teams.length);

        const team = teams[pick - 1];

        const overallPick =
            (projection.round - 1) *
            teams.length + pick;

        if (!transition(
            career,
            "professional",
            team.id
        )) return false;

        career.draft = {
            score: projection.score,
            round: projection.round,
            pick,
            overallPick,
            teamId: team.id,
            teamName: team.name,
            draftedAt: new Date().toISOString()
        };

        return career.draft;
    }

    function renderOffers(container, career) {

        const offers = getOffers(career);

        Career.save();

        container.innerHTML = `
            <div class="career-heading">
                <h2>COLLEGE RECRUITMENT</h2>
                <p>Choose your next chapter</p>
            </div>

            <section class="career-card recruitment-profile">

                <img src="assets/sprites/idle.png"
                     alt="Patrick">

                <div>
                    <h2>PATRICK #20</h2>

                    <div class="recruitment-stars">
                        ${"★".repeat(
            career.recruitment.stars
        )}
                        ${"☆".repeat(
            5 - career.recruitment.stars
        )}
                    </div>

                    <p>
                        ${career.recruitment.stars}-STAR
                        RECRUIT
                    </p>

                    <p>
                        PROSPECT SCORE:
                        ${career.recruitment.score}/100
                    </p>

                    <p>
                        ${offers.length}
                        SCHOLARSHIP OFFERS
                    </p>
                </div>

            </section>

            <div class="recruitment-offers">

                ${offers.map(offer => `
                    <section class="career-card recruitment-offer"
                        style="border-top: 4px solid ${offer.color}">

                        <small>OFFICIAL OFFER</small>

                        <h2>${offer.name}</h2>

                        <p>
                            TEAM RATING:
                            ${offer.rating}
                        </p>

                        <h3>
                            ${offer.scholarship}
                        </h3>

                        <button class="action"
                            data-college="${offer.teamId}">
                            COMMIT
                        </button>

                    </section>
                `).join("")}

            </div>

            <button class="secondary"
                id="recruitment-back">
                BACK TO HEADQUARTERS
            </button>
        `;

        container.querySelectorAll(
            "[data-college]"
        ).forEach(button => {

            button.onclick = () => {

                const teamId =
                    button.dataset.college;

                const offer = offers.find(
                    item => item.teamId === teamId
                );

                if (!confirm(
                    "Accept the scholarship from " +
                    offer.name +
                    "? Your commitment is permanent."
                )) return;

                if (commitCollege(career, teamId)) {

                    Career.save();

                    renderSigningDay(
                        container,
                        career,
                        offer
                    );
                }
            };

        });

        container.querySelector(
            "#recruitment-back"
        ).onclick = () =>
                Career.renderDashboard(container);
    }

    function renderSigningDay(
        container,
        career,
        offer
    ) {

        container.innerHTML = `
            <section class="career-card recruitment-celebration">

                <h2>🏈 NATIONAL SIGNING DAY</h2>

                <img src="assets/sprites/idle.png"
                     alt="Patrick">

                <h1>PATRICK #20</h1>

                <h3>OFFICIALLY COMMITTED</h3>

                <h1 style="color:${offer.color}">
                    ${offer.name.toUpperCase()}
                </h1>

                <p>FULL SCHOLARSHIP ACCEPTED</p>

                <p>
                    Welcome to college football!
                </p>

                <button class="action"
                    id="start-college">
                    BEGIN COLLEGE CAREER
                </button>

            </section>
        `;

        container.querySelector(
    "#start-college"
).onclick = () =>
    Career.renderDashboard(container);

Celebrations.signing(offer);
    }

    function renderDraft(container, career) {

        const projection =
            draftProjection(career);

        container.innerHTML = `
            <div class="career-heading">
                <h2>PROFESSIONAL DRAFT</h2>
                <p>Your future awaits</p>
            </div>

            <section class="career-card recruitment-celebration">

                <img src="assets/sprites/idle.png"
                     alt="Patrick">

                <h2>PATRICK #20</h2>

                <p>WIDE RECEIVER / DEFENSIVE END</p>

                <div class="draft-projection">
                    <small>PROJECTED DRAFT ROUND</small>
                    <h1>ROUND ${projection.round}</h1>
                </div>

                <p>
                    OVERALL RATING:
                    ${projection.overall}
                </p>

                <p>
                    DRAFT PROSPECT SCORE:
                    ${projection.score}/100
                </p>

                <button class="action"
                    id="declare-draft">
                    DECLARE FOR THE DRAFT
                </button>

                <p>
                    Declaring ends your college career.
                </p>

                <button class="secondary"
                    id="draft-back">
                    BACK TO HEADQUARTERS
                </button>

            </section>
        `;

        container.querySelector(
            "#declare-draft"
        ).onclick = () => {

            if (!confirm(
                "Declare for the professional draft? " +
                "You cannot return to college."
            )) return;

            const result = enterDraft(career);

            if (result) {

                Career.save();

                renderDraftResult(
                    container,
                    career
                );

            } else {

                alert(
                    "Draft unavailable. Check league data."
                );
            }
        };

        container.querySelector(
            "#draft-back"
        ).onclick = () =>
                Career.renderDashboard(container);
    }

    function renderDraftResult(container, career) {

        const draft = career.draft;

        container.innerHTML = `
            <section class="career-card recruitment-celebration">

                <h2>🏆 DRAFT DAY</h2>

                <img src="assets/sprites/idle.png"
                     alt="Patrick">

                <h1>PATRICK #20</h1>

                <h3>YOU HAVE BEEN DRAFTED!</h3>

                <div class="draft-projection">
                    <h1>ROUND ${draft.round}</h1>
                    <h2>PICK ${draft.pick}</h2>
                    <p>
                        OVERALL PICK
                        #${draft.overallPick}
                    </p>
                </div>

                <h1>
                    ${draft.teamName.toUpperCase()}
                </h1>

                <p>
                    Welcome to professional football!
                </p>

                <button class="action"
                    id="start-pro">
                    BEGIN PROFESSIONAL CAREER
                </button>

            </section>
        `;

        container.querySelector(
    "#start-pro"
).onclick = () =>
    Career.renderDashboard(container);

Celebrations.draft(career);
    }


    function renderCareerDecision(container, career) {

        const projection = draftProjection(career);

        container.innerHTML = `
        <div class="career-heading">
            <h2>CAREER DECISION</h2>
            <p>Choose your next chapter</p>
        </div>

        <section class="career-card recruitment-status">
            <h2 class="career-gold">
                YOU ARE DRAFT ELIGIBLE!
            </h2>

            <p>
                Patrick has completed his Junior year
                and is eligible for the professional draft.
            </p>
        </section>

        <div class="career-decision-grid">

            <section class="career-card decision-card decision-draft">

                <small>OPTION 1</small>

                <h2>ENTER THE DRAFT</h2>

                <div class="draft-projection">
                    <small>PROJECTED DRAFT ROUND</small>
                    <h1>ROUND ${projection.round}</h1>
                </div>

                <p>
                    Begin your professional football
                    career now.
                </p>

                <button class="action"
                    id="decision-draft">
                    VIEW DRAFT PROJECTION
                </button>

            </section>

            <section class="career-card decision-card">

                <small>OPTION 2</small>

                <h2>RETURN FOR SENIOR YEAR</h2>

                <p>
                    Play another college season,
                    develop your attributes, earn XP
                    and potentially improve your
                    draft position.
                </p>

                <button class="action"
                    id="decision-senior">
                    CONTINUE COLLEGE CAREER
                </button>

            </section>

        </div>

        <button class="secondary"
            id="decision-back">
            BACK TO HEADQUARTERS
        </button>
    `;

        container.querySelector(
            "#decision-draft"
        ).onclick = () =>
                renderDraft(container, career);

        container.querySelector(
            "#decision-senior"
        ).onclick = () => {

            if (!confirm(
                "Return for Senior year? " +
                "Your next draft opportunity will be " +
                "after completing the season."
            )) return;

            if (League.advanceSeason(career)) {
                Career.renderDashboard(container);
            }
        };

        container.querySelector(
            "#decision-back"
        ).onclick = () =>
                Career.renderDashboard(container);
    }


    function configureAdvancement(container, career) {

        if (
            !career.season.completed ||
            career.activeGame ||
            career.retired
        ) return;

        const buttons = [
            container.querySelector("#career-next-game"),
            container.querySelector("#league-next-season")
        ].filter(Boolean);

        let label = "START NEXT SEASON";

        let action = () => {

            if (!confirm(
                "Advance to the next season? " +
                "Your completed season will be archived."
            )) return;

            if (League.advanceSeason(career)) {
                Career.renderDashboard(container);
            }
        };

        if (eligibleForCollege(career)) {

            label = "VIEW SCHOLARSHIP OFFERS";

            action = () =>
                renderOffers(container, career);

        } else if (eligibleForDraft(career)) {

            if (career.season.year === 3) {

                label = "MAKE CAREER DECISION";

                action = () =>
                    renderCareerDecision(container, career);

            } else {

                label = "ENTER PROFESSIONAL DRAFT";

                action = () =>
                    renderDraft(container, career);
            }
        }

        buttons.forEach(button => {

            button.disabled = false;
            button.textContent = label;
            button.onclick = action;

        });
    }


    function mount(container) {

        const career = Career.getCurrent();

        if (!career) return;

        if (eligibleForCollege(career)) {

            getOffers(career);
            Career.save();
        }

        configureAdvancement(container, career);

        const section =
            document.createElement("section");

        section.className =
            "career-card recruitment-status";

        const score = prospectScore(career);

        if (career.stage === "highschool") {

            section.innerHTML = `
            <h3>COLLEGE RECRUITMENT</h3>

            <div class="recruitment-stars">
                ${"★".repeat(starRating(score))}
                ${"☆".repeat(5 - starRating(score))}
            </div>

            <p>
                ${starRating(score)}-STAR RECRUIT
            </p>

            <p>
                PROSPECT SCORE: ${score}/100
            </p>

            <small>
                Scholarship offers become available
                after Senior year.
            </small>
        `;

        } else if (career.stage === "college") {

            const projection =
                draftProjection(career);

            section.innerHTML = `
            <h3>PROFESSIONAL DRAFT STOCK</h3>

            <h2 class="career-gold">
                PROJECTED ROUND ${projection.round}
            </h2>

            <p>
                PROSPECT SCORE: ${score}/100
            </p>

            <small>
                ${eligibleForDraft(career)
                    ? "YOU ARE ELIGIBLE FOR THE DRAFT!"
                    : "Early draft eligibility begins after Junior year."
                }
            </small>
        `;

        } else if (
            career.stage === "professional" &&
            career.draft
        ) {

            section.innerHTML = `
            <h3>PROFESSIONAL CAREER</h3>

            <p>
                DRAFT ROUND ${career.draft.round}
                · PICK ${career.draft.pick}
            </p>

            <h2>
                ${career.draft.teamName}
            </h2>

            <small>
                OVERALL PICK
                #${career.draft.overallPick}
            </small>
        `;
        }

        if (section.innerHTML) {
            container.appendChild(section);
        }
    }

    return {
        stageStats,
        prospectScore,
        starRating,
        eligibleForCollege,
        eligibleForDraft,
        getOffers,
        commitCollege,
        draftRound,
        draftProjection,
        enterDraft,
        mount
    };

})();
