// Touch controls for a tablet held sideways: a stick under the left thumb, big buttons under the right thumb,
// and a finger dragging on the right half to look around. Shown on touch screens only (a first touch is enough);
// keyboard and mouse stay exactly as they were.
(() => {
  const { $ } = HUD, P = G.player, R = 62;   // R: how far the stick goes, in pixels
  const on = v => { G.touch = v; document.body.classList.toggle('touch', v); };
  on(matchMedia('(pointer: coarse)').matches);
  addEventListener('pointerdown', e => on(e.pointerType !== 'mouse'), true);

  // No page zoom, scroll, pull-to-refresh or long-press menu while playing (iPad Safari ignores the viewport tag).
  document.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
  document.addEventListener('gesturestart', e => e.preventDefault());

  // --- The stick: it appears where the left thumb lands, and works like the arrows (forward and turn).
  const pad = $('pad'), stick = $('stick'), knob = stick.firstElementChild;
  let stickId = null, lookId = null, sx = 0, sy = 0, lx = 0, ly = 0;
  G.release = () => { rest(); lookId = null; };
  function rest() { stickId = null; G.stick.f = G.stick.t = 0; stick.classList.remove('held'); stick.style.cssText = knob.style.cssText = ''; }
  function aim(e) {
    const dx = e.clientX - sx, dy = e.clientY - sy, d = Math.hypot(dx, dy), k = d > R ? R / d : 1;
    knob.style.transform = `translate(${dx * k}px,${dy * k}px)`;
    const x = dx * k / R, y = dy * k / R, dead = d < R * 0.18;
    G.stick.f = dead ? 0 : -y; G.stick.t = dead ? 0 : -x * Math.abs(x);   // gentle turns near the middle
  }
  pad.addEventListener('pointerdown', e => {
    if (G.mode !== 'play' || e.pointerType === 'mouse') return;
    pad.setPointerCapture(e.pointerId);
    if (e.clientX < innerWidth * 0.45 && stickId === null) {
      stickId = e.pointerId; sx = Math.max(R + 12, e.clientX); sy = Math.min(innerHeight - R - 12, Math.max(R + 12, e.clientY));
      stick.classList.add('held'); stick.style.left = sx - R + 'px'; stick.style.top = sy - R + 'px'; stick.style.bottom = 'auto'; aim(e);
    } else if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
  });
  pad.addEventListener('pointermove', e => {
    if (G.mode !== 'play') return;
    if (e.pointerId === stickId) aim(e);
    else if (e.pointerId === lookId) {
      P.yaw -= (e.clientX - lx) * 0.006; P.pitch = Math.max(-0.5, Math.min(1.1, P.pitch + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    }
  });
  const lift = e => { if (e.pointerId === stickId) rest(); if (e.pointerId === lookId) lookId = null; };
  pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
  // No click or mouse events after a touch on the controls: the screen a button opens must not get the tap.
  $('touch').addEventListener('touchstart', e => e.preventDefault(), { passive: false });

  // --- Buttons act when the finger lands, not when it lifts; several can be held with the stick.
  function button(id, icon, down, up) {
    const b = $(id); b.innerHTML = HUD.I[icon];
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (G.mode === 'play') down(); });
    const off = () => { b.classList.remove('on'); if (up) up(); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
  }
  button('t-fire', 'gun', () => G.shoot());
  button('t-hand', 'hand', () => G.act());
  button('t-jump', 'jump', () => G.keys.add('Space'), () => G.keys.delete('Space'));
  button('t-view', 'eye', () => { G.firstPerson = !G.firstPerson; });
  button('t-pause', 'pause', () => G.pause());
  $('turn').innerHTML = HUD.I.turn;

  // Full screen when the game starts (no address bar coming and going), held sideways where allowed.
  // ponytail: untested on a real iPad (older Safari has only the webkit name); the children try it first.
  const full = () => {
    if (!G.touch || document.fullscreenElement || document.webkitFullscreenElement) return;
    const el = document.documentElement, go = el.requestFullscreen || el.webkitRequestFullscreen;
    try { const r = go && go.call(el, { navigationUI: 'hide' }); if (r && r.then) r.then(() => screen.orientation.lock('landscape')).catch(() => {}); } catch { /* not allowed here */ }
  };
  ['play', 'yes', 'resume', 'next'].forEach(id => $(id).addEventListener('click', full));
  // Turned upright, the game waits under a "turn the tablet" picture.
  matchMedia('(orientation: portrait)').addEventListener('change', e => { if (e.matches && G.touch) G.pause(); });
})();
