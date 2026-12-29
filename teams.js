
"use strict";

const Teams = (() => {

    const leagues = {
        highschool: [
            { id: "redhawks", name: "Red Hawks", color: "#a62334", rating: 70 },
            { id: "icewolves", name: "Ice Wolves", color: "#315c92", rating: 68 },
            { id: "thunder", name: "Thunder", color: "#6944a5", rating: 72 },
            { id: "blackbears", name: "Black Bears", color: "#343434", rating: 74 },
            { id: "frostgiants", name: "Frost Giants", color: "#438caa", rating: 69 },
            { id: "stormriders", name: "Storm Riders", color: "#28785a", rating: 73 },
            { id: "irontitans", name: "Iron Titans", color: "#697580", rating: 76 },
            { id: "blizzard", name: "Blizzard", color: "#a3b7c9", rating: 71 },
            { id: "nighthawks", name: "Night Hawks", color: "#514775", rating: 75 }
        ],

        college: [
            { id: "firebirds", name: "Firebirds", color: "#ba382c", rating: 80 },
            { id: "mountainlions", name: "Mountain Lions", color: "#b18a42", rating: 82 },
            { id: "spartans", name: "Spartans", color: "#27664d", rating: 84 },
            { id: "royals", name: "Royals", color: "#6944a5", rating: 85 },
            { id: "sentinels", name: "Sentinels", color: "#596b80", rating: 83 },
            { id: "wildcats", name: "Wildcats", color: "#d17a32", rating: 81 },
            { id: "avalanches", name: "Avalanches", color: "#438caa", rating: 86 },
            { id: "outlaws", name: "Outlaws", color: "#353535", rating: 87 },
            { id: "crusaders", name: "Crusaders", color: "#8b2939", rating: 88 }
        ],

        professional: [
            { id: "empire", name: "Empire", color: "#a62334", rating: 90 },
            { id: "legends", name: "Legends", color: "#c5a04c", rating: 92 },
            { id: "venom", name: "Venom", color: "#28785a", rating: 89 },
            { id: "phantoms", name: "Phantoms", color: "#353535", rating: 91 },
            { id: "monarchs", name: "Monarchs", color: "#6944a5", rating: 94 },
            { id: "renegades", name: "Renegades", color: "#b45b32", rating: 90 },
            { id: "warhawks", name: "War Hawks", color: "#315c92", rating: 93 },
            { id: "gladiators", name: "Gladiators", color: "#697580", rating: 95 },
            { id: "dynasty", name: "Dynasty", color: "#982e43", rating: 96 }
        ]
    };

    function getLeague(stage) {
        return leagues[stage] || leagues.highschool;
    }

    function getTeam(stage, id) {
        return getLeague(stage).find(team => team.id === id);
    }

    function createSchedule(stage, teamId) {

        const opponents = getLeague(stage)
            .filter(team => team.id !== teamId);

        const shuffled = [...opponents];

        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] =
                [shuffled[j], shuffled[i]];
        }

        return shuffled.slice(0, 8).map((team, index) => ({
            week: index + 1,
            opponentId: team.id,
            opponent: team.name,
            rating: team.rating,
            home: index % 2 === 0,
            played: false,
            result: null,
            playerScore: null,
            opponentScore: null
        }));
    }

    return {
        getLeague,
        getTeam,
        createSchedule
    };

})();
