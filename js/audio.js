// Procedural Web Audio Synthesizer (no external audio files needed!)
window.GameAudio = (function () {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) ctx = new AC();
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, endFreq = null, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(gain, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    mineHit(isGold) {
      tone(isGold ? 880 : 340, 0.11, 'triangle', 0.14, isGold ? 1320 : 190);
      if (isGold) tone(1320, 0.14, 'sine', 0.1, 1760, 0.05);
    },
    oreBreak(isGold) {
      tone(isGold ? 740 : 420, 0.14, 'triangle', 0.16, isGold ? 1480 : 620);
      tone(isGold ? 1110 : 540, 0.18, 'sine', 0.13, isGold ? 1860 : 780, 0.07);
    },
    attack() {
      tone(280, 0.1, 'sawtooth', 0.09, 110);
      tone(520, 0.08, 'triangle', 0.08, 220, 0.02);
    },
    shoot(tier = 1) {
      if (tier >= 3) {
        // Plasma Cannon deep blast + high sci-fi sweep
        tone(220, 0.2, 'sawtooth', 0.15, 55);
        tone(980, 0.14, 'triangle', 0.11, 240, 0.01);
      } else if (tier === 2) {
        // Gold Rifle crisp energetic shot
        tone(680, 0.11, 'square', 0.1, 180);
        tone(1120, 0.08, 'triangle', 0.08, 420, 0.01);
      } else {
        // Starter Blaster punchy laser shot
        tone(560, 0.1, 'sawtooth', 0.1, 160);
        tone(840, 0.07, 'sine', 0.07, 290, 0.01);
      }
    },
    heal() {
      tone(520, 0.14, 'sine', 0.12, 780);
      tone(780, 0.18, 'triangle', 0.12, 1046, 0.08);
    },
    buildPlace() {
      tone(240, 0.09, 'triangle', 0.15, 360);
      tone(480, 0.12, 'sine', 0.12, 620, 0.05);
    },
    buildRemove() {
      tone(320, 0.1, 'sawtooth', 0.1, 140);
    },
    portal() {
      const notes = [392, 523, 659, 880, 1175];
      notes.forEach((n, i) => tone(n, 0.28, 'sine', 0.13, n * 1.15, i * 0.06));
    },
    throwSphere() {
      tone(340, 0.18, 'sine', 0.12, 760);
    },
    wobble() {
      tone(460, 0.09, 'triangle', 0.11, 360);
      tone(560, 0.09, 'triangle', 0.09, 440, 0.08);
    },
    captureSuccess() {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.15, n * 1.02, i * 0.09));
    },
    captureFail() {
      tone(300, 0.15, 'sawtooth', 0.1, 170);
      tone(200, 0.22, 'sawtooth', 0.09, 120, 0.12);
    },
    craft() {
      tone(587, 0.12, 'triangle', 0.13, 880);
      tone(880, 0.2, 'sine', 0.13, 1175, 0.09);
    },
    jump() {
      tone(260, 0.13, 'sine', 0.1, 520);
    },
    bossRoar() {
      tone(130, 0.45, 'sawtooth', 0.14, 58);
      tone(95, 0.5, 'square', 0.08, 45, 0.08);
    },
    hurt() {
      tone(180, 0.16, 'sawtooth', 0.12, 85);
    },
    levelUp() {
      [523, 659, 784, 988, 1046].forEach((n, i) => tone(n, 0.2, 'sine', 0.14, n, i * 0.075));
    }
  };
})();
