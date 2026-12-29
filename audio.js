
"use strict";

// ==========================================
// MILESTONE 8.6 — GRIDIRON AUDIO ENGINE
// ==========================================

const GridironAudio = (() => {

    const STORAGE_KEY = "patrick-gridiron-audio-v1";

    const defaults = {
        enabled: true,
        crowd: 35,
        effects: 70
    };

    let settings = { ...defaults };

    try {
        settings = {
            ...defaults,
            ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}")
        };
    } catch { }

    let context = null;
    let master = null;
    let effects = null;
    let crowdGain = null;
    let crowdSource = null;
    let crowdRequested = false;
    let noiseBuffer = null;

    function applySettings() {

        if (!context) return;

        const now = context.currentTime;

        master.gain.setTargetAtTime(
            settings.enabled ? 0.65 : 0,
            now, 0.03
        );

        effects.gain.setTargetAtTime(
            settings.effects / 100,
            now, 0.03
        );

        crowdGain.gain.setTargetAtTime(
            settings.crowd / 100 * 0.22,
            now, 0.08
        );
    }

    function unlock() {

        try {

            if (!context) {

                const AudioContextClass =
                    window.AudioContext ||
                    window.webkitAudioContext;

                if (!AudioContextClass) return;

                context = new AudioContextClass();

                master = context.createGain();
                effects = context.createGain();
                crowdGain = context.createGain();

                master.connect(context.destination);
                effects.connect(master);
                crowdGain.connect(master);

                noiseBuffer = context.createBuffer(
                    1,
                    context.sampleRate * 3,
                    context.sampleRate
                );

                const data = noiseBuffer.getChannelData(0);

                for (let i = 0; i < data.length; i++) {
                    data[i] = Math.random() * 2 - 1;
                }

                applySettings();
            }

            if (context.state !== "running") {
                context.resume().catch(() => { });
            }

            if (crowdRequested && !document.hidden) {
                startCrowd();
            }

        } catch { }
    }

    function ready() {
        return context &&
            context.state === "running" &&
            settings.enabled &&
            !document.hidden;
    }

    function tone(
        frequency,
        duration = 0.15,
        volume = 0.15,
        type = "sine",
        delay = 0,
        endFrequency = frequency
    ) {

        if (!ready()) return;

        const start = context.currentTime + delay;
        const oscillator = context.createOscillator();
        const gain = context.createGain();

        oscillator.type = type;

        oscillator.frequency.setValueAtTime(
            frequency, start
        );

        oscillator.frequency.exponentialRampToValueAtTime(
            Math.max(20, endFrequency),
            start + duration
        );

        gain.gain.setValueAtTime(0.001, start);

        gain.gain.exponentialRampToValueAtTime(
            Math.max(0.001, volume),
            start + Math.min(0.015, duration / 3)
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            start + duration
        );

        oscillator.connect(gain);
        gain.connect(effects);

        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);

        oscillator.onended = () => {
            oscillator.disconnect();
            gain.disconnect();
        };
    }

    function noise(
        duration,
        volume,
        frequency = 800,
        filterType = "lowpass",
        delay = 0
    ) {

        if (!ready()) return;

        const start = context.currentTime + delay;

        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();

        source.buffer = noiseBuffer;
        source.loop = true;

        filter.type = filterType;
        filter.frequency.value = frequency;

        gain.gain.setValueAtTime(0.001, start);

        gain.gain.linearRampToValueAtTime(
            volume,
            start + Math.min(0.06, duration / 3)
        );

        gain.gain.exponentialRampToValueAtTime(
            0.001,
            start + duration
        );

        source.connect(filter);
        filter.connect(gain);
        gain.connect(effects);

        source.start(start);
        source.stop(start + duration + 0.02);

        source.onended = () => {
            source.disconnect();
            filter.disconnect();
            gain.disconnect();
        };
    }

    function melody(
        notes,
        spacing = 0.15,
        duration = 0.35,
        volume = 0.12,
        type = "triangle"
    ) {

        notes.forEach((note, index) => {

            tone(
                note,
                duration,
                volume,
                type,
                index * spacing
            );
        });
    }

    // ======================================
    // STADIUM CROWD
    // ======================================


    function startCrowd() {

        crowdRequested = true;

        if (!context || crowdSource || document.hidden) {
            return;
        }

        const duration = 8;
        const rate = context.sampleRate;

        const buffer = context.createBuffer(
            1,
            rate * duration,
            rate
        );

        const data = buffer.getChannelData(0);

        // Simulate overlapping voices in a distant stadium.
        for (let voice = 0; voice < 32; voice++) {

            const pitch = 90 + Math.random() * 180;
            const phase = Math.random() * Math.PI * 2;
            const rhythm = 0.4 + Math.random() * 1.8;
            const offset = Math.random() * Math.PI * 2;

            for (let i = 0; i < data.length; i++) {

                const t = i / rate;

                const envelope = Math.pow(
                    0.5 + 0.5 * Math.sin(
                        t * rhythm * Math.PI * 2 + offset
                    ),
                    3
                );

                const p = Math.PI * 2 * pitch * t +
                    phase +
                    Math.sin(t * 4 + offset) * 2;

                data[i] += envelope * (
                    Math.sin(p) * 0.012 +
                    Math.sin(p * 2) * 0.007 +
                    Math.sin(p * 3) * 0.004
                );
            }
        }

        // Add a softer, fluctuating background murmur.
        let smoothNoise = 0;

        for (let i = 0; i < data.length; i++) {

            const t = i / rate;

            smoothNoise =
                smoothNoise * 0.96 +
                (Math.random() * 2 - 1) * 0.04;

            const swell =
                0.65 + Math.sin(t * Math.PI / 4) * 0.25;

            const fade = Math.min(
                1,
                i / (rate * 0.05),
                (data.length - 1 - i) / (rate * 0.05)
            );

            data[i] = (
                data[i] + smoothNoise * 0.25
            ) * swell * fade;
        }

        const source = context.createBufferSource();
        const filter = context.createBiquadFilter();
        const gain = context.createGain();

        source.buffer = buffer;
        source.loop = true;

        filter.type = "lowpass";
        filter.frequency.value = 1800;

        gain.gain.value = 2.5;

        source.connect(filter);
        filter.connect(gain);
        gain.connect(crowdGain);

        source.onended = () => {
            source.disconnect();
            filter.disconnect();
            gain.disconnect();
        };

        source.start();

        crowdSource = source;
    }

    function stopCrowd() {

        crowdRequested = false;

        if (!crowdSource) return;

        try {
            crowdSource.stop();
        } catch { }

        crowdSource = null;
    }

    // ======================================
    // SOUND EFFECT LIBRARY
    // ======================================

    function play(name) {

        if (!ready()) return;

        switch (name) {

            case "click":

                tone(440, 0.065, 0.06, "triangle");
                break;

            case "whistle":

                tone(2400, 0.19, 0.09, "sine", 0, 3100);
                tone(2900, 0.12, 0.05, "sine", 0.08);
                break;

            case "catch":

                noise(0.10, 0.25, 1200);
                tone(180, 0.12, 0.12, "triangle", 0, 85);
                break;

            case "tackle":

                noise(0.18, 0.4, 450);
                tone(95, 0.18, 0.23, "triangle", 0, 40);
                break;

            case "sack":

                play("tackle");

                tone(110, 0.25, 0.25, "triangle", 0, 45);

                noise(0.8, 0.20, 500, "lowpass");

                melody(
                    [196, 293.66, 392],
                    0.12, 0.35, 0.18
                );

                tone(880, 0.3, 0.05, "sine", 0.35, 1100);

                break;

            case "turnover":

                noise(1.4, 0.35, 1000, "bandpass");

                melody(
                    [392, 523.25, 659.25],
                    0.12, 0.3
                );

                break;

            case "touchdown":

                noise(2.2, 0.50, 1100, "bandpass");

                melody(
                    [261.63, 329.63, 392, 523.25],
                    0.14, 0.45, 0.16
                );

                break;

            case "opponent-score":

                noise(0.9, 0.18, 850, "bandpass");

                melody(
                    [392, 293.66, 196],
                    0.16, 0.3, 0.08
                );

                break;

            case "powerup":

                melody(
                    [659.25, 880, 1046.5, 1318.5],
                    0.085, 0.35, 0.10, "sine"
                );

                break;

            case "victory":

                melody(
                    [392, 523.25, 659.25, 783.99],
                    0.16, 0.5, 0.13
                );

                break;

            case "championship":

                noise(2.5, 0.35, 1000, "bandpass");

                melody(
                    [261.63, 392, 523.25, 659.25, 783.99, 1046.5],
                    0.20, 0.75, 0.14
                );

                tone(261.63, 1.1, 0.09, "triangle", 1);
                tone(392, 1.1, 0.09, "triangle", 1);

                break;

            case "secret":

                melody(
                    [261.63, 329.63, 392, 440, 523.25],
                    0.35, 0.9, 0.11, "sine"
                );

                tone(261.63, 1.5, 0.06, "sine", 1.4);
                tone(329.63, 1.5, 0.06, "sine", 1.4);

                break;
        }
    }

    // ======================================
    // GAMEPLAY EVENT ROUTING
    // ======================================

    function announce(message) {

        const text = String(message).toUpperCase();

        if (text.includes("GOLDEN TOUCHDOWN")) {
            play("powerup");

        } else if (text.includes("OPPONENT TOUCHDOWN")) {
            play("opponent-score");

        } else if (
            text.includes("TOUCHDOWN") ||
            text.includes("PICK SIX")
        ) {
            play("touchdown");

        } else if (
            text.includes("FORCED FUMBLE") ||
            text.includes("FUMBLE RECOVERED") ||
            text.includes("INTERCEPTION")
        ) {
            play("turnover");

        } else if (text.includes("INTERCEPTED")) {
            play("opponent-score");

        } else if (text.includes("SACK")) {
            play("sack");

        } else if (text.includes("TACKLE")) {
            play("tackle");

        } else if (
            text.includes("PERFECT CATCH") ||
            text.includes("CONTESTED CATCH") ||
            text.includes("RECEPTION!") ||
            text.includes("BALL SECURED")
        ) {
            play("catch");

        } else if (
            text.includes("HUT! HUT!") ||
            text.includes("RUN YOUR ROUTE") ||
            text.includes("INCOMPLETE PASS") ||
            text.includes("PLAY COMPLETE") ||
            text.includes("OFFENSE RECOVERS")
        ) {
            play("whistle");
        }
    }

    // ======================================
    // SETTINGS
    // ======================================

    function getSettings() {
        return { ...settings };
    }

    function setSettings(changes) {

        settings = {
            ...settings,
            ...changes
        };

        settings.crowd = Math.max(
            0, Math.min(100, Number(settings.crowd) || 0)
        );

        settings.effects = Math.max(
            0, Math.min(100, Number(settings.effects) || 0)
        );

        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(settings)
            );
        } catch { }

        applySettings();
    }

    // Unlock audio through a real user interaction.

    document.addEventListener("click", event => {

        unlock();

        const button = event.target.closest?.("button");

        if (
            button &&
            !button.disabled &&
            !button.closest(".game-controls") &&
            !button.closest("#audio-settings")
        ) {
            play("click");
        }

    }, true);

    document.addEventListener("keydown", unlock);

    // Existing milestone 8.5 celebration events.
    document.addEventListener(
        "gridiron-celebration",
        event => {

            const type = event.detail?.type;

            play(
                type === "championship" ||
                    type === "hall-of-fame"
                    ? "championship"
                    : "victory"
            );
        }
    );

    // Stop ambience when the browser is backgrounded.
    document.addEventListener("visibilitychange", () => {

        if (document.hidden) {

            const wasRequested = crowdRequested;

            stopCrowd();

            crowdRequested = wasRequested;

        } else if (crowdRequested) {

            startCrowd();
        }
    });

    return {
        unlock,
        play,
        announce,
        startCrowd,
        stopCrowd,
        getSettings,
        setSettings
    };

})();
