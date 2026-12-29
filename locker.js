
"use strict";

/* ==========================================
   MILESTONE 6.1
   LOCKER ROOM
   ========================================== */

const Locker = (() => {

    const STORAGE_KEY = "patrick-gridiron-locker-v1";

    const categories = {
        uniform: "Uniform",
        helmet: "Helmet",
        gloves: "Gloves",
        cleats: "Cleats"
    };

    const collections = [

        {
            id: "home",
            name: "Home Black",
            color: "#17191e",
            accent: "#b51f32",
            items: ["uniform"],
            requirement: "Starter equipment"
        },

        {
            id: "red",
            name: "Crimson Red",
            color: "#b51f32",
            accent: "#ffffff",
            items: Object.keys(categories),
            requirement: "Starter equipment"
        },

        {
            id: "white",
            name: "Classic White",
            color: "#eeeeee",
            accent: "#b51f32",
            items: Object.keys(categories),
            requirement: "Starter equipment"
        },

        {
            id: "black",
            name: "Classic Black",
            color: "#17191e",
            accent: "#777777",
            items: ["helmet", "gloves", "cleats"],
            requirement: "Starter equipment"
        },

        {
            id: "christmas",
            name: "Christmas Edition",
            color: "#a62334",
            accent: "#245c40",
            items: Object.keys(categories),
            level: 5,
            requirement: "Reach Level 5"
        },

        {
            id: "newyear",
            name: "New Year's Edition",
            color: "#22242b",
            accent: "#d4af37",
            items: Object.keys(categories),
            level: 10,
            requirement: "Reach Level 10"
        },

        {
            id: "ice",
            name: "Ice Edition",
            color: "#87ceeb",
            accent: "#e4edf5",
            items: Object.keys(categories),
            level: 15,
            requirement: "Reach Level 15"
        },

        {
            id: "midnight",
            name: "Midnight Edition",
            color: "#17191e",
            accent: "#505663",
            items: Object.keys(categories),
            level: 20,
            requirement: "Reach Level 20"
        },

        {
            id: "chrome",
            name: "Chrome Helmet",
            color: "#aeb8c4",
            accent: "#e8edf2",
            items: ["helmet"],
            level: 25,
            requirement: "Reach Level 25"
        },

        {
            id: "championship",
            name: "Gold Championship",
            color: "#17191e",
            accent: "#d4af37",
            items: ["uniform", "helmet"],
            achievement: "championship",
            requirement: "Win a championship"
        },

        {
            id: "gold",
            name: "Gold Accessories",
            color: "#d4af37",
            accent: "#f7df95",
            items: ["gloves", "cleats"],
            achievement: "mvp",
            requirement: "Earn an MVP award"
        }

    ];


    /* ======================================
       EQUIPMENT DATA
       ====================================== */

    function defaults() {

        return {
            uniform: "home",
            helmet: "red",
            gloves: "red",
            cleats: "white"
        };
    }

    function getItem(id) {

        return collections.find(
            item => item.id === id
        );
    }

    function unlocked(item, career = null) {

        if (!item) return false;

        if (item.level) {

            return Boolean(
                career &&
                career.progression.level >= item.level
            );
        }

        if (item.achievement === "championship") {

            return Boolean(
                career &&
                career.stats.championships >= 1
            );
        }

        if (item.achievement === "mvp") {

            return Boolean(
                career &&
                career.stats.mvpAwards >= 1
            );
        }

        return true;
    }

    function available(category, career = null) {

        return collections.filter(
            item =>
                item.items.includes(category) &&
                unlocked(item, career)
        );
    }

    function normalize(equipment, career = null) {

        const result = defaults();

        Object.keys(categories).forEach(category => {

            const item = getItem(
                equipment?.[category]
            );

            if (
                item &&
                item.items.includes(category) &&
                unlocked(item, career)
            ) {
                result[category] = item.id;
            }

        });

        return result;
    }


    /* ======================================
       QUICK PLAY STORAGE
       ====================================== */

    function readQuickPlay() {

        try {

            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY)
            );

            return normalize(saved);

        } catch (error) {

            return defaults();
        }
    }

    function saveQuickPlay(equipment) {

        try {

            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(normalize(equipment))
            );

            return true;

        } catch (error) {

            console.error(
                "Locker Room save failed:",
                error
            );

            return false;
        }
    }


    /* ======================================
       CAREER EQUIPMENT
       ====================================== */

    function getEquipment(career = null) {

        if (!career) return readQuickPlay();

        return normalize(
            career.equipment,
            career
        );
    }

    function equip(equipment, category, id, career = null) {

        if (career?.retired) return false;

        const item = getItem(id);

        if (
            !item ||
            !item.items.includes(category) ||
            !unlocked(item, career)
        ) return false;

        equipment[category] = id;

        return true;
    }

    function saveEquipment(equipment, career = null) {

        if (!career) {

            return saveQuickPlay(equipment);
        }

        if (career.retired) return false;

        if (Career.getCurrent() !== career) {

            console.error(
                "The selected career is not active."
            );

            return false;
        }

        const previous = career.equipment;

        career.equipment = normalize(
            equipment,
            career
        );

        if (!Career.save()) {

            career.equipment = previous;
            return false;
        }

        return true;
    }


    /* ======================================
       LOCKER ROOM PROFILE SELECTION
       ====================================== */

    function open(container, onBack) {

        const slots = Career.readSlots();

        container.innerHTML = `
            <div class="career-heading">
                <h2>LOCKER ROOM</h2>
                <p>Select your equipment profile</p>
            </div>

            <div class="locker-profile-grid">

                <section class="career-card locker-profile">

                    <h3>QUICK PLAY</h3>

                    <p>
                        Quick Play and Training Camp
                    </p>

                    <button class="action"
                        id="locker-quick">
                        OPEN LOCKER
                    </button>

                </section>

                ${slots.map((career, index) => `

                    <section class="career-card locker-profile">

                        <small>CAREER ${index + 1}</small>

                        ${career ? `

                            <h3>PATRICK #20</h3>

                            <p>
                                ${Career.stageName(career.stage)}
                                · ${Career.yearName(career)}
                            </p>

                            <p>
                                LEVEL ${career.progression.level}
                            </p>

                            <button class="action"
                                data-locker-slot="${index}">
                                ${career.retired
                                    ? "VIEW EQUIPMENT"
                                    : "OPEN LOCKER"}
                            </button>

                        ` : `

                            <h3>EMPTY SLOT</h3>

                            <p>No dynasty started</p>

                            <button class="secondary" disabled>
                                LOCKED
                            </button>

                        `}

                    </section>

                `).join("")}

            </div>

            <button class="secondary"
                id="locker-back">
                BACK TO MAIN MENU
            </button>
        `;

        container.querySelector(
            "#locker-quick"
        ).onclick = () => {

            render(container, null, () =>
                open(container, onBack)
            );
        };

        container.querySelectorAll(
            "[data-locker-slot]"
        ).forEach(button => {

            button.onclick = () => {

                const career = Career.load(
                    Number(button.dataset.lockerSlot)
                );

                if (!career) return;

                render(container, career, () =>
                    open(container, onBack)
                );
            };

        });

        container.querySelector(
            "#locker-back"
        ).onclick = onBack;
    }


    /* ======================================
       EQUIPMENT INTERFACE
       ====================================== */

    function render(container, career, onBack) {

        let equipment = getEquipment(career);

        let selectedCategory = "uniform";

        let status = "";

        const retired = Boolean(career?.retired);

        function draw() {

            const items = collections.filter(
                item =>
                    item.items.includes(selectedCategory)
            );

            container.innerHTML = `

                <div class="career-heading">

                    <h2>LOCKER ROOM</h2>

                    <p>
                        ${career
                            ? "CAREER " + (career.slot + 1) +
                              " · LEVEL " +
                              career.progression.level
                            : "QUICK PLAY & TRAINING CAMP"}
                    </p>

                </div>

                <div class="locker-layout">

                    <section class="career-card locker-preview">

                        <img src="assets/sprites/idle.png"
                            alt="Patrick #20">

                        <h2>PATRICK #20</h2>

                        <small>WR / DE</small>

                        <div class="locker-equipped">

                            ${Object.entries(categories).map(
                                ([key, name]) => {

                                    const item = getItem(
                                        equipment[key]
                                    );

                                    return `

                                        <div class="locker-equipped-row">

                                            <span class="locker-swatch"
                                                style="background:
                                                    ${item.color}">
                                            </span>

                                            <div>
                                                <small>${name}</small>
                                                <strong>${item.name}</strong>
                                            </div>

                                        </div>

                                    `;

                                }
                            ).join("")}

                        </div>

                        <small class="locker-note">
                            Equipment colors will appear on
                            player artwork in Milestone 6.2.
                        </small>

                    </section>

                    <section class="career-card locker-selection">

                        <div class="locker-tabs">

                            ${Object.entries(categories).map(
                                ([key, name]) => `

                                    <button
                                        class="secondary ${
                                            selectedCategory === key
                                                ? "locker-tab-active"
                                                : ""
                                        }"
                                        data-locker-category="${key}">
                                        ${name.toUpperCase()}
                                    </button>

                                `
                            ).join("")}

                        </div>

                        <div class="locker-items">

                            ${items.map(item => {

                                const isUnlocked =
                                    unlocked(item, career);

                                const isEquipped =
                                    equipment[selectedCategory] === item.id;

                                return `

                                    <button
                                        class="locker-item
                                            ${isEquipped
                                                ? "locker-item-equipped"
                                                : ""}
                                            ${!isUnlocked
                                                ? "locker-item-locked"
                                                : ""}"
                                        data-locker-item="${item.id}"
                                        ${!isUnlocked || retired
                                            ? "disabled"
                                            : ""}>

                                        <span class="locker-item-color"
                                            style="
                                                background:
                                                linear-gradient(
                                                    135deg,
                                                    ${item.color} 65%,
                                                    ${item.accent} 65%
                                                );
                                            ">
                                        </span>

                                        <span class="locker-item-info">

                                            <strong>${item.name}</strong>

                                            <small>
                                                ${isEquipped
                                                    ? "EQUIPPED"
                                                    : isUnlocked
                                                        ? "AVAILABLE"
                                                        : "🔒 " + item.requirement}
                                            </small>

                                        </span>

                                    </button>

                                `;

                            }).join("")}

                        </div>

                        ${retired
                            ? `<p class="locker-note">
                                Retired career — equipment preserved.
                               </p>`
                            : `

                                <button class="action"
                                    id="locker-save">
                                    EQUIP & SAVE
                                </button>

                                <button class="secondary"
                                    id="locker-reset">
                                    RESTORE DEFAULT GEAR
                                </button>

                            `}

                        <p class="locker-status"
                            aria-live="polite">
                            ${status}
                        </p>

                    </section>

                </div>

                <button class="secondary"
                    id="locker-back">
                    BACK
                </button>

            `;

            container.querySelectorAll(
                "[data-locker-category]"
            ).forEach(button => {

                button.onclick = () => {

                    selectedCategory =
                        button.dataset.lockerCategory;

                    draw();
                };

            });

            container.querySelectorAll(
                "[data-locker-item]"
            ).forEach(button => {

                button.onclick = () => {

                    if (equip(
                        equipment,
                        selectedCategory,
                        button.dataset.lockerItem,
                        career
                    )) {

                        status = "Selection updated — save to equip.";
                        draw();
                    }
                };

            });

            const saveButton = container.querySelector(
                "#locker-save"
            );

            if (saveButton) {

                saveButton.onclick = () => {

                    status = saveEquipment(equipment, career)
                        ? "✓ EQUIPMENT SAVED"
                        : "Unable to save equipment.";

                    draw();
                };
            }

            const resetButton = container.querySelector(
                "#locker-reset"
            );

            if (resetButton) {

                resetButton.onclick = () => {

                    equipment = defaults();

                    status =
                        "Default gear selected — save to equip.";

                    draw();
                };
            }

            container.querySelector(
                "#locker-back"
            ).onclick = () => {

                const changed =
                    JSON.stringify(equipment) !==
                    JSON.stringify(getEquipment(career));

                if (
                    changed &&
                    !confirm("Discard unsaved equipment changes?")
                ) return;

                onBack();
            };
        }

        draw();
    }


    /* ======================================
       DYNASTY HEADQUARTERS
       ====================================== */

    function mount(container) {

        const career = Career.getCurrent();

        if (!career) return;

        const section =
            document.createElement("section");

        section.className =
            "career-card locker-hq";

        section.innerHTML = `
            <h3>PLAYER EQUIPMENT</h3>

            <p>
                ${career.retired
                    ? "Final career equipment"
                    : "Customize Patrick's game-day gear"}
            </p>

            <button class="action"
                id="career-locker">
                ${career.retired
                    ? "VIEW EQUIPMENT"
                    : "ENTER LOCKER ROOM"}
            </button>
        `;

        container.appendChild(section);

        section.querySelector(
            "#career-locker"
        ).onclick = () => {

            render(container, career, () =>
                Career.renderDashboard(container)
            );
        };
    }

    return {
        categories,
        collections,
        defaults,
        getItem,
        unlocked,
        available,
        normalize,
        getEquipment,
        equip,
        saveEquipment,
        readQuickPlay,
        saveQuickPlay,
        open,
        render,
        mount
    };

})();
