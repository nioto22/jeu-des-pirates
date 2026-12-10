// All sounds and music are synthesised here: no audio files, nothing borrowed.
const Sound = (() => {
  let ctx, master, musicBus, noiseBuf;
  const VOLUME = 1.1;
  let muted = false;

  // Browsers only allow audio after a key press or a click.
  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : VOLUME;
    // The limiter keeps several sounds at once from crackling.
    master.connect(ctx.createDynamicsCompressor()).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.28; musicBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    nextBeat = ctx.currentTime + 0.2;
    setInterval(schedule, 120);
  }

  function tone(f0, f1, dur, { type = 'square', vol = 0.2, at = 0, bus = master } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, { freq = 1200, to = freq, type = 'lowpass', vol = 0.3, at = 0, q = 1 } = {}) {
    if (!ctx) return;
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(master);
    s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }

  const arp = (notes, step, o = {}) => notes.forEach((n, i) => tone(n, n, step * 1.8, { type: 'triangle', vol: 0.22, at: i * step, ...o }));

  const fx = {
    shoot() { noise(0.22, { freq: 3500, to: 200, vol: 0.5 }); tone(260, 50, 0.16, { vol: 0.25 }); },
    empty() { tone(700, 500, 0.05, { vol: 0.1 }); },
    reload() { tone(400, 600, 0.06, { vol: 0.1 }); tone(600, 900, 0.07, { vol: 0.1, at: 0.09 }); },
    whoosh() { noise(0.14, { freq: 600, to: 2400, type: 'bandpass', vol: 0.25 }); },
    slap() { noise(0.09, { freq: 5000, to: 900, vol: 0.7 }); tone(900, 180, 0.12, { type: 'triangle', vol: 0.3 }); },
    boing() { tone(180, 520, 0.12, { type: 'sine', vol: 0.3 }); tone(520, 240, 0.2, { type: 'sine', vol: 0.25, at: 0.12 }); },
    hurt() { tone(420, 130, 0.28, { type: 'sawtooth', vol: 0.2 }); },
    poof() { noise(0.4, { freq: 900, to: 120, vol: 0.45 }); tone(300, 900, 0.18, { type: 'sine', vol: 0.2 }); },
    coin() { arp([988, 1319], 0.07); },
    nope() { tone(200, 150, 0.14, { vol: 0.12 }); tone(150, 110, 0.18, { vol: 0.12, at: 0.13 }); },
    craft() { [0, 0.16, 0.32].forEach(at => { noise(0.06, { freq: 2500, to: 700, vol: 0.45, at }); tone(520, 300, 0.06, { vol: 0.12, at }); }); arp([523, 659, 784], 0.08, { at: 0.5 }); },
    splash() { noise(0.5, { freq: 700, to: 2200, type: 'bandpass', vol: 0.4 }); },
    jump() { tone(260, 480, 0.12, { type: 'sine', vol: 0.15 }); },
    fire() { noise(0.6, { freq: 400, to: 1600, type: 'bandpass', vol: 0.4 }); },
    cheer() { arp([523, 659, 784, 1047, 784, 1047], 0.11); noise(0.9, { freq: 1200, to: 2000, type: 'bandpass', vol: 0.12 }); },
    join() { arp([392, 523, 659, 784, 1047], 0.1); },
    level() { arp([523, 523, 523, 698, 880, 784, 698, 880, 1047], 0.14, { vol: 0.28 }); },
    fall() { arp([440, 392, 330, 262], 0.16); },
    dawn() { arp([659, 784, 988], 0.16, { type: 'sine', vol: 0.15 }); },
    raise() { tone(250, 700, 0.68, { type: 'triangle', vol: 0.28 }); },
    dong() { tone(330, 320, 0.7, { type: 'sine', vol: 0.4 }); tone(835, 820, 0.5, { type: 'sine', vol: 0.2 }); noise(0.05, { freq: 5000, to: 2000, vol: 0.3 }); },
    stun() { [1319, 1175, 1047].forEach((f, i) => tone(f, f * 0.97, 0.16, { type: 'sine', vol: 0.2, at: i * 0.12 })); },
    cage() { [520, 790, 1130].forEach(f => tone(f, f * 0.98, 0.5, { vol: 0.07, at: 0.15 })); tone(200, 900, 0.2, { type: 'sine', vol: 0.25 }); },
    bell() { [0, 0.3].forEach(at => { tone(784, 784, 0.5, { type: 'sine', vol: 0.3, at }); tone(1568, 1568, 0.3, { type: 'sine', vol: 0.12, at }); }); },
    boom() { noise(0.7, { freq: 900, to: 60, vol: 0.7 }); tone(110, 35, 0.5, { type: 'sine', vol: 0.5 }); },
    wood() { tone(220, 140, 0.06, { type: 'triangle', vol: 0.4 }); },
  };

  // --- Music: an original little 6/8 tune, scheduled one bar ahead ---------
  const N = { _: 0, D3: 146.8, E3: 164.8, F3: 174.6, G3: 196, A3: 220, Bb3: 233.1, C4: 261.6, D4: 293.7, E4: 329.6, F4: 349.2, G4: 392, A4: 440, Bb4: 466.2, C5: 523.3, D5: 587.3 };
  const TUNE = ('D4 _ F4 A4 _ G4|F4 _ E4 D4 _ _|F4 _ A4 C5 _ A4|G4 _ _ _ _ _|' +
                'Bb4 _ A4 G4 _ F4|A4 _ F4 D4 _ _|E4 _ F4 G4 _ E4|D4 _ _ _ _ _|' +
                'A4 _ A4 D5 _ C5|A4 _ F4 A4 _ _|G4 _ G4 C5 _ Bb4|A4 _ _ _ _ _|' +
                'Bb4 _ G4 A4 _ F4|G4 _ E4 F4 _ D4|E4 _ D4 E4 _ F4|D4 _ _ _ _ _').split('|').map(b => b.split(' '));
  const BASS = 'D3 D3 F3 C4 G3 D3 C4 D3 D3 F3 C4 A3 G3 C4 A3 D3'.split(' ');
  const BEAT = 0.19;
  let nextBeat = 0, bar = 0, intensity = 0;
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    // After a background tab or a pause, resume from now instead of catching up.
    if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.05;
    while (nextBeat < ctx.currentTime + 0.5) {
      const b = bar % TUNE.length, at = nextBeat - ctx.currentTime;
      // The melody rests every other round so it never becomes tiring.
      if (bar % 32 < 16 || intensity) TUNE[b].forEach((n, i) => { if (N[n]) tone(N[n], N[n], BEAT * 1.9, { type: 'triangle', vol: 0.3, at: at + i * BEAT, bus: musicBus }); });
      const r = N[BASS[b]];
      [0, 3].forEach(i => tone(r / 2, r / 2, BEAT * 2.5, { type: 'triangle', vol: 0.45, at: at + i * BEAT, bus: musicBus }));
      [2, 5].forEach(i => tone(r * 1.5, r * 1.5, BEAT, { type: 'sine', vol: 0.18, at: at + i * BEAT, bus: musicBus }));
      if (intensity) [0, 2, 3, 5].forEach(i => noise(0.05, { freq: i % 3 ? 5000 : 500, vol: 0.07, at: at + i * BEAT }));
      nextBeat += BEAT * 6; bar++;
    }
  }

  return {
    start, fx,
    play(name) { if (fx[name]) fx[name](); },
    hold(on) { if (ctx) on ? ctx.suspend() : ctx.resume(); },
    fight(on) { intensity = on ? 1 : 0; },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : VOLUME; return muted; },
    get muted() { return muted; },
  };
})();
