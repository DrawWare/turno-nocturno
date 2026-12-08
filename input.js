'use strict';
/* Turno Nocturno · Entrada: teclado, mouse y toque llaman a las mismas acciones de Game.
   - Botones del juego: pointerdown (sin el retardo del click), varios dedos a la vez.
   - Luz: con el dedo se mantiene presionada; con mouse o Q/E se alterna.
   - Deslizar: arriba abre cámaras, abajo las cierra, izquierda/derecha cambia de cámara.
   - Reparar: se mantiene presionado (dedo, mouse o tecla R). */

(() => {
  /* ---------- Menús: click (es el gesto que habilita audio y pantalla completa) ---------- */
  const click = (sel, fn) => $(sel).addEventListener('click', ev => { SFX.init(); fn(ev); });

  click('#bStart', () => { SFX.click(); View.autoFullscreen(); Game.setDiff(Game.diff); View.goIntro(1); });
  click('#bCont', () => { SFX.click(); View.autoFullscreen(); View.goIntro(Game.night); });
  click('#bBegin', ev => { View.autoFullscreen(); Game.startNight(+ev.currentTarget.dataset.night || 1); });
  click('#bRetry', ev => { View.autoFullscreen(); Game.startNight(+ev.currentTarget.dataset.night || 1); });
  click('#bHelp', () => { SFX.click(); View.goHelp(); });
  click('#bHelpBack', () => { SFX.click(); View.goTitle(); });
  click('#bMenu', () => View.goTitle());
  click('#bWinMenu', () => View.goTitle());
  click('#bNext', ev => {
    const next = ev.currentTarget.dataset.next;
    if (next === 'final') View.showVictory(); else View.goIntro(+next);
  });
  click('#bResume', () => { View.autoFullscreen(); Game.resume(); });
  click('#bPauseMenu', () => View.goTitle());
  click('#bFull', () => View.toggleFullscreen());
  $$('.dbtn').forEach(b => b.addEventListener('click', () => {
    SFX.init(); SFX.click();
    Game.setDiff(b.dataset.diff);
    View.goTitle();
  }));

  /* ---------- Botones del juego: pointerdown inmediato + estado "presionado" ---------- */
  function press(el, fn) {
    el.addEventListener('pointerdown', ev => {
      if (ev.button > 0) return;
      ev.preventDefault();
      SFX.init();
      try { el.setPointerCapture(ev.pointerId); } catch (e) { /* sin captura */ }
      el.classList.add('pressed');
      fn(ev);
    });
    const up = () => el.classList.remove('pressed');
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, up));
  }

  press($('#bDoorL'), () => Game.toggleDoor('L'));
  press($('#bDoorR'), () => Game.toggleDoor('R'));
  press($('#bCams'), () => Game.toggleCams());
  press($('#bFlash'), () => Game.flash());
  press($('#bFlashRail'), () => Game.flash());
  press($('#bPause'), () => Game.pause());
  $$('.cbtn').forEach(b => press(b, () => Game.selectCam(+b.dataset.cam)));

  /* Luz: cada lado recuerda su propio dedo (multitouch real) */
  const holds = { L: null, R: null };
  for (const side of ['L', 'R']) {
    const el = $(`#bLight${side}`);
    press(el, ev => {
      if (ev.pointerType === 'mouse') { Game.toggleLight(side); return; }
      holds[side] = ev.pointerId;
      Game.setLight(side);
    });
    const release = ev => {
      if (holds[side] !== ev.pointerId) return;
      holds[side] = null;
      if (Game.S && Game.S.light === side) Game.setLight(null);
    };
    // pointercancel / lostpointercapture: notificación, dedo que se sale, etc. La luz nunca queda trabada.
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, release));
  }

  /* Reparar: se mantiene presionado con dedo, mouse o tecla R; al soltar se detiene */
  for (const id of ['#bRepair', '#bRepairRail']) {
    const el = $(id);
    let holder = null;
    press(el, ev => { holder = ev.pointerId; Game.setRepair(true); });
    const release = ev => {
      if (holder !== ev.pointerId) return;
      holder = null;
      Game.setRepair(false);
    };
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(t => el.addEventListener(t, release));
  }

  /* ---------- Deslizamientos sobre la escena (solo toque) ---------- */
  const play = $('#play');
  const swipes = new Map();
  play.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'mouse' || ev.target.closest('button')) return;
    const r = $('#stage').getBoundingClientRect();
    // Un toque que empieza pegado al borde inferior no abre cámaras: ahí vive el gesto del sistema
    const nearEdge = window.innerHeight - ev.clientY < 56 || ev.clientY - r.top > r.height * .86;
    swipes.set(ev.pointerId, { x: ev.clientX, y: ev.clientY, t: performance.now(), nearEdge });
  });
  play.addEventListener('pointerup', ev => {
    const s = swipes.get(ev.pointerId);
    swipes.delete(ev.pointerId);
    const S = Game.S;
    if (!s || !S || !S.running || S.paused) return;
    const dx = ev.clientX - s.x, dy = ev.clientY - s.y;
    if (performance.now() - s.t > 700 || Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
    if (Math.abs(dx) > Math.abs(dy)) { if (S.cams) Game.stepCam(dx < 0 ? 1 : -1); }
    else if (dy < 0 && !S.cams && !s.nearEdge) Game.toggleCams();
    else if (dy > 0 && S.cams) Game.toggleCams();
  });
  play.addEventListener('pointercancel', ev => swipes.delete(ev.pointerId));

  /* ---------- Teclado ---------- */
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape' && $('#help').classList.contains('on')) { View.goTitle(); return; }
    const S = Game.S;
    if (ev.repeat || !S || !S.running) return;
    const k = ev.key.toLowerCase();
    if (k === 'p' || k === 'escape') { if (S.paused) Game.resume(); else Game.pause(); return; }
    if (S.paused) return;
    if (k === ' ') { ev.preventDefault(); Game.toggleCams(); return; }
    if (S.cams) {
      if (k === 'r') Game.setRepair(true);
      else if (k >= '1' && k <= '7') Game.selectCam(+k);
      else if (k === 'f') Game.flash();
      else if (k === 'arrowright') Game.stepCam(1);
      else if (k === 'arrowleft') Game.stepCam(-1);
    } else {
      if (k === 'a') Game.toggleDoor('L');
      else if (k === 'd') Game.toggleDoor('R');
      else if (k === 'q') Game.toggleLight('L');
      else if (k === 'e') Game.toggleLight('R');
    }
  });
  // Evita que el espacio "presione" el botón con foco además de alternar cámaras
  document.addEventListener('keyup', ev => {
    if (ev.key === ' ' && Game.S && Game.S.running) ev.preventDefault();
    if (ev.key.toLowerCase() === 'r') Game.setRepair(false);
  });
  window.addEventListener('blur', () => Game.setRepair(false));

  /* ---------- Gestos del navegador y del sistema ---------- */
  $('#game').addEventListener('contextmenu', ev => ev.preventDefault());

  // Al cambiar de app o bloquear: pausa y silencio
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { Game.pause(); SFX.suspend(); }
  });
  // Al girar a vertical en un teléfono: pausa (se muestra el aviso de girar)
  const portrait = matchMedia('(orientation: portrait)');
  const onOrient = () => { if (portrait.matches && View.coarse.matches) Game.pause(); };
  if (portrait.addEventListener) portrait.addEventListener('change', onOrient);
  else if (portrait.addListener) portrait.addListener(onOrient);

  View.start();
})();
