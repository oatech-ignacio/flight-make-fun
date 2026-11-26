export function createFlightAudio() {
  let context, master, engine, harmonic, engineGain, windGain, horn, hornGain, muted = false;
  function start() {
    if (context) { context.resume(); return; }
    const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return;
    context = new Audio(); master = context.createGain(); master.gain.value = .24; master.connect(context.destination);
    engine = context.createOscillator(); engine.type = 'sawtooth'; harmonic = context.createOscillator(); harmonic.type = 'triangle';
    const filter = context.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 380;
    engineGain = context.createGain(); engineGain.gain.value = 0; engine.connect(filter); harmonic.connect(filter); filter.connect(engineGain); engineGain.connect(master); engine.start(); harmonic.start();
    const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate), data = buffer.getChannelData(0);
    let brown = 0; for (let i = 0; i < data.length; i++) { brown = (brown + (Math.random() * 2 - 1) * .02) / 1.02; data[i] = brown * 3.5; }
    const noise = context.createBufferSource(); noise.buffer = buffer; noise.loop = true; windGain = context.createGain(); windGain.gain.value = 0; noise.connect(windGain); windGain.connect(master); noise.start();
    horn = context.createOscillator(); horn.type = 'square'; horn.frequency.value = 610; hornGain = context.createGain(); hornGain.gain.value = 0; horn.connect(hornGain); hornGain.connect(master); horn.start();
  }
  function chirp(frequency, duration = .15, volume = .15, end = frequency) {
    if (!context) return;
    const o = context.createOscillator(), g = context.createGain(), t = context.currentTime; o.type = 'sine'; o.frequency.setValueAtTime(frequency, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, end), t + duration);
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + duration); o.connect(g); g.connect(master); o.start(t); o.stop(t + duration);
  }
  return { start, setMuted(value) { muted = value; if (master) master.gain.value = value ? 0 : .24; },
    update(state, paused) {
      if (!context) return; const t = context.currentTime;
      master.gain.setTargetAtTime(muted || paused ? 0 : .24, t, .1);
      engine.frequency.setTargetAtTime(25 + state.throttle * 53, t, .09); harmonic.frequency.setTargetAtTime(50 + state.throttle * 106, t, .09);
      engineGain.gain.setTargetAtTime(state.crashed || !state.fuel ? 0 : .07 + state.throttle * .14, t, .12);
      windGain.gain.setTargetAtTime(Math.min(.38, state.speed / 180), t, .1);
      hornGain.gain.setTargetAtTime(state.stall ? .035 * (1 + Math.sin(state.time * 18) * .6) : 0, t, .04);
    }, event(name) {
      if (name === 'gate') { chirp(660, .16, .18, 1120); }
      if (name === 'complete') { chirp(523, .6, .15, 1046); }
      if (name === 'gear') chirp(160, .3, .08, 90);
      if (name === 'touchdown') chirp(350, .25, .18, 100);
      if (name === 'crash') { chirp(85, 1.5, .75, 30); chirp(140, .8, .3, 40); }
    }
  };
}
