
"use strict";

const Progression = (() => {

    const attributeNames = {
        speed: "Speed",
        acceleration: "Acceleration",
        stamina: "Stamina",
        catching: "Catching",
        agility: "Agility",
        tackling: "Tackling",
        strength: "Strength",
        shedding: "Block Shedding"
    };

    const rewards = {
        reception: 10,
        receivingTouchdown: 50,
        tackle: 15,
        tackleForLoss: 25,
        sack: 40,
        forcedFumble: 35,
        recovery: 40,
        interception: 50,
        defensiveTouchdown: 75,
        victory: 100,
        championship: 500
    };

    function create() {
        return {
            level: 1,
            xp: 0,
            lifetimeXP: 0,
            skillPoints: 0,

            attributes: {
                speed: 75,
                acceleration: 72,
                stamina: 70,
                catching: 73,
                agility: 74,
                tackling: 78,
                strength: 76,
                shedding: 77
            }
        };
    }

    function xpRequired(level) {
        return 500 + (level - 1) * 150;
    }

    function overall(progression) {

        const values = Object.values(
            progression.attributes
        );

        return Math.round(
            values.reduce((sum, value) => sum + value, 0)
            / values.length
        );
    }

    function rank(level) {

        if (level >= 50) return "Gridiron Legend";
        if (level >= 35) return "Superstar";
        if (level >= 25) return "Elite Athlete";
        if (level >= 15) return "Playmaker";
        if (level >= 10) return "Rising Star";
        if (level >= 5) return "Starter";

        return "Rookie";
    }

    function addXP(progression, amount) {

        amount = Math.max(0, Math.round(amount));

        progression.xp += amount;
        progression.lifetimeXP += amount;

        let levelsGained = 0;

        while (
            progression.xp >=
            xpRequired(progression.level)
        ) {

            progression.xp -=
                xpRequired(progression.level);

            progression.level++;
            progression.skillPoints += 3;
            levelsGained++;

            const available = Object.keys(
                progression.attributes
            ).filter(
                key => progression.attributes[key] < 99
            );

            if (available.length) {

                const attribute = available[
                    Math.floor(
                        Math.random() * available.length
                    )
                ];

                progression.attributes[attribute]++;
            }
        }

        return levelsGained;
    }

    function upgrade(progression, attribute) {

        if (
            !Object.prototype.hasOwnProperty.call(
                progression.attributes,
                attribute
            )
        ) return false;

        if (progression.skillPoints < 1) return false;

        if (progression.attributes[attribute] >= 99) {
            return false;
        }

        progression.attributes[attribute]++;
        progression.skillPoints--;

        return true;
    }

    return {
        create,
        xpRequired,
        overall,
        rank,
        addXP,
        upgrade,
        rewards,
        attributeNames
    };

})();


/* ==========================================
   MILESTONE 5.3 — GAMEPLAY DEVELOPMENT
   ========================================== */

const PlayerDevelopment = (() => {

    const baseline = Progression.create().attributes;

    const rewardMap = {
        receptions: "reception",
        receivingTouchdowns: "receivingTouchdown",
        tackles: "tackle",
        tacklesForLoss: "tackleForLoss",
        sacks: "sack",
        forcedFumbles: "forcedFumble",
        recoveries: "recovery",
        interceptions: "interception",
        defensiveTouchdowns: "defensiveTouchdown"
    };

    function calculateXP(stats, won) {

        const breakdown = [];

        Object.entries(rewardMap).forEach(
            ([stat, reward]) => {

                const count = stats[stat] || 0;
                const xp =
                    count * Progression.rewards[reward];

                if (xp > 0) {
                    breakdown.push({
                        label: Progression.attributeNames[stat] ||
                            stat.replace(
                                /([A-Z])/g, " $1"
                            ),
                        count,
                        xp
                    });
                }
            }
        );

        if (won) {
            breakdown.push({
                label: "Game victory",
                count: 1,
                xp: Progression.rewards.victory
            });
        }

        return {
            breakdown,
            total: breakdown.reduce(
                (sum, item) => sum + item.xp,
                0
            )
        };
    }

    function awardGame(career, stats, won) {

        const progression = career.progression;
        const previousLevel = progression.level;
        const previousOverall =
            Progression.overall(progression);

        const previousAttributes = {
            ...progression.attributes
        };

        const reward = calculateXP(stats, won);

        const levelsGained = Progression.addXP(
            progression,
            reward.total
        );

        const improvements = Object.keys(
            progression.attributes
        ).filter(key =>
            progression.attributes[key] >
            previousAttributes[key]
        ).map(key => ({
            name: Progression.attributeNames[key],
            before: previousAttributes[key],
            after: progression.attributes[key]
        }));

        return {
            ...reward,
            previousLevel,
            level: progression.level,
            levelsGained,
            skillPointsEarned: levelsGained * 3,
            previousOverall,
            overall: Progression.overall(progression),
            improvements
        };
    }

    function factor(player, attribute, strength = 1) {

        if (!player.careerAttributes) return 1;

        const value =
            player.careerAttributes[attribute] ??
            baseline[attribute];

        return Math.max(
            0.7,
            1 + (
                (value - baseline[attribute]) /
                100
            ) * strength
        );
    }

    function renderReward(reward) {

        if (!reward) return "";

        return `
            <section class="career-card development-reward">

                <h3>PLAYER DEVELOPMENT</h3>

                <div class="development-xp">
                    +${reward.total} XP
                </div>

                ${reward.breakdown.map(item => `
                    <div class="career-stat-row">
                        <span>
                            ${item.label}
                            × ${item.count}
                        </span>
                        <strong>+${item.xp} XP</strong>
                    </div>
                `).join("")}

                ${reward.levelsGained > 0 ? `
                    <div class="development-level-up">

                        <h2>LEVEL UP!</h2>

                        <p>
                            Level ${reward.previousLevel}
                            → ${reward.level}
                        </p>

                        <p>
                            +${reward.skillPointsEarned}
                            Skill Points
                        </p>

                        ${reward.improvements.map(item => `
                            <p>
                                ${item.name}:
                                ${item.before} → ${item.after}
                            </p>
                        `).join("")}

                    </div>
                ` : ""}

                <p>
                    OVERALL:
                    ${reward.previousOverall}
                    → ${reward.overall}
                </p>

            </section>
        `;
    }

    return {
        calculateXP,
        awardGame,
        factor,
        renderReward
    };

})();
