'use strict';
/* Turno Nocturno · Lógica: estado, enemigos, energía y reloj.
   No toca el DOM ni el audio: avisa lo que pasa con Game.on(evento, fn).
   Eventos: nightStart, door, light, cams, camSelect, flash, notice, move, bang,
            camBroken, camFixed, repair, powerOut, outPhase, death, win, pause */

const Game = (() => {
  const L = {};
  const on = (ev, fn) => { (L[ev] = L[ev] || []).push(fn); };
  const emit = (ev, d) => (L[ev] || []).forEach(fn => fn(d));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const rint = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

  const doorIdx = e => e.route.length;     // posición "en la puerta"
  const camOf = e => e.route[e.pos];       // cámara actual (undefined si está en la puerta)
  const isBroken = cam => !!S && S.broken[cam] !== undefined;
  const atDoor = e => e.pos === doorIdx(e);

  let S = null;            // estado de la noche en curso
  let diff = 'facil';      // dificultad elegida (solo en memoria)
  let night = 1;           // progreso (solo en memoria)
  let lastDefeat = -1;

  const live = () => !!(S && S.running && !S.paused);

  /* ---------- Noches ---------- */
  function setDiff(d) {
    if (d !== diff) night = 1;   // cambiar de dificultad reinicia el progreso
    diff = d;
  }

  function introText(n) {
    const D = DIFFS[diff];
    const parts = [NIGHT_MSG[n - 1]];
    for (const id of Object.keys(CHARS)) {
      const ai = D.ai[id];
      if (ai[n - 1] > 0 && (n === 1 || ai[n - 2] === 0)) parts.push(CHARS[id].intro);
    }
    if (D.fromStage[n - 1]) parts.push(STAGE_NOTE);
    if (n === 1) parts.push(BREAK_NOTE);
    if (diff === 'dificil' && n === 1) parts.push(HARD_NOTE);
    return parts;
  }

  function startNight(n) {
    night = n;
    const D = DIFFS[diff], i = n - 1;
    S = {
      night: n, diff, D, i, t: 0, power: 100,
      doorL: false, doorR: false, light: null, cams: false, cam: 6, flashes: FLASHES,
      ens: Object.keys(CHARS)
        .map(id => ({
          id, c: CHARS[id], ai: D.ai[id][i], pos: 0, side: null, move: D.move[i] * CHARS[id].moveMul, atk: 0, seen: false,
          route: D.fromStage[i] ? CHARS[id].stageRoute : CHARS[id].route,
        }))
        .filter(e => e.ai > 0),
      broken: {},          // cámara -> progreso de reparación (0..1)
      repairing: false,    // el jugador mantiene «Reparar»
      out: false, outPhase: 0, outT: 0, running: true, paused: false, over: false,
    };
    emit('nightStart', S);
  }

  function stop() { if (S) S.running = false; }

  function pause() {
    if (!S || !S.running || S.paused) return;
    S.paused = true;
    if (S.light) { S.light = null; emit('light', { side: null }); }
    setRepair(false);
    emit('pause', true);
  }

  function resume() {
    if (!S || !S.running || !S.paused) return;
    S.paused = false;
    emit('pause', false);
  }

  /* ---------- Acciones del jugador ---------- */
  function toggleDoor(side) {
    if (!live() || S.out || S.cams) return;
    const k = 'door' + side;
    S[k] = !S[k];
    emit('door', { side, closed: S[k] });
  }

  function setLight(side) {
    if (!live() || S.out || (side && S.cams) || S.light === side) return;
    S.light = side;
    emit('light', { side });
  }
  const toggleLight = side => { if (S) setLight(S.light === side ? null : side); };

  function toggleCams() {
    if (!live() || S.out) return;
    S.cams = !S.cams;
    if (S.cams && S.light) { S.light = null; emit('light', { side: null }); }
    if (!S.cams) setRepair(false);
    emit('cams', { open: S.cams });
  }

  function selectCam(id) {
    if (!live() || !S.cams || S.cam === id || !CAM_NAMES[id]) return;
    S.cam = id;
    setRepair(false);
    emit('camSelect', { cam: id });
  }

  /* Reparar: solo avanza mientras se mantiene presionado mirando la cámara rota */
  function setRepair(on) {
    if (!S) return;
    on = !!on && live() && S.cams && !S.out && isBroken(S.cam);
    if (S.repairing === on) return;
    S.repairing = on;
    emit('repair', { on });
  }
  const CAM_ORDER = [1, 2, 3, 4, 5, 6, 7];
  function stepCam(dir) {
    if (!S) return;
    const i = CAM_ORDER.indexOf(S.cam);
    selectCam(CAM_ORDER[(i + dir + CAM_ORDER.length) % CAM_ORDER.length]);
  }

  function flash() {
    if (!live() || !S.cams || S.out || S.flashes <= 0) return;
    if (isBroken(S.cam)) { emit('notice', { msg: 'La cámara está rota: repárala antes de usar el flash' }); return; }
    S.flashes--;
    const here = S.ens.filter(e => !atDoor(e) && camOf(e) === S.cam);
    if (!here.length) { emit('flash', { hit: false, msg: 'El flash no encontró nada…' }); return; }
    const [lo, hi] = S.D.flashBack;
    const msgs = here.map(e => {
      if (e.pos === 0) return `${e.c.name} ya está al inicio de su recorrido: no puede retroceder más`;
      const k = Math.min(e.pos, rint(lo, hi));
      e.pos -= k;
      e.move = S.D.move[S.i] * e.c.moveMul;
      return `¡${e.c.name} retrocedió ${k} cámara${k > 1 ? 's' : ''} (a CAM ${camOf(e)})!`;
    });
    emit('flash', { hit: true, msg: msgs.join(' · ') });
  }

  /* ---------- Enemigos ---------- */
  function updateEnemy(e, dt) {
    const D = S.D;
    if (!atDoor(e)) {
      e.move -= dt;
      if (e.move > 0) return;
      e.move = D.move[S.i] * e.c.moveMul * rnd(1 - D.jitter, 1 + D.jitter);
      const hour = Math.floor(S.t / HOUR);
      let chance = (e.ai + hour * D.bonus[S.i]) / 20;
      if (S.cams && S.cam === camOf(e) && !isBroken(S.cam)) chance *= .5;   // le cuesta moverse si lo miras
      if (Math.random() < chance) advance(e);
    } else {
      e.atk -= dt;
      if (e.atk <= 0) resolveAttack(e);
    }
  }

  function advance(e) {
    const from = camOf(e);
    e.pos++;
    if (atDoor(e)) {
      e.side = e.c.side || (Math.random() < .5 ? 'L' : 'R');
      const [lo, hi] = S.D.attack[S.i];
      e.atk = Math.max(1.8, rnd(lo, hi) * e.c.atkMul);
      e.seen = false;
    }
    emit('move', { e, from, to: atDoor(e) ? null : camOf(e), door: atDoor(e), side: e.side });
    if (!atDoor(e)) maybeBreak(e, camOf(e));
  }

  /* A veces rompen la cámara a la que llegan: desde ahí solo se ve estática */
  function maybeBreak(e, cam) {
    const B = S.D.camBreak;
    if (isBroken(cam) || Object.keys(S.broken).length >= B.max) return;
    if (Math.random() >= B.chance[S.i] * e.c.breakMul) return;
    S.broken[cam] = 0;
    if (S.cam === cam) setRepair(false);
    emit('camBroken', { cam, by: e });
  }

  function resolveAttack(e) {
    const closed = e.side === 'L' ? S.doorL : S.doorR;
    if (!closed) { death(e.id, 'door'); return; }
    const side = e.side;
    const [lo, hi] = S.D.retreat;
    e.pos = Math.max(0, doorIdx(e) - rint(lo, hi));
    e.side = null;
    e.move = S.D.move[S.i] * e.c.moveMul;
    emit('bang', { e, side });
  }

  /* ---------- Reloj y energía ---------- */
  const usage = () => 1 + (S.doorL ? 1 : 0) + (S.doorR ? 1 : 0) + (S.light ? 1 : 0) + (S.cams ? 1 : 0) + (S.repairing ? 1 : 0);

  function tick(dt) {
    if (!live()) return;
    S.t += dt;
    if (S.t >= 6 * HOUR) { win(); return; }
    if (!S.out) {
      S.power -= .11 * usage() * S.D.drain[S.i] * dt;
      if (S.power <= 0) { S.power = 0; powerOut(); return; }
      if (S.repairing) {
        if (!isBroken(S.cam)) setRepair(false);
        else {
          S.broken[S.cam] += dt / S.D.camBreak.repair;
          if (S.broken[S.cam] >= 1) {
            delete S.broken[S.cam];
            setRepair(false);
            emit('camFixed', { cam: S.cam });
          }
        }
      }
      for (const e of S.ens) { updateEnemy(e, dt); if (!S.running) return; }
    } else {
      S.outT -= dt;
      if (S.outT > 0) return;
      if (S.outPhase === 0) { S.outPhase = 1; S.outT = 6 + Math.random() * 7; emit('outPhase', 1); }
      else if (S.outPhase === 1) { S.outPhase = 2; S.outT = 1.2 + Math.random() * 1.5; emit('outPhase', 2); }
      else death('bigotes', 'power');
    }
  }

  function powerOut() {
    const hadDoor = S.doorL || S.doorR;
    setRepair(false);
    S.out = true; S.outPhase = 0; S.outT = 3 + Math.random() * 5;
    S.doorL = S.doorR = false; S.light = null; S.cams = false;
    emit('powerOut', { hadDoor });
  }

  const timeLabel = () => {
    const h = Math.max(0, Math.min(5, Math.floor(S.t / HOUR)));
    return (h === 0 ? 12 : h) + ' AM';
  };

  /* ---------- Finales ---------- */
  function pickDefeat(ctx) {
    const pool = DEFEATS.map((d, i) => ({ d, i })).filter(({ d, i }) => d.when(ctx) && i !== lastDefeat);
    let r = Math.random() * pool.reduce((s, p) => s + p.d.w, 0);
    const pick = pool.find(p => (r -= p.d.w) < 0) || pool[pool.length - 1];
    lastDefeat = pick.i;
    return pick.d.text.replaceAll('{k}', CHARS[ctx.killer].name);
  }

  function death(killer, cause) {
    if (S.over) return;
    const doorIds = S.ens.filter(atDoor).map(e => e.id);
    const ctx = {
      killer, powerOut: cause === 'power', cams: S.cams, flashes: S.flashes,
      hour: Math.floor(S.t / HOUR), all3: S.ens.length === 3,
      together: doorIds.includes('cebollin') && doorIds.includes('rallado'),
    };
    S.over = true; S.running = false; S.cams = false; S.light = null;
    emit('death', { killer, story: pickDefeat(ctx), night: S.night, diffLabel: S.D.label, time: timeLabel() });
  }

  function win() {
    S.running = false; S.cams = false; S.light = null;
    if (S.night === 3) night = 1;
    emit('win', { night: S.night, diff: S.diff, last: S.night === 3 });
  }

  return {
    on, setDiff, introText, startNight, stop, pause, resume, tick,
    toggleDoor, setLight, toggleLight, toggleCams, selectCam, stepCam, flash, setRepair,
    usage, timeLabel, doorIdx, camOf, atDoor, isBroken,
    get S() { return S; }, get diff() { return diff; }, get night() { return night; },
  };
})();
