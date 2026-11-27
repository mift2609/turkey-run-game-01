// Gobble Dash sound: every effect and the little music loop are synthesised with
// WebAudio oscillators and noise — there are no audio files. Browsers only let an
// AudioContext start after a gesture, so everything here stays silent until the
// first key press or click wakes it up, and every call is safe before that.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function wake() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
  }

  function tone({ freq = 440, slide = 0, type = 'square', seconds = 0.15, volume = 0.2, delay = 0 }) {
    if (!ctx || muted) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function noise({ seconds = 0.2, volume = 0.15, delay = 0, sweep = 1200 }) {
    if (!ctx || muted) return;
    const start = ctx.currentTime + delay;
    const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(sweep, start);
    filter.frequency.exponentialRampToValueAtTime(300, start + seconds);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    source.connect(filter).connect(gain).connect(master);
    source.start(start);
  }

  // A short original loop: a bouncy bass line under a pentatonic pluck melody,
  // scheduled one bar at a time. Cheerful farmyard, minor-key nerves.
  const BASS = [110, 0, 110, 0, 98, 0, 98, 0, 87, 0, 87, 0, 98, 0, 123, 0];
  const PLUCK = [440, 0, 523, 587, 0, 523, 440, 0, 392, 0, 440, 494, 0, 440, 0, 0];

  function scheduleBar() {
    if (!ctx || muted) return;
    const stepSeconds = 0.21;
    for (let i = 0; i < 16; i += 1) {
      const at = i * stepSeconds;
      if (BASS[(musicStep + i) % 16]) {
        tone({ freq: BASS[(musicStep + i) % 16], type: 'triangle', seconds: 0.18, volume: 0.16, delay: at });
      }
      if (PLUCK[(musicStep + i) % 16]) {
        tone({ freq: PLUCK[(musicStep + i) % 16], type: 'square', seconds: 0.12, volume: 0.05, delay: at });
      }
    }
    musicStep = (musicStep + 16) % 64;
  }

  return {
    wake,
    toggleMute() {
      muted = !muted;
      if (muted) this.stopMusic();
      return muted;
    },
    isMuted: () => muted,
    startMusic() {
      wake();
      if (!ctx || musicTimer) return;
      scheduleBar();
      musicTimer = window.setInterval(scheduleBar, 16 * 210);
    },
    stopMusic() {
      if (musicTimer) window.clearInterval(musicTimer);
      musicTimer = null;
    },
    jump() {
      tone({ freq: 300, slide: 260, type: 'square', seconds: 0.14, volume: 0.12 });
    },
    dash() {
      noise({ seconds: 0.25, volume: 0.12, sweep: 2400 });
    },
    corn() {
      tone({ freq: 880, type: 'sine', seconds: 0.09, volume: 0.16 });
      tone({ freq: 1318, type: 'sine', seconds: 0.14, volume: 0.14, delay: 0.07 });
    },
    hurt() {
      tone({ freq: 196, slide: -120, type: 'sawtooth', seconds: 0.25, volume: 0.2 });
      noise({ seconds: 0.15, volume: 0.1, sweep: 500 });
    },
    knife() {
      noise({ seconds: 0.16, volume: 0.1, sweep: 3200 });
    },
    lunge() {
      tone({ freq: 147, slide: 60, type: 'sawtooth', seconds: 0.3, volume: 0.14 });
    },
    stumble() {
      tone({ freq: 220, slide: -140, type: 'triangle', seconds: 0.2, volume: 0.14 });
    },
    gobble() {
      for (let i = 0; i < 4; i += 1) {
        tone({ freq: 620 - i * 60, slide: -260, type: 'square', seconds: 0.07, volume: 0.12, delay: i * 0.08 });
      }
    },
    win() {
      [523, 659, 784, 1046].forEach((freq, i) =>
        tone({ freq, type: 'triangle', seconds: 0.22, volume: 0.18, delay: i * 0.13 }),
      );
    },
    lose() {
      [392, 330, 262, 196].forEach((freq, i) =>
        tone({ freq, type: 'triangle', seconds: 0.26, volume: 0.18, delay: i * 0.16 }),
      );
    },
  };
}
