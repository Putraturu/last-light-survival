export function createAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      if (window.userActivation && !window.userActivation.hasBeenActive) return null;
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, slide) {
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slide), c.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + dur);
  }
  function noise(dur, gain) {
    const c = ensure();
    if (!c) return;
    const size = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, size, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = c.createBufferSource();
    src.buffer = buf;
    const g = c.createGain();
    g.gain.value = gain || 0.06;
    src.connect(g);
    g.connect(c.destination);
    src.start();
  }
  return {
    shoot() { tone(720, 0.06, 'square', 0.05, 360); },
    hit() { tone(180, 0.12, 'sawtooth', 0.08, 60); },
    pickup() { tone(660, 0.08, 'triangle', 0.06, 990); },
    food() { tone(520, 0.1, 'triangle', 0.06, 780); },
    ammo() { tone(440, 0.08, 'square', 0.05, 660); },
    wave() { tone(330, 0.2, 'triangle', 0.07, 495); },
    upgrade() { tone(550, 0.12, 'sine', 0.07, 825); },
    gameOver() { tone(220, 0.4, 'sawtooth', 0.1, 55); },
    reload() { tone(300, 0.08, 'square', 0.04, 450); },
    start() { tone(440, 0.15, 'triangle', 0.06, 660); },
  };
}
