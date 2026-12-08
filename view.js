'use strict';
/* Turno Nocturno · Vista: pantallas, dibujado, sonido, vibración,
   pantalla completa y wake lock. Reacciona a los eventos de Game. */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const View = (() => {
  const gameEl = $('#game'), office = $('#office'), cams = $('#cams');
  const coarse = matchMedia('(pointer: coarse)');
  const ui = {};            // caché para no reescribir el HUD cada cuadro
  let glitch = 0;           // intensidad de la estática de cámara
  let last = performance.now(), staticAt = 0, ratchetAt = 0;

  /* ---------- Utilidades ---------- */
  function show(id) {
    $$('.screen').forEach(s => s.classList.toggle('on', s.id === id));
    gameEl.classList.toggle('playing', id === 'play');
    if (id !== 'play') gameEl.classList.remove('camsOpen', 'paused');
  }
  function restartAnim(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
  function haptic(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* sin vibración */ } }
  function camMsg(text) { const el = $('#cammsg'); el.textContent = text; restartAnim(el, 'show'); }
  function set(key, val, fn) { if (ui[key] !== val) { ui[key] = val; fn(val); } }

  /* ---------- Pantalla encendida (Wake Lock) ---------- */
  let wake = null;
  async function wakeOn() {
    if (wake || !('wakeLock' in navigator) || document.hidden) return;
    try { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); }
    catch (e) { wake = null; }
  }
  function wakeOff() { if (wake) { wake.release().catch(() => {}); wake = null; } }

  /* ---------- Pantalla completa (solo en táctiles, o con el botón) ---------- */
  const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement;
  const fsAvailable = () => !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  function enterFullscreen() {
    const d = document.documentElement, req = d.requestFullscreen || d.webkitRequestFullscreen;
    if (!req || fsEl()) return;
    try {
      const p = req.call(d, { navigationUI: 'hide' });
      const lock = () => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) { /* no soportado */ } };
      if (p && p.then) p.then(lock).catch(() => {}); else lock();
    } catch (e) { /* no soportado */ }
  }
  function toggleFullscreen() {
    if (fsEl()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else enterFullscreen();
  }
  const autoFullscreen = () => { if (coarse.matches) enterFullscreen(); };

  /* ---------- Flujo de pantallas ---------- */
  function goTitle() {
    Game.stop();
    SFX.stopAll();
    wakeOff();
    const c = $('#bCont'), n = Game.night;
    c.classList.toggle('hidden', n <= 1);
    c.textContent = `Continuar noche ${n}`;
    $$('.dbtn').forEach(b => {
      const on = b.dataset.diff === Game.diff;
      b.classList.toggle('sel', on);
      b.setAttribute('aria-checked', on);
    });
    $('#bFull').classList.toggle('hidden', !fsAvailable());
    show('title');
  }

  function goIntro(n) {
    $('#introTitle').textContent = `Noche ${n} · ${DIFFS[Game.diff].label}`;
    const box = $('#introMsg');
    box.textContent = '';
    Game.introText(n).forEach(t => { const p = document.createElement('span'); p.textContent = t; box.appendChild(p); });
    $('#bBegin').dataset.night = n;
    show('intro');
    $('#intro .center').scrollTop = 0;
    $('#bBegin').focus({ preventScroll: true });
  }

  function goHelp() {
    show('help');
    $('#guide').scrollTop = 0;
    $('#bHelpBack').focus({ preventScroll: true });
  }

  function showVictory() {
    const E = ENDINGS[Game.S.diff];
    $('#winTitle').textContent = E.title;
    const body = $('#winBody');
    body.textContent = '';
    E.body.forEach(t => { const p = document.createElement('p'); p.textContent = t; body.appendChild(p); });
    $('#winEnding').textContent = E.ending;
    show('win');
    $('#win .story').scrollTop = 0;
    $('#bWinMenu').focus({ preventScroll: true });
  }

  /* ---------- Sonido de movimiento por personaje ---------- */
  function moveSound(e, vol, pan) {
    if (e.id === 'rallado') SFX.scrape(vol, pan);
    else if (e.id === 'cebollin') SFX.whisper(vol, pan);
    else SFX.steps(vol, pan);
  }

  /* ---------- Reacciones a los eventos del juego ---------- */
  function closeCamsView() { cams.classList.remove('open'); gameEl.classList.remove('camsOpen'); }

  Game.on('nightStart', () => {
    Object.keys(ui).forEach(k => delete ui[k]);
    closeCamsView();
    office.className = '';
    $('#pauseOv').classList.add('hidden');
    SFX.stopAll();
    SFX.ambientStart();
    renderFeed();
    show('play');
    wakeOn();
    last = performance.now();
  });

  Game.on('door', () => { SFX.door(); haptic(15); });

  Game.on('light', ({ side }) => {
    if (side) { SFX.lightOn(); haptic(8); } else SFX.lightOff();
  });

  Game.on('cams', ({ open }) => {
    if (open) {
      SFX.blip(); SFX.staticOn();
      glitch = .3;
      renderFeed();
      cams.classList.add('open');
    } else {
      SFX.staticOff(); SFX.click();
      cams.classList.remove('open');
    }
    gameEl.classList.toggle('camsOpen', open);
    haptic(10);
  });

  Game.on('camSelect', () => { glitch = .35; SFX.blip(); renderFeed(); haptic(8); });

  Game.on('flash', ({ hit, msg }) => {
    SFX.flash();
    haptic(25);
    restartAnim($('#flashfx'), 'go');
    restartAnim($('#fNum'), 'pop');
    camMsg(msg);
    if (hit) {
      glitch = .7;
      setTimeout(() => { if (Game.S && Game.S.running) { renderFeed(); SFX.steps(.25); } }, 220);
    }
  });

  Game.on('notice', ({ msg }) => { camMsg(msg); SFX.blip(); haptic(10); });

  Game.on('camBroken', ({ cam }) => {
    const S = Game.S;
    const watching = S.cams && S.cam === cam;
    SFX.sparks(watching ? 1 : .35);
    if (watching) { glitch = 1; camMsg(`¡Se cortó la señal de CAM ${cam}!`); haptic([20, 30, 20]); renderFeed(); }
  });

  Game.on('camFixed', ({ cam }) => {
    SFX.fixed();
    haptic([15, 40, 15]);
    glitch = .5;
    camMsg(`CAM ${cam} reparada`);
    renderFeed();
  });

  Game.on('repair', ({ on }) => {
    $('#bRepair').classList.toggle('on', on);
    $('#bRepairRail').classList.toggle('on', on);
    if (on) haptic(10);
  });

  Game.on('move', ({ e, from, to, door, side }) => {
    const S = Game.S;
    if (door) {
      const pan = side === 'L' ? -.85 : .85;
      if (e.id === 'bigotes') SFX.breath(pan); else moveSound(e, .9, pan);
    } else {
      moveSound(e, .2 + (e.pos / Game.doorIdx(e)) * .6, e.c.pan);
    }
    if (S.cams && (S.cam === from || S.cam === to)) { glitch = 1; SFX.blip(); }
    if (S.cams) renderFeed();
  });

  Game.on('bang', ({ e, side }) => {
    SFX.bang(side === 'L' ? -.8 : .8);
    haptic([40, 20, 40]);
    restartAnim(office, 'shake');
    setTimeout(() => { if (Game.S && Game.S.running) moveSound(e, .25, e.c.pan); }, 900);
    if (Game.S.cams) renderFeed();
  });

  Game.on('powerOut', ({ hadDoor }) => {
    closeCamsView();
    SFX.stopAll();
    if (hadDoor) SFX.door();
    SFX.powerDown();
    haptic([100, 60, 100]);
  });

  Game.on('outPhase', p => { if (p === 1) SFX.musicStart(); else SFX.musicStop(); });

  Game.on('death', d => {
    closeCamsView();
    SFX.stopAll();
    SFX.scream(CHARS[d.killer].pitch);
    haptic([200, 50, 300, 50, 400]);
    wakeOff();
    $$('#jump .face').forEach(f => f.classList.toggle('hidden', f.dataset.who !== d.killer));
    show('jump');
    setTimeout(() => {
      $('#overTitle').textContent = `${CHARS[d.killer].name} te atrapó`;
      $('#overStory').textContent = d.story;
      $('#overText').textContent = `Noche ${d.night} · ${d.diffLabel} · ${d.time}`;
      $('#bRetry').textContent = `Reintentar noche ${d.night}`;
      $('#bRetry').dataset.night = d.night;
      show('over');
      $('#over .center').scrollTop = 0;
      $('#bRetry').focus({ preventScroll: true });
    }, 1700);
  });

  Game.on('win', d => {
    closeCamsView();
    SFX.stopAll();
    SFX.chime();
    haptic([30, 80, 30, 80, 30]);
    wakeOff();
    $('#sixText').textContent = d.last
      ? '¡Sobreviviste la tercera noche!'
      : `Sobreviviste la noche ${d.night}. Vuelven al escenario… por ahora.`;
    const next = $('#bNext');
    next.textContent = d.last ? 'Ver el final' : `Comenzar noche ${d.night + 1}`;
    next.dataset.next = d.last ? 'final' : d.night + 1;
    next.classList.remove('ready');
    show('six');
    restartAnim($('#roll'), 'go');
    setTimeout(() => { next.classList.add('ready'); next.focus({ preventScroll: true }); }, 3200);
  });

  Game.on('pause', p => {
    $('#pauseOv').classList.toggle('hidden', !p);
    gameEl.classList.toggle('paused', p);
    if (p) { SFX.suspend(); wakeOff(); $('#bResume').focus({ preventScroll: true }); }
    else { SFX.resume(); wakeOn(); last = performance.now(); }
  });

  /* ---------- Dibujado por cuadro ---------- */
  function render() {
    const S = Game.S;
    office.classList.toggle('dL', S.doorL);
    office.classList.toggle('dR', S.doorR);
    office.classList.toggle('lL', S.light === 'L');
    office.classList.toggle('lR', S.light === 'R');
    office.classList.toggle('out', S.out);
    office.classList.toggle('eyes', S.out && S.outPhase === 1);

    // Quién se ve en cada puerta con la luz encendida
    $$('#office .en').forEach(el => el.classList.remove('vis'));
    for (const e of S.ens) {
      if (!Game.atDoor(e) || S.light !== e.side || S[`door${e.side}`]) continue;
      const el = document.getElementById(`en${e.side}-${e.id}`);
      if (el) el.classList.add('vis');
      if (!e.seen) { e.seen = true; SFX.sting(); haptic(30); }
    }

    // Botones y bordes de las franjas laterales (se ven aunque el dedo tape el botón)
    for (const side of ['L', 'R']) {
      const door = S[`door${side}`], light = S.light === side;
      $(`#bDoor${side}`).classList.toggle('on', door);
      $(`#bLight${side}`).classList.toggle('on', light);
      const rail = $(`#rail${side}`);
      rail.classList.toggle('door-on', door);
      rail.classList.toggle('light-on', light);
    }
    set('lock', `${S.out}|${S.cams}`, () => {
      ['#bDoorL', '#bDoorR', '#bLightL', '#bLightR'].forEach(s => { $(s).disabled = S.out || S.cams; });
      $('#bCams').disabled = S.out;
    });

    set('time', Game.timeLabel(), v => { $('#hTime').textContent = v; });
    set('night', `Noche ${S.night} · ${S.D.label}`, v => { $('#hNight').textContent = v; });
    set('power', Math.ceil(S.power), v => {
      const p = $('#hPower');
      p.textContent = v + '%';
      p.classList.toggle('warn', v <= 30 && v > 15);
      p.classList.toggle('low', v <= 15);
    });
    set('use', Game.usage(), u => {
      const col = u <= 2 ? '#56d36f' : u === 3 ? '#f2c14e' : '#ff5b4a';
      $('#hUse').innerHTML = Array.from({ length: u }, () => `<i style="background:${col}"></i>`).join('');
    });
    // Cámaras rotas: mapa, «SIN SEÑAL» y botones de reparar
    const broken = S.cams && Game.isBroken(S.cam);
    set('broken', Object.keys(S.broken).sort().join(','), list => {
      const ids = list ? list.split(',') : [];
      $$('.cbtn').forEach(b => b.classList.toggle('broken', ids.includes(b.dataset.cam)));
    });
    set('nosig', broken ? S.cam : 0, cam => {
      $('#nosignal').classList.toggle('hidden', !cam);
      if (cam) $('#nsCam').textContent = `CAM ${cam} · ${CAM_NAMES[cam]}`;
    });
    if (broken) {
      const pct = Math.round(S.broken[S.cam] * 100);
      set('nsPct', pct, p => {
        $('#nsFill').style.width = p + '%';
        $('#rFill').style.width = p + '%';
        $('#nsHint').textContent = S.repairing ? `Reparando… ${p}%` : 'Mantén presionado «Reparar»';
      });
    }
    set('repairOk', `${broken}|${S.out}|${S.repairing}`, () => {
      $('#bRepair').disabled = !broken || S.out;
      $('#bRepairRail').disabled = !broken || S.out;
      if (!broken) $('#rFill').style.width = '0%';
      delete ui.nsPct;
    });

    set('flash', `${S.flashes}|${S.cams}|${S.out}`, () => {
      const f = S.flashes;
      $('#hFlash').innerHTML = Array.from({ length: FLASHES }, (_, i) => `<i class="${i < f ? '' : 'used'}"></i>`).join('') + 'Flashes';
      $('#flashLeft').textContent = f ? `${f} restante${f > 1 ? 's' : ''}` : 'Sin flashes';
      $('#fNum').textContent = f;
      $('#bFlash').disabled = f <= 0;
      $('#bFlashRail').disabled = f <= 0 || !S.cams || S.out;
    });
  }

  function renderFeed() {
    const S = Game.S;
    if (!S) return;
    const r = ROOMS[S.cam];
    let en = '';
    if (!S.out && !Game.isBroken(S.cam)) {
      for (const e of S.ens) {
        if (Game.atDoor(e) || Game.camOf(e) !== S.cam) continue;
        const [x, y, w] = r.spots[e.id];
        const box = `x="${x}" y="${y}" width="${w}" height="${w * 1.6}"`;
        en += e.c.shadow
          ? `<use href="#cebollin" ${box} opacity=".13"/><use href="#cebollinEyes" ${box}/>`
          : `<use href="#${e.id}" ${box}/>`;
      }
    }
    $('#feed').innerHTML = `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">${r.back}${en}${r.front}<rect width="1600" height="900" fill="url(#camVig)"/></svg>`;
    $('#camId').textContent = 'CAM ' + S.cam;
    $('#camName').textContent = CAM_NAMES[S.cam];
    $$('.cbtn').forEach(b => b.classList.toggle('sel', +b.dataset.cam === S.cam));
  }

  /* Estática de TV a baja resolución, limitada a ~15 cuadros por segundo */
  const camStatic = $('#static'), overStatic = $('#overStatic');
  const stImg = camStatic.getContext('2d').createImageData(160, 90);
  function drawStatic(canvas) {
    const d = stImg.data;
    for (let i = 0; i < d.length; i += 4) { const v = Math.random() * 255 | 0; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; }
    canvas.getContext('2d').putImageData(stImg, 0, 0);
  }

  function frame(now) {
    requestAnimationFrame(frame); // primero: un error en render no congela el juego
    // La marca del cuadro puede ser apenas anterior a performance.now(): nunca dt negativo
    const dt = Math.max(0, Math.min(.1, (now - last) / 1000));
    last = now;
    const S = Game.S;
    if (S && S.running && !S.paused) {
      Game.tick(dt);
      glitch = Math.max(0, glitch - dt);
      if (S.running) render();
      if (S.repairing && now - ratchetAt > 230) { ratchetAt = now; SFX.ratchet(); }
    }
    if (now - staticAt > 66) {
      staticAt = now;
      if (S && S.cams) {
        drawStatic(camStatic);
        camStatic.style.opacity = Game.isBroken(S.cam) ? '.92' : (.12 + glitch * .85).toFixed(2);
      }
      if ($('#over').classList.contains('on')) drawStatic(overStatic);
    }
  }

  function start() {
    goTitle();
    requestAnimationFrame(frame);
  }

  return { goTitle, goIntro, goHelp, showVictory, toggleFullscreen, autoFullscreen, coarse, start };
})();
