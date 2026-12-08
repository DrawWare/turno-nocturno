'use strict';
/* Turno Nocturno · Audio sintetizado con Web Audio (sin archivos) */

/* =========================================================
   Audio sintetizado (Web Audio API, sin archivos)
   ========================================================= */
const SFX = (() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  let ctx = null, master, nb, amb = [], buzz = null, stat = null, mus = null;

  function init() {
    if (!AC) return;
    try {
      if (!ctx) {
        ctx = new AC();
        master = ctx.createGain(); master.gain.value = .9; master.connect(ctx.destination);
        nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const d = nb.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    } catch (e) { ctx = null; }
  }
  const src = loop => { const n = ctx.createBufferSource(); n.buffer = nb; n.loop = !!loop; return n; };
  const bq = (type, f, q = 1) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b; };
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  function dest(pan, to) {
    const target = to || master;
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; p.connect(target); return p; }
    return target;
  }
  function env(g, t, a, p, d) {
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(p, .0002), t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + d);
  }
  function tone(type, f, t, a, p, d, o = {}) {
    const osc = ctx.createOscillator(); osc.type = type; osc.frequency.setValueAtTime(f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + a + d);
    const g = gain(0); env(g, t, a, p, d);
    osc.connect(g).connect(dest(o.pan, o.dest));
    osc.start(t); osc.stop(t + a + d + .05);
  }
  function hiss(t, type, f, a, p, d, o = {}) {
    const n = src(); const g = gain(0); env(g, t, a, p, d);
    n.connect(bq(type, f, o.q || 1)).connect(g).connect(dest(o.pan));
    n.start(t, Math.random() * 1.5); n.stop(t + a + d + .05);
  }
  function bell(f, t) {
    tone('sine', f, t, .003, .28, 2);
    tone('sine', f * 2.76, t, .003, .07, .7);
    tone('sine', f * 5.4, t, .003, .03, .3);
  }
  function curve() {
    const k = 80, n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (3 + k) * x * 20 * Math.PI / 180 / (Math.PI + k * Math.abs(x)); }
    return c;
  }
  const safe = fn => (...a) => { if (!ctx) return; try { fn(ctx.currentTime, ...a); } catch (e) { /* audio no disponible */ } };

  return {
    init,
    // Silencia todo al cambiar de app o pausar; se reanuda con el próximo toque
    suspend: () => { if (ctx && ctx.state === 'running') ctx.suspend().catch(() => {}); },
    resume: () => { if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    ambientStart: safe(() => {
      if (amb.length) return;
      const n = src(true); n.connect(bq('lowpass', 160)).connect(gain(.16)).connect(master); n.start();
      const f = src(true), fg = gain(.018), l = ctx.createOscillator(), lg = gain(.01);
      l.frequency.value = 9; l.connect(lg).connect(fg.gain);
      f.connect(bq('bandpass', 700, .7)).connect(fg).connect(master); f.start(); l.start();
      const h = ctx.createOscillator(); h.frequency.value = 60; h.connect(gain(.018)).connect(master); h.start();
      amb = [n, f, l, h];
    }),
    ambientStop: safe(() => { amb.forEach(x => { try { x.stop(); } catch (e) {} }); amb = []; }),
    lightOn: safe(() => {
      if (buzz) return;
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 120;
      o.connect(bq('bandpass', 240, 2)).connect(gain(.05)).connect(master); o.start(); buzz = o;
    }),
    lightOff: safe(() => { if (buzz) { try { buzz.stop(); } catch (e) {} buzz = null; } }),
    staticOn: safe(() => {
      if (stat) return;
      const n = src(true); n.connect(bq('highpass', 1500)).connect(gain(.035)).connect(master); n.start(); stat = n;
    }),
    staticOff: safe(() => { if (stat) { try { stat.stop(); } catch (e) {} stat = null; } }),
    steps: safe((t, v = .5, pan) => {
      for (let i = 0; i < 2; i++) {
        const tt = t + i * .42;
        tone('sine', 90, tt, .005, .5 * v, .25, { to: 40, pan });
        hiss(tt, 'lowpass', 400, .005, .35 * v, .15, { pan });
        tone('square', 160, tt + .02, .003, .05 * v, .08, { pan });
      }
    }),
    breath: safe((t, pan) => {
      hiss(t, 'bandpass', 600, .5, .14, .9, { q: .8, pan });
      hiss(t + 1.6, 'bandpass', 480, .4, .11, .8, { q: .8, pan });
    }),
    // Rallado: chirrido metálico de rallador
    scrape: safe((t, v = .5, pan) => {
      for (let i = 0; i < 3; i++) {
        const tt = t + i * .16;
        hiss(tt, 'bandpass', 3200 + i * 400, .02, .32 * v, .12, { q: 6, pan });
        tone('sawtooth', 1150 + i * 90, tt, .005, .03 * v, .1, { pan });
      }
    }),
    // Cebollín: susurro apenas audible
    whisper: safe((t, v = .5, pan) => {
      hiss(t, 'bandpass', 2300, .25, .09 * v, .5, { q: 2.5, pan });
      hiss(t + .55, 'bandpass', 1900, .2, .07 * v, .6, { q: 2.5, pan });
    }),
    door: safe(t => {
      hiss(t, 'lowpass', 1400, .004, .45, .28);
      tone('square', 70, t, .004, .15, .2, { to: 45 });
      hiss(t + .22, 'highpass', 3000, .002, .12, .05);
    }),
    bang: safe((t, pan) => {
      for (let i = 0; i < 3; i++) {
        const tt = t + i * .2;
        hiss(tt, 'lowpass', 500, .003, .7, .25, { pan });
        tone('sine', 60, tt, .003, .6, .3, { to: 30, pan });
      }
    }),
    flash: safe(t => {
      tone('sine', 700, t, .01, .08, .17, { to: 3200 });
      hiss(t + .18, 'highpass', 2500, .002, .5, .3);
      tone('square', 1900, t + .18, .001, .12, .04);
    }),
    blip: safe(t => hiss(t, 'highpass', 1800, .003, .2, .09)),
    // Cámara rota: chispazos eléctricos
    sparks: safe((t, v = 1) => {
      for (let i = 0; i < 6; i++) hiss(t + Math.random() * .45, 'highpass', 2500 + Math.random() * 3000, .002, .3 * v, .04 + Math.random() * .06);
      tone('sawtooth', 60, t, .01, .12 * v, .5, { to: 40 });
    }),
    // Reparando: golpe de trinquete
    ratchet: safe(t => {
      tone('square', 2100 + Math.random() * 300, t, .001, .05, .025);
      hiss(t, 'bandpass', 3500, .001, .12, .03, { q: 4 });
    }),
    // Señal de vuelta
    fixed: safe(t => {
      tone('square', 880, t, .005, .07, .1);
      tone('square', 1320, t + .11, .005, .07, .16);
    }),
    click: safe(t => tone('square', 1000, t, .002, .04, .04)),
    sting: safe(t => {
      tone('sawtooth', 92, t, .02, .2, 1.1);
      tone('sawtooth', 97.5, t, .02, .2, 1.1);
      hiss(t, 'bandpass', 300, .02, .25, .6, { q: 3 });
    }),
    powerDown: safe(t => {
      tone('sawtooth', 240, t, .01, .22, 1.6, { to: 25 });
      hiss(t, 'lowpass', 800, .01, .3, .5);
    }),
    scream: safe((t, pitch = 1) => {
      const ws = ctx.createWaveShaper(); ws.curve = curve();
      const g = gain(0);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.75, t + .03);
      g.gain.setValueAtTime(.75, t + 1.1); g.gain.exponentialRampToValueAtTime(.0001, t + 1.6);
      ws.connect(g).connect(master);
      [310, 415, 523, 640].map(f => f * pitch).forEach(f => {
        const o = ctx.createOscillator(); o.type = 'sawtooth';
        o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.6, t + .25); o.frequency.linearRampToValueAtTime(f * 1.2, t + 1.6);
        const l = ctx.createOscillator(); l.frequency.value = 25 + Math.random() * 15;
        const lg = gain(f * .15); l.connect(lg).connect(o.frequency);
        o.connect(gain(.25)).connect(ws);
        o.start(t); l.start(t); o.stop(t + 1.7); l.stop(t + 1.7);
      });
      const n = src(); n.connect(bq('bandpass', 1800, .7)).connect(gain(.8)).connect(ws); n.start(t); n.stop(t + 1.7);
    }),
    chime: safe(t => {
      for (let i = 0; i < 6; i++) bell(i % 2 ? 523 : 659, t + i * .6);
      [523, 659, 784, 1047].forEach((f, j) => tone('triangle', f, t + 3.8 + j * .13, .01, .16, .9));
    }),
    musicStart: safe(t => {
      if (mus) return;
      mus = gain(.12); mus.connect(master);
      const mel = [659, 784, 988, 880, 784, 659, 740, 587, 659, 0, 523, 587, 659, 784, 740, 587];
      for (let r = 0; r < 5; r++) mel.forEach((f, i) => {
        if (!f) return;
        const tt = t + (r * mel.length + i) * .3;
        tone('sine', f, tt, .003, .5, .5, { dest: mus });
        tone('sine', f * 2, tt, .003, .1, .25, { dest: mus });
      });
    }),
    musicStop: safe(() => { if (mus) { mus.disconnect(); mus = null; } }),
  };
})();
SFX.stopAll = () => { SFX.ambientStop(); SFX.lightOff(); SFX.staticOff(); SFX.musicStop(); };
