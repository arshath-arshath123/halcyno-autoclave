"use strict";

(() => {
  let audioCtx = null;

  function ensureContext() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, duration, type, gainVal, delay) {
    const ctx = ensureContext();
    if (!ctx) {
      return;
    }
    const start = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(gainVal || 0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration);
  }

  window.HalcyonAudio = {
    unlock: ensureContext,

    playValve() {
      playTone(220, 0.09, "triangle", 0.14, 0);
      playTone(440, 0.12, "sine", 0.08, 0.04);
    },

    playSteamRelease() {
      playTone(150, 0.22, "sawtooth", 0.1, 0);
      playTone(110, 0.25, "triangle", 0.08, 0.05);
    },

    playPressureWarning() {
      playTone(620, 0.1, "square", 0.06, 0);
      playTone(620, 0.1, "square", 0.06, 0.14);
    },

    playSterilized() {
      playTone(523.25, 0.16, "sine", 0.12, 0);
      playTone(659.25, 0.22, "sine", 0.12, 0.1);
    },

    playLevelComplete() {
      playTone(523.25, 0.18, "triangle", 0.14, 0);
      playTone(659.25, 0.18, "triangle", 0.14, 0.12);
      playTone(783.99, 0.32, "triangle", 0.16, 0.24);
    },
  };
})();
