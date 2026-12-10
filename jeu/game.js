// The game itself: input, camera, hero, boat, fights, prison, day and night, saving.
const G = (() => {
  const A = Actors, { wrap, dist, angleTo } = A, { $, I, key } = HUD;
  const FAST = location.search.includes('vite');     // test mode: short days, free items, never saved
  const SAVE = 'pirates-dix-iles-1';
  if (FAST) RULES.DAY = 8;

  const G = {
    state: Rules.newGame(), mode: 'title', time: 0, night: false, here: null, goal: null, action: null,
    hunters: 0, raised: 0, maxHunters: 2, maxRaised: 1, firstPerson: false, set: Rules.settings(1),
    pirates: [], villagers: [], crew: [], prisoners: [], crates: [], bullets: [], ships: [], balls: [],
    say: (t, a, c) => HUD.word(t, a, c),
    touch: false, stick: { f: 0, t: 0 },   // set by touch.js
  };
  const home = ISLANDS[0];

  // --- Scene -------------------------------------------------------------------
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.shadowMap.enabled = true;
  $('game').append(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.1, 900);
  scene.background = new THREE.Color('#9fe0f5'); scene.fog = new THREE.Fog('#9fe0f5', 150, 460); scene.add(camera);
  const sky = new THREE.HemisphereLight('#bfeaff', '#c9a66b', 1.6), sun = new THREE.DirectionalLight('#fff2d6', 2.4);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 190 });
  scene.add(sky, sun, sun.target);
  function resize() { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); drawn = false; }
  // When frames come slowly on a tablet, the characters stop casting shadows: they are 3/4 of the draw calls.
  let low = false, drawn = false;
  const noShadow = a => a.rig.group.traverse(m => { m.castShadow = false; });
  function lowQuality() {
    if (low) return; low = true;
    [G.pirates, G.villagers, G.crew, G.prisoners].forEach(l => l.forEach(noShadow));
    sun.shadow.mapSize.set(1024, 1024); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
    renderer.setPixelRatio(1); resize();
  }
  addEventListener('resize', resize); resize();

  // The sea follows the player; waves depend on the world position so they do not slide along.
  const SEA = 8, clock = { value: 0 }, amp = { value: 1 };
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(SEA * 120, SEA * 120, 120, 120), new THREE.MeshLambertMaterial({ color: '#35bfd0', flatShading: true, transparent: true, opacity: 0.93 }));
  sea.material.onBeforeCompile = s => {
    s.uniforms.uTime = clock; s.uniforms.uAmp = amp;
    s.vertexShader = 'uniform float uTime; uniform float uAmp;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 wp = modelMatrix * vec4(position, 1.0);
      transformed.z += (sin(wp.x * 0.21 + uTime * 1.1) * 0.13 + sin(wp.z * 0.27 - uTime * 0.9 + wp.x * 0.11) * 0.13) * uAmp;`);
  };
  sea.rotation.x = -Math.PI / 2; sea.position.y = World.WATER; sea.receiveShadow = true; scene.add(sea);

  Islands.buildAll(scene); FX.init(scene);
  // White foam blocks where the sea touches the land.
  const foam = (() => {
    const at = [];
    for (const isl of ISLANDS) for (let j = -isl.R - 1; j <= isl.R + 1; j++) for (let i = -isl.R - 1; i <= isl.R + 1; i++) {
      const x = isl.x + i, z = isl.z + j;
      if (!World.cell(isl, x, z) && (World.cell(isl, x + 1, z) || World.cell(isl, x - 1, z) || World.cell(isl, x, z + 1) || World.cell(isl, x, z - 1))) at.push([x, z]);
    }
    const m = new THREE.InstancedMesh(Models.BOX, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.6 }), at.length), M = new THREE.Matrix4();
    at.forEach(([x, z], i) => { M.makeScale(1, 0.3, 1); M.setPosition(x, 0, z); m.setMatrixAt(i, M); });
    m.frustumCulled = false; m.position.y = World.WATER + 0.12; scene.add(m);
    return m;
  })();
  const clouds = (() => {
    const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, fog: false });
    for (let i = 0; i < 16; i++) for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(Models.BOX, m); b.scale.set(16 + k * 5, 4, 10 + (k * 7) % 9); b.position.set(Math.sin(i * 2.4) * (130 + i * 16) + k * 8, 75 + i % 4 * 7 + k % 2 * 2, Math.cos(i * 2.4) * (130 + i * 16) + k % 3 * 5); g.add(b); }
    const out = Models.bake(g); out.children.forEach(c => { c.castShadow = c.receiveShadow = false; }); scene.add(out); return out;
  })();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.13, 6, 20), new THREE.MeshBasicMaterial({ color: '#ff8a2a' }));
  ring.rotation.x = -Math.PI / 2; scene.add(ring);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 160, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe58a', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false, fog: false }));
  scene.add(beam);
  const arrows = [0, 1].map(() => { const c = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.7, 4), new THREE.MeshBasicMaterial({ color: '#ffc93c', depthTest: false, transparent: true })); c.rotation.x = Math.PI; c.renderOrder = 5; scene.add(c); return c; });

  // --- Hero --------------------------------------------------------------------
  const P = G.player = Object.assign(A.make(A.heroLook, 0, -38, Math.PI), { mode: 'boat', pitch: 0.12, shots: RULES.SHOTS, reload: 0, wait: 0, gunT: 0, handT: 0, aimT: 0, safe: 0, down: 0, swim: false, kx: 0, kz: 0 });
  const gun = Models.pistol(P.rig.hand), glove = Models.box(P.rig.armR, '#e8413c', 0.6, 0.6, 0.5, 0, -0.55, 0); glove.visible = false; scene.add(P.rig.group);
  const bootL = Models.box(P.rig.legL, '#ffc93c', 0.36, 0.16, 0.44, 0, -0.36, 0.04), bootR = Models.box(P.rig.legR, '#ffc93c', 0.36, 0.16, 0.44, 0, -0.36, 0.04);
  // The parrot on the left shoulder.
  const parrot = Models.pivot(P.rig.body, -0.32, 0.7, 0);
  Models.box(parrot, '#2fbf71', 0.24, 0.36, 0.3, 0, 0.18, 0); Models.box(parrot, '#2fbf71', 0.22, 0.22, 0.24, 0, 0.44, 0.04); Models.box(parrot, '#ffc93c', 0.1, 0.1, 0.16, 0, 0.42, 0.22); Models.box(parrot, '#e8413c', 0.12, 0.3, 0.1, 0, 0.02, -0.2);
  const echo = (t, c) => { if (G.state.up.perroquet) setTimeout(() => { if (G.mode === 'play') G.say(t, { x: P.x, y: P.y - 0.2, z: P.z }, c); }, 550); };
  // What we see of ourselves in first person.
  const view = new THREE.Group(); view.position.set(0.42, -0.42, -0.75); view.rotation.y = Math.PI; camera.add(view);
  Models.box(view, '#f6cfa3', 0.16, 0.16, 0.3, 0, -0.08, -0.12); Models.pistol(view); view.visible = false;
  view.traverse(m => { m.castShadow = false; });

  // --- Boat --------------------------------------------------------------------
  const B = G.boat = { x: 0, z: -38, yaw: Math.PI, speed: 0, bob: 0, stun: 0, model: null };
  function setBoat() { if (B.model) scene.remove(B.model.group); B.model = A.boat(G.state.boat, G.state.up); scene.add(B.model.group); placeBoat(); }
  function placeBoat() { const g = B.model.group, k = amp.value; g.position.set(B.x, World.WATER - 0.1 + Math.sin(B.bob) * 0.09 * k, B.z); g.rotation.set(Math.sin(B.bob * 0.8) * 0.025 * k, B.yaw, Math.sin(B.bob * 1.1) * 0.035 * k, 'YXZ'); }
  const boatTouches = () => [-1, -0.5, 0, 0.5, 1].some(k => World.ground(B.x + Math.sin(B.yaw) * B.model.len * k, B.z + Math.cos(B.yaw) * B.model.len * k));
  // Put the boat in open water beyond a shore, nose to the open sea.
  function launch(isl, dir, extra = 0) {
    B.yaw = dir; B.speed = 0;
    for (let d = isl.r * 0.7; d < isl.r + 40; d += 0.5) { B.x = isl.x + Math.sin(dir) * d; B.z = isl.z + Math.cos(dir) * d; if (!boatTouches()) { B.x += Math.sin(dir) * (1 + extra); B.z += Math.cos(dir) * (1 + extra); return; } }
  }
  function nearestLand() {
    let best = null, bd = B.model.len + 5;
    for (let a = 0; a < 24; a++) for (let d = 1; d < bd; d += 0.5) { const x = B.x + Math.sin(a * A.TAU / 24) * d, z = B.z + Math.cos(a * A.TAU / 24) * d; if (World.ground(x, z)) { bd = d; best = { x, z }; break; } }
    if (!best) return null;
    const t = angleTo(B, best), q = { x: best.x + Math.sin(t) * 1.2, z: best.z + Math.cos(t) * 1.2 };   // a step inland
    return World.ground(q.x, q.z) ? q : best;
  }

  // --- Populate the world from the state -------------------------------------------
  const drop = list => { list.forEach(a => scene.remove(a.rig.group)); list.length = 0; };
  const add = (list, a) => { list.push(a); scene.add(a.rig.group); if (low) noShadow(a); return a; };
  function clearBullets() { G.bullets.forEach(b => scene.remove(b.mesh)); G.bullets.length = 0; }
  function populate() {
    const s = G.state; G.set = Rules.settings(s.level); amp.value = G.set.storm ? 2.6 : 1; benchSeen.clear();
    drop(G.pirates); drop(G.villagers); drop(G.crew); drop(G.prisoners); clearBullets();
    FX.clear(); HUD.clearWords();
    ISLANDS.forEach(isl => {
      for (let n = 0; n < Rules.pirateCount(isl.i, s.level); n++) if (!s.beaten[isl.i].includes(n)) add(G.pirates, A.makePirate(isl, n, s.level));
      if (isl.i) for (let n = 0; n < 3; n++) add(G.villagers, A.makeVillager(isl, n));
      isl.party = 0; setFlag(isl);
      isl.houses.forEach((h, i) => { h.burn = -1; h.scared = false; char(h, s.burnt.includes(isl.i + '-' + i)); });
    });
    s.crew.forEach((name, i) => addCrew(name, i));
    s.prison.forEach(() => addPrisoner());
    setBoat(); outfit(); setBuildings(); ISLANDS.forEach(setChest);
    G.ships.forEach(sh => scene.remove(sh.model.group)); G.ships.length = 0; clearBalls();
    for (let k = 0; k < G.set.ships; k++) if (!s.ships.includes(k)) G.ships.push(makeShip(k));
  }
  // Our buildings are made hidden at start; show the built ones and make them solid.
  function setBuildings() {
    const u = G.state.up;
    for (const [k, b] of Object.entries(home.built)) {
      const on = k.startsWith('cabane') ? u.cabane >= +k.slice(-1) : k.startsWith('statue') ? u.statue === +k.slice(-1) : u[k] > 0, i = home.solids.indexOf(b.solid);
      b.g.visible = on; if (on && i < 0) home.solids.push(b.solid); if (!on && i >= 0) home.solids.splice(i, 1);
    }
  }
  // A freed village keeps a chest of gold by its fire until we open it.
  function setChest(isl) {
    if (!isl.i) return;
    if (!isl.chest) {
      const g = new THREE.Group(), [x, z] = isl.at(-35, 4.5);
      Models.box(g, '#9c6b3c', 1.4, 0.8, 1, 0, 0.4, 0); Models.box(g, '#b57a45', 1.46, 0.4, 1.06, 0, 0.95, 0); Models.box(g, '#ffc93c', 1.5, 0.14, 1.1, 0, 0.8, 0); Models.box(g, '#ffc93c', 0.3, 0.4, 0.1, 0, 0.7, 0.55);
      g.position.set(x, World.ground(x, z), z); g.rotation.y = Math.atan2(isl.x - x, isl.z - z); scene.add(g);
      isl.chest = { g, x, z, y: g.position.y };
    }
    const s = G.state; isl.chest.g.visible = Rules.has(s.level, 'chests') && Rules.isFree(s, isl.i) && !s.chests.includes(isl.i);
  }
  const chestWaiting = isl => isl.chest && isl.chest.g.visible;
  function setFlag(isl) { const free = !isl.i || Rules.isFree(G.state, isl.i); isl.flagCloth.mine.visible = free; isl.flagCloth.enemy.visible = !free; }
  function addCrew(name, i) { const big = name.startsWith('Capitaine'), c = add(G.crew, A.make(A.crewLook(i, big), home.x, home.z)); if (big) c.size = 1.2; Object.assign(c, { name, kind: 'crew', aimT: 0 }); A.pistol(c.rig.hand); c.rig.group.add(Models.label(name)); return c; }
  function addPrisoner() { return add(G.prisoners, A.make(A.pirateLook(G.prisoners.length + 3, G.prisoners.length), home.x, home.z)); }
  function outfit() { glove.visible = G.state.gant; bootL.visible = bootR.visible = G.state.bottes; parrot.visible = !!G.state.up.perroquet; }
  const soot = new Map();
  function char(h, black) {
    h.g.children.forEach(m => {
      m.userData.clean = m.userData.clean || m.material;
      if (black && !soot.has(m.userData.clean)) { const k = m.userData.clean.clone(); k.color.lerp(new THREE.Color('#17141a'), 0.86); k.emissive.set('#000000'); soot.set(m.userData.clean, k); }
      m.material = black ? soot.get(m.userData.clean) : m.userData.clean;
    });
    h.black = black;
  }

  function startAtHome(crates) {
    Object.assign(B, { x: 0, z: -40, yaw: Math.PI, speed: 0 });
    Object.assign(P, { mode: 'boat', x: 0, z: -40, yaw: Math.PI, pitch: 0.12, shots: RULES.SHOTS, reload: 0, safe: 0, down: 0, kx: 0, kz: 0, swim: false });
    G.here = G.goal = null; snap = true;
    winT = Rules.allFree(G.state) ? 1.5 : 0;   // the page was closed on the victory screen
    G.crates.forEach(c => scene.remove(c.mesh)); G.crates.length = 0;
    if (crates) [[-4, -58], [4, -78], [-3, -98]].forEach(([x, z]) => addCrate(x, z));
  }

  function addCrate(x, z) { const mesh = new THREE.Group(); World.P.crate(mesh); mesh.scale.setScalar(1.7); scene.add(mesh); G.crates.push({ kind: 'crate', mesh, x, z, y: World.WATER - 0.3 }); }

  // --- Pirate ships: they circle an island and lob cannonballs at our boat ---------------
  // A hit never costs a heart (the child's rule is three slaps): the boat just stops for a second.
  const ballMat = new THREE.MeshBasicMaterial({ color: '#2b2f38' }), markMat = new THREE.MeshBasicMaterial({ color: '#e8413c', transparent: true, opacity: 0.8 });
  function makeShip(k) {
    const isl = ISLANDS[1 + (k * 4 + G.state.level) % 9], model = A.boat(3, {}, true);
    scene.add(model.group);
    return { kind: 'ship', k, isl, model, hp: RULES.SHIP_HP, rad: isl.r + 20, angle: k * 2.1, dir: k % 2 ? 1 : -1, x: 0, z: 0, y: World.WATER, yaw: 0, fireT: 2 + k, bob: k };
  }
  function clearBalls() { G.balls.forEach(b => { scene.remove(b.mesh); scene.remove(b.mark); }); G.balls.length = 0; }
  function updateShips(dt) {
    for (const sh of G.ships) {
      sh.angle += sh.dir * 5 * dt / sh.rad; sh.bob += dt * 1.4;
      sh.x = sh.isl.x + Math.sin(sh.angle) * sh.rad; sh.z = sh.isl.z + Math.cos(sh.angle) * sh.rad; sh.yaw = sh.angle + sh.dir * Math.PI / 2;
      const g = sh.model.group; g.position.set(sh.x, World.WATER - 0.1 + Math.sin(sh.bob) * 0.1 * amp.value, sh.z); g.rotation.set(0, sh.yaw, Math.sin(sh.bob * 1.1) * 0.04 * amp.value);
      const d = dist(sh, B);
      if (P.mode === 'boat' && d < 7) { const a = angleTo(sh, B); B.x += Math.sin(a) * (7 - d); B.z += Math.cos(a) * (7 - d); }
      if (P.mode !== 'boat' || P.down || d > 20) { sh.fireT = Math.max(sh.fireT, 1.5); continue; }
      if ((sh.fireT -= dt) > 0) continue;
      sh.fireT = 5; Sound.play('boom'); FX.smoke(sh.x, 2, sh.z, '#d8d8d8');
      // The ball lands where our boat is now: moving on is enough to dodge it.
      const mesh = new THREE.Mesh(Models.BOX, ballMat), mark = new THREE.Mesh(ring.geometry, markMat);
      mesh.scale.setScalar(0.7); mark.rotation.x = -Math.PI / 2; mark.scale.set(2.6, 2.6, 1); mark.position.set(B.x, World.WATER + 0.25, B.z); scene.add(mesh, mark);
      G.balls.push({ mesh, mark, from: { x: sh.x, z: sh.z }, to: { x: B.x, z: B.z }, t: 0 });
    }
    for (let i = G.balls.length - 1; i >= 0; i--) {
      const b = G.balls[i], f = (b.t += dt) / 1.6;
      b.mesh.position.set(b.from.x + (b.to.x - b.from.x) * f, 1.6 + Math.sin(Math.PI * f) * 9, b.from.z + (b.to.z - b.from.z) * f);
      if (f < 1) continue;
      scene.remove(b.mesh); scene.remove(b.mark); G.balls.splice(i, 1);
      if (P.mode === 'boat' && dist(B, b.to) < B.model.len * 0.7 + 1.3) hitBoat(); else { FX.splash(b.to.x, b.to.z, 30); Sound.play('splash'); }
    }
  }
  function hitBoat() {
    if (G.state.up.coque) { Sound.play('dong'); G.say('DONG !', P, '#9fb0bd'); FX.hit(B.x, 2, B.z, '#9fb0bd'); echo('DONG !', '#2fbf71'); return; }
    Sound.play('boom'); G.say('BOUM !', P, '#ff8a2a'); FX.hit(B.x, 2, B.z, '#ff8a2a'); FX.splash(B.x, B.z, 30); B.speed = 0; B.stun = 1; shake = 0.2;
  }
  function shipDown(sh) {
    if (!Rules.beatShip(G.state, sh.k)) return;
    G.ships.splice(G.ships.indexOf(sh), 1); scene.remove(sh.model.group);
    for (let i = 0; i < 3; i++) { FX.poof(sh.x + (i - 1) * 2.5, 1, sh.z); const h = new THREE.Group(); Models.hat(h, 'tricorn', '#7b3fa0', '#e9d8ff'); FX.toss(h, sh.x + (i - 1) * 2, 3, sh.z, 9); }
    FX.loot('or', RULES.SHIP_GOLD, sh.x, 1, sh.z); FX.confetti(sh.x, 2, sh.z, 80); Sound.play('poof'); Sound.play('cheer');
    G.say('+' + RULES.SHIP_GOLD, { x: sh.x, y: 2, z: sh.z }, '#ffc93c');
    [-3, 0, 3].forEach(o => addCrate(sh.x + Math.cos(sh.yaw) * o, sh.z - Math.sin(sh.yaw) * o));
    save();
  }

  // --- Saving --------------------------------------------------------------------
  // Copies kept aside live in their own keys; the save itself keeps its format.
  // ponytail: copies are never removed (about 4 KB each, ~1000 fit in the 5 MB storage); prune the worst ones if that ever fills up.
  const ASIDE = SAVE + '-secours-';
  let saveT = 0, stored = null, mine = null, winT = 0;   // mine: the save text this tab last read or wrote
  const read = () => { try { return localStorage.getItem(SAVE); } catch { return null; } };
  function aside(raw) { if (raw && !Object.keys(localStorage).some(k => k.startsWith(ASIDE) && localStorage.getItem(k) === raw)) localStorage.setItem(ASIDE + Date.now(), raw); }
  function save() {
    saveT = 0; if (FAST) return;
    try {
      // Another tab saved since we read: its game is newer, so this tab reloads instead of writing over it.
      if (read() !== mine) { location.reload(); return; }
      const t = JSON.stringify(G.state); localStorage.setItem(SAVE, t); mine = t;   // only once written: a full disk must not cause reloads
    } catch { /* private window: the game still works */ }
  }
  // The best copy kept aside: "Nouvelle partie" twice never hides the level 6 behind a level 1.
  function bestAside() {
    let best = null;
    try { for (const k of Object.keys(localStorage)) { if (!k.startsWith(ASIDE)) continue; const raw = localStorage.getItem(k), s = Rules.load(raw); if (s && (!best || s.level > best.s.level || (s.level === best.s.level && s.time > best.s.time))) best = { raw, s }; } } catch { /* no storage */ }
    return best;
  }
  function readSave() {
    const raw = FAST ? null : read(); mine = raw; stored = Rules.load(raw);
    // A save we cannot read is kept aside before anything can overwrite it.
    try { if (raw && !stored) aside(raw); } catch { /* no storage */ }
    const best = FAST ? null : bestAside(), back = best && (!stored || best.s.level > stored.level || (best.s.level === stored.level && best.s.time > stored.time));
    const asking = !$('sure').hidden;   // "Tout effacer ?" is open: no other choice next to it
    $('play').textContent = stored ? 'CONTINUER' : 'JOUER'; $('fresh').hidden = !stored || asking;
    $('back').hidden = !back || asking; if (back) { $('back').textContent = 'Partie d\'avant : niveau ' + best.s.level; $('back').onclick = () => put(best.raw); }
    $('export').hidden = !stored; $('import').hidden = FAST;
  }
  // Replace the save (a copy kept aside, or an opened file), keeping the current one aside first.
  function put(raw) { let ok = true; try { aside(read()); localStorage.setItem(SAVE, raw); } catch { ok = false; } readSave(); return ok; }
  // On the title screen another tab's save is simply picked up; anywhere else this tab reloads.
  addEventListener('storage', e => { if (FAST || (e.key !== SAVE && e.key !== null) || read() === mine) return; if (G.mode === 'title') readSave(); else location.reload(); });

  // --- Input ------------------------------------------------------------------------
  const keys = new Set(), learned = { move: 0, shoot: 0, hand: 0 };
  const down = (...c) => c.some(k => keys.has(k));
  const locked = () => document.pointerLockElement === renderer.domElement;
  function lock() { if (G.touch) return; try { const r = renderer.domElement.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch { /* keyboard is enough */ } }
  addEventListener('keydown', e => {
    // On a Mac, letting go of a key while Cmd is held sends no keyup.
    if (e.metaKey || e.ctrlKey || e.altKey) { keys.clear(); return; }
    const c = e.code;
    if (G.mode === 'bench') { if (e.repeat && !c.startsWith('Arrow')) e.preventDefault(); else if (benchKey(c)) e.preventDefault(); return; }
    if (G.mode !== 'play') {
      if (c === 'Escape' && G.mode === 'pause') resume();
      if ((c === 'KeyE' || c === 'Space') && !e.repeat) { e.preventDefault(); const b = document.activeElement; (b && b.tagName === 'BUTTON' ? b : mainButton()).click(); }
      return;
    }
    if (c.startsWith('Arrow') || c === 'Space') e.preventDefault();
    keys.add(c);
    if (e.repeat) return;
    if (c === 'KeyF') shoot();
    if (c === 'KeyE') act();
    if (c === 'KeyV') G.firstPerson = !G.firstPerson;
    if (c === 'Escape') pause();
  });
  addEventListener('keyup', e => {
    keys.delete(e.code);
    if (e.code === 'Space' && G.mode !== 'play') e.preventDefault();   // keydown already clicked the button
  });
  addEventListener('blur', () => { keys.clear(); if (G.mode === 'play') pause(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'play') pause(); });
  document.addEventListener('pointerlockchange', () => { if (!locked() && G.mode === 'play') pause(); });
  addEventListener('mousemove', e => {
    if (G.mode !== 'play' || !locked()) return;
    P.yaw -= e.movementX * 0.0025; P.pitch = Math.max(-0.5, Math.min(1.1, P.pitch + e.movementY * 0.002));
  });
  renderer.domElement.addEventListener('mousedown', e => {
    if (G.mode !== 'play') return;
    if (!locked()) { lock(); return; }
    if (e.button === 2) act(); else shoot();
  });
  addEventListener('contextmenu', e => e.preventDefault());

  // --- Screens ------------------------------------------------------------------------
  const screens = ['title', 'pause', 'bench', 'won'];
  function show(mode) {
    G.mode = document.body.dataset.mode = mode; screens.forEach(s => { $(s).hidden = s !== mode; });
    $('hud').hidden = mode === 'title' || mode === 'won'; keys.clear(); if (G.release) G.release();   // fingers held when a screen opens count as lifted
    if (mode !== 'play' && locked()) document.exitPointerLock();
    const b = mainButton(); if (b && mode !== 'bench') b.focus({ preventScroll: true });
  }
  function mainButton() { return { title: $('sure').hidden ? $('play') : $('no'), pause: $('resume'), won: $('next') }[G.mode]; }
  function pause() { if (G.mode !== 'play') return; save(); show('pause'); Sound.hold(true); $('sound').textContent = Sound.muted ? 'Son : NON' : 'Son : OUI'; }
  function resume() { Sound.hold(false); show('play'); lock(); }
  function begin(fresh) {
    Sound.start();
    // A new game never wipes the old one: it is kept aside, and the title offers it back.
    // If that copy cannot be written (full storage), the old game stays and nothing starts.
    const old = fresh && !FAST && read();
    if (old) try { aside(old); mine = old; } catch { $('no').click(); note('Mémoire pleine : rien n\'a changé'); return; }
    G.state = fresh ? Rules.newGame() : stored;
    if (FAST) G.state.items = { bois: 80, tissu: 80, fer: 80, or: 40 };
    populate(); startAtHome(fresh); news(); save(); show('play'); lock();
  }
  function news() { const n = Rules.takeNews(G.state); if (n.length) { HUD.news(n); Sound.play('bell'); } }
  $('play').onclick = () => begin(!stored);
  $('fresh').onclick = () => { $('sure').hidden = false; $('play').hidden = $('fresh').hidden = $('back').hidden = true; $('no').focus(); };
  $('no').onclick = () => { $('sure').hidden = true; $('play').hidden = false; readSave(); $('play').focus(); };
  $('yes').onclick = () => begin(true);
  // Moving the save to another browser or to the online game: a file to keep, then to open.
  function download() {
    const raw = read(), s = Rules.load(raw); if (!s) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
    a.download = `pirates-niveau-${s.level}-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  $('export').onclick = download;
  // (b) The reminder on the victory screen: the save, villages freed, goes to a file.
  const REMIND = $('remind').innerHTML, keep = () => { save(); download(); $('remind').textContent = 'C\'est enregistré !'; };
  $('import').onclick = () => $('file').click();
  $('file').onchange = async () => {
    const f = $('file').files[0]; $('file').value = ''; if (!f) return;
    const s = Rules.load(await f.text());
    const ok = s && put(JSON.stringify(s));
    note(ok ? 'Partie ouverte : niveau ' + s.level : s ? 'Mémoire pleine : rien n\'a changé' : 'Fichier illisible : rien n\'a changé');
  };
  // A short message on the title screen, in place of the "Ouvrir une partie" button text.
  function note(t) { $('import').textContent = t; setTimeout(() => { $('import').textContent = 'Ouvrir une partie'; }, 4000); }
  $('resume').onclick = resume;
  $('sound').onclick = () => { $('sound').textContent = Sound.toggle() ? 'Son : NON' : 'Son : OUI'; };
  $('next').onclick = () => { Sound.start(); Rules.nextLevel(G.state); populate(); startAtHome(false); news(); save(); show('play'); lock(); HUD.banner('NIVEAU ' + G.state.level); Sound.play('level'); };

  // --- Workbench ----------------------------------------------------------------------
  let sel = 0, offer = [];
  const benchSeen = new Set();
  let cols = 4;
  let picked = -1;   // on touch, the card chosen by a first tap
  function openBench() { picked = -1; RECIPES.forEach(r => { if (Rules.canCraft(G.state, r.id)) benchSeen.add(r.id); }); offer = RECIPES.filter(r => Rules.offered(G.state, r)).sort((a, b) => !!a.again - !!b.again); const i = offer.findIndex(r => !r.again && Rules.canCraft(G.state, r.id)); sel = Math.max(0, i); show('bench'); drawBench(); Sound.play('wood'); }
  function closeBench() { show('play'); lock(); }
  function drawBench() {
    const s = G.state;
    $('stock').innerHTML = HUD.STOCK.map(k => `<div>${I[k]}${s.items[k]}</div>`).join('');
    $('cards').innerHTML = offer.map((r, i) => {
      const own = Rules.owned(s, r), ok = Rules.canCraft(s, r.id), [pic, gain] = HUD.CARD[r.id];
      const cost = own ? I.star : Object.entries(r.cost).map(([k, n]) => `<span class="${s.items[k] >= n ? '' : 'missing'}">${I[k]}${n}</span>`).join('');
      return `<button class="card ${own ? 'owned' : ok ? '' : 'poor'} ${i === sel ? 'sel' : ''}" data-i="${i}">${I[pic]}<span>${r.name}</span><span class="gain">${gain.map(g => I[g]).join('')}</span><span class="cost">${cost}</span></button>`;
    }).join('');
    // Up to 11 cards: on a low screen they go on two rows of 6 instead of three rows of 4.
    cols = offer.length > 8 && innerHeight < 900 ? 6 : 4; $('cards').style.setProperty('--cols', cols);
    // A finger first picks a card, then builds it: one stray tap never spends the gold.
    $('cards').querySelectorAll('.card').forEach(c => { c.onclick = () => { const i = +c.dataset.i; if (G.touch && i !== picked) { picked = sel = i; drawBench(); return; } sel = i; craft(); }; });
  }
  function craft() {
    const r = offer[sel];
    if (!r || !Rules.craft(G.state, r.id)) { drawBench(); if (r) $('cards').children[sel].classList.add('no'); Sound.play('nope'); return; }
    Sound.play('craft'); outfit(); save(); closeBench();
    // Show what was built for 3 seconds: the boat, or the new building on our island.
    if (r.boat || (r.needs && r.needs.port)) { setBoat(); launch(home, Math.PI, 1); HUD.banner(r.name + ' !'); showBoat = 3; showAt = null; FX.poof(B.x, 1, B.z); FX.confetti(B.x, 4, B.z, 90); }
    else if (r.where === 'ile') { setBuildings(); const b = home.built[r.id]; HUD.banner(r.name + ' !'); showBoat = 3; showAt = b; FX.poof(b.x, b.y, b.z); FX.confetti(b.x, b.y + 3, b.z, 90); }
    else if (r.again) rockets = 9;
    else { HUD.banner(r.name + ' !'); FX.confetti(P.x, P.y + 1, P.z); }
  }
  let showBoat = 0, showAt = null, rockets = 0, rocketT = 0;
  function benchKey(c) {
    const n = offer.length, mv = { ArrowRight: 1, KeyD: 1, ArrowLeft: -1, KeyA: -1, ArrowDown: cols, KeyS: cols, ArrowUp: -cols, KeyW: -cols }[c];
    if (mv) { sel = (sel + mv + n) % n; drawBench(); return true; }
    if (c === 'Enter' && $('bench').contains(document.activeElement)) return false;   // the focused button handles it
    if (c === 'KeyE' || c === 'Enter') { craft(); return true; }
    if (c === 'Space' || c === 'Escape') { closeBench(); return true; }
    return false;
  }
  $('leave').onclick = closeBench;

  // --- Shooting --------------------------------------------------------------------------
  const blocked = (a, b) => {   // does a house or a landmark stand between two points?
    const isl = World.islandAt(b.x, b.z); if (!isl) return false;
    const d = dist(a, b), dx = (b.x - a.x) / d, dz = (b.z - a.z) / d;
    return isl.solids.some(s => { const R = s.r || 2.1; if (R < 2) return false; const t = (s.x - a.x) * dx + (s.z - a.z) * dz; return t > 0 && t < d && Math.hypot(a.x + dx * t - s.x, a.z + dz * t - s.z) < R; });
  };
  function pickTarget() {
    let best = null, score = 1e9;
    const test = (o, range) => {
      const d = dist(P, o); if (d > range) return;
      const off = Math.abs(wrap(angleTo(P, o) - P.yaw)) * 57.3; if (off > (d < 6 ? 75 : 35)) return;
      const n = d + off * 0.15 - (o === G.target ? 3 : 0);
      if (n < score && !blocked(P, o)) { score = n; best = o; }
    };
    const sailing = P.mode === 'boat';
    if (sailing) { G.crates.forEach(c => test(c, 24)); G.ships.forEach(sh => test(sh, 26)); }
    // Sleeping and dizzy pirates are never targets: they are the ones to capture.
    G.pirates.forEach(p => { if (!A.ASLEEP.includes(p.state)) test(p, sailing && p.post === 'beach' ? 22 : 12); });
    return best;
  }
  function fire(from, target, yaw, mine, cannon = false) {
    const mesh = new THREE.Mesh(Models.BOX, cannon ? ballMat : bulletMat); mesh.scale.setScalar(cannon ? 0.8 : 0.42); scene.add(mesh);
    const y = from.y + 1.25; G.bullets.push({ mesh, x: from.x + Math.sin(yaw) * 0.8, y, z: from.z + Math.cos(yaw) * 0.8, yaw, target, mine, cannon, left: target ? 60 : 16 });
    FX.hit(from.x + Math.sin(yaw) * 1.1, y, from.z + Math.cos(yaw) * 1.1, '#ffe08a'); Sound.play(cannon ? 'boom' : 'shoot');
    if (cannon) FX.smoke(from.x + Math.sin(yaw) * 2, y, from.z + Math.cos(yaw) * 2, '#d8d8d8');
  }
  const bulletMat = new THREE.MeshBasicMaterial({ color: '#ff8a2a' });
  function shoot() {
    if (P.gunT > 0 || P.down) return;
    // From the boat, the cannons answer ships and crates; they never reach a village.
    const t0 = G.target;
    if (P.mode === 'boat' && G.state.up.canons && t0 && (t0.kind === 'ship' || t0.kind === 'crate')) { P.gunT = 1.2; P.aimT = 0.5; learned.shoot++; fire(P, t0, angleTo(P, t0), true, true); return; }
    if (P.shots <= 0) { Sound.play('empty'); return; }
    P.shots--; P.gunT = 0.4; P.aimT = 0.5; P.wait = 0; learned.shoot++;
    const t = G.target, yaw = t ? angleTo(P, t) : P.yaw; fire(P, t, yaw, true);
    if (P.shots === 0) P.reload = 1.8;
    const isl = World.islandAt(P.x, P.z);
    G.pirates.forEach(p => { if (p.isl === isl && dist(p, P) < 25) p.alert = true; });
  }
  function updateBullets(dt) {
    for (let i = G.bullets.length - 1; i >= 0; i--) {
      const b = G.bullets[i], step = 42 * dt; let gone = false; b.left -= step;
      const alive = t => (t.kind === 'crate' ? G.crates : t.kind === 'ship' ? G.ships : G.pirates).includes(t);
      if (b.target && alive(b.target)) {
        const t = b.target, dx = t.x - b.x, dy = t.y + (t.kind === 'crate' ? 0.6 : t.kind === 'ship' ? 1.8 : 1.3) - b.y, dz = t.z - b.z, d = Math.hypot(dx, dy, dz);
        if (d <= step + 0.5) { hit(t, b); gone = true; } else { b.x += dx / d * step; b.y += dy / d * step; b.z += dz / d * step; b.yaw = Math.atan2(dx, dz); }
      } else {
        b.target = null; b.x += Math.sin(b.yaw) * step; b.z += Math.cos(b.yaw) * step;
        const v = [...G.villagers, ...(P.mode === 'boat' ? [] : G.crew)].find(v => v.rig.group.visible && Math.hypot(v.x - b.x, v.z - b.z) < 0.9 && Math.abs(v.y + 1 - b.y) < 1.5);
        if (v && b.mine) { A.flop(v, G); gone = true; }
        const isl = World.islandAt(b.x, b.z);
        if (!gone && isl && (World.ground(b.x, b.z) > b.y || isl.houses.some(h => Math.hypot(h.x - b.x, h.z - b.z) < 2.3))) { Sound.play('wood'); FX.hit(b.x, b.y, b.z, '#c9a66b'); gone = true; }
      }
      b.mesh.position.set(b.x, b.y, b.z); b.mesh.rotation.x += dt * 20;
      if (gone || b.left < 0) { scene.remove(b.mesh); G.bullets.splice(i, 1); }
    }
  }
  function hit(t, b) {
    if (t.kind === 'ship') {
      t.hp -= b.cannon ? RULES.CANNON : 1; FX.hit(t.x, 2, t.z, '#b07d46'); Sound.play(b.cannon ? 'boom' : 'wood');
      if (b.cannon) G.say('BOUM !', { x: t.x, y: 2, z: t.z }, '#ff8a2a');
      if (t.hp <= 0) shipDown(t);
      return;
    }
    if (t.kind === 'crate') {
      G.crates.splice(G.crates.indexOf(t), 1); scene.remove(t.mesh); G.state.items.bois++; FX.loot('bois', 1, t.x, 1, t.z); FX.hit(t.x, 1, t.z, '#b07d46'); FX.splash(t.x, t.z); Sound.play('wood'); save(); return;
    }
    // A bullet already in the air must not waste a pirate who was just knocked dizzy.
    if (A.ASLEEP.includes(t.state)) return;
    if (t.pot) {
      t.pot -= b.mine ? 1 : 2; Sound.play('dong'); G.say('DONG !', t, '#9fb0bd'); FX.hit(t.x, t.y + 2, t.z, '#9fb0bd'); if (b.mine) echo('DONG !', '#2fbf71');
      if (t.pot <= 0) A.dropPot(t);
      return;
    }
    if (!Rules.beat(G.state, t.isl.i, t.n)) return;
    FX.poof(t.x, t.y, t.z); Sound.play('poof');
    const h = new THREE.Group(); Models.hat(h, 'tricorn', t.look.hatColor, t.look.hatTrim); FX.toss(h, t.x, t.y + 2, t.z, 8);
    leave(t, RULES.LOOT);
  }
  // A pirate leaves the island, shot or captured.
  function leave(p, n) {
    FX.loot(p.loot, n, p.x, p.y, p.z);
    if (p.captain) { FX.loot('or', Math.min(16, Rules.settings(G.state.level).king ? RULES.KING_GOLD : n === RULES.LOOT_ALIVE ? RULES.CAPTAIN_ALIVE : RULES.CAPTAIN_GOLD), p.x, p.y, p.z); FX.confetti(p.x, p.y + 1, p.z, 80); HUD.banner(Rules.settings(G.state.level).king ? 'LE ROI !' : 'LE CAPITAINE !'); }
    G.pirates.splice(G.pirates.indexOf(p), 1); scene.remove(p.rig.group);
    if (Rules.isFree(G.state, p.isl.i)) freed(p.isl);
    save();
  }
  function freed(isl) {
    isl.party = 8; setFlag(isl); setChest(isl); FX.loot('bois', 2, isl.x, 3, isl.z); FX.confetti(P.x, P.y + 1, P.z, 120); Sound.play('cheer');
    HUD.banner('VILLAGE LIBÉRÉ !');
    if (Rules.allFree(G.state)) winT = 6;
  }
  function win() {
    $('stars').innerHTML = I.star.repeat(Math.min(6, G.state.level)); $('next').textContent = 'NIVEAU ' + (G.state.level + 1); show('won'); Sound.play('level'); rockets = 60;
    // Every 2 levels, a line asks to keep the game in a file (Safari may erase a site's storage after 7 days unopened).
    // Nothing to close: "NIVEAU n" goes on as usual.
    $('remind').innerHTML = REMIND; $('remind').hidden = FAST || G.state.level % 2 !== 0; $('keep').onclick = keep;
  }

  // --- The hand: one key, the same function picks the bubble and the action --------------------
  function pickAction() {
    if (P.down) return null;
    const s = G.state, at = (o, y, kind, icon) => ({ kind, icon, o, x: o.x, y, z: o.z });
    if (P.mode === 'boat') { const l = nearestLand(); return l && Math.abs(B.speed) < boatMax() + 1 ? at(l, 3.2, 'land', 'land') : null; }
    const front = (o, max, deg) => { const d = dist(P, o); return d < max && (d < 0.8 || Math.abs(wrap(angleTo(P, o) - P.yaw)) < deg / 57.3) && Math.abs(o.y - P.y) < 2.5; };
    const near = list => list.sort((a, b) => dist(P, a) - dist(P, b))[0];
    if (!P.swim) {
      const dizzy = near(G.pirates.filter(p => p.state === 'stun' && dist(P, p) < 3.2));
      if (dizzy) return s.prison.length < RULES.PRISON_SLOTS ? at(dizzy, dizzy.y + 2.4, 'tie', 'cage') : at(dizzy, dizzy.y + 2.4, 'full', 'full');
      const foe = near(G.pirates.filter(p => p.state !== 'stun' && front(p, 3, 85)));
      if (foe) return at(foe, foe.y + 2.9, 'slap', 'hand');
    }
    if (dist(P, B) < B.model.len + 4) return at({ x: B.x, z: B.z }, 3.4, 'board', 'boat');
    if (P.swim) return null;
    if (Rules.readyCount(s) && dist(P, home.prison.door) < 5) return at(home.prison.door, home.prison.y + 3, 'free', 'heart');
    const isl0 = World.islandAt(P.x, P.z);
    if (isl0 && chestWaiting(isl0) && dist(P, isl0.chest) < 3.2) return at(isl0.chest, isl0.chest.y + 2.2, 'chest', 'chest');
    if (dist(P, home.bench) < 3.6) return at(home.bench, home.bench.y + 3, 'bench', 'hammer');
    const pal = near([...G.villagers, ...G.crew].filter(v => !(v.flop > 0) && v.rig.group.visible && front(v, 2.7, 60)));
    if (pal) return at(pal, pal.y + 2.7, 'joke', 'hand');
    const isl = World.islandAt(P.x, P.z), h = isl && isl.houses.find(h => h.burn < 0 && dist(P, h) < 4.6 && Math.abs(wrap(angleTo(P, h) - P.yaw)) < 1);
    if (h) return at({ x: h.x, z: h.z, h }, h.y + 3.4, 'burn', 'fire');
    return { kind: 'air' };
  }
  function act() {
    const a = G.action = pickAction(); if (!a || P.handT > 0) return;
    if (a.icon) learned.hand++;
    P.handT = 0.35;
    const o = a.o;
    if (a.kind === 'land') {
      P.mode = 'foot'; P.x = o.x; P.z = o.z; P.y = World.ground(o.x, o.z); P.vy = 6; P.safe = Math.max(P.safe, 1); B.speed = 0; P.yaw = angleTo(P, World.islandAt(o.x, o.z) || home); Sound.play('jump');
      G.crew.forEach((c, i) => { if (i < Rules.aboard(G.state)) { c.x = P.x + Math.sin(i) * 0.8; c.z = P.z + Math.cos(i) * 0.8; c.y = P.y; c.vy = 6 + i; } });
    } else if (a.kind === 'board') {
      const isl = World.islandAt(B.x, B.z) || ISLANDS.reduce((m, i) => dist(i, B) < dist(m, B) ? i : m);
      launch(isl, angleTo(isl, B), 2); P.mode = 'boat'; P.swim = false; P.yaw = B.yaw; P.kx = P.kz = 0; FX.splash(B.x, B.z, 20); Sound.play('splash');
    } else if (a.kind === 'tie') {
      P.aimT = 0;
      if (Rules.capture(G.state, o.isl.i, o.n)) { FX.poof(o.x, o.y, o.z); Sound.play('cage'); G.say('HOP !', o, '#ffc93c'); leave(o, RULES.LOOT_ALIVE); addPrisoner(); }
    } else if (a.kind === 'full') Sound.play('nope');
    else if (a.kind === 'slap') slapPirate(o);
    else if (a.kind === 'free') release();
    else if (a.kind === 'bench') openBench();
    else if (a.kind === 'chest') openChest(o);
    else if (a.kind === 'burn') burn(o.h);
    else if (a.kind === 'joke') { P.swing = 0.25; P.yaw = angleTo(P, o); A.flop(o, G); }
    else { P.swing = 0.25; Sound.play('whoosh'); }
  }
  function slapPirate(p) {
    P.swing = 0.25; P.yaw += wrap(angleTo(P, p) - P.yaw) * 0.6; Sound.play('slap'); G.say('PAF !', p, '#ffc93c'); FX.hit(p.x, p.y + 1.6, p.z); echo('PAF !', '#2fbf71');
    p.spin = A.TAU; p.recent = 6; p.alert = true;
    if (p.pot) { p.pot = p.captain ? p.pot - 1 : 0; if (p.pot <= 0) A.dropPot(p); Sound.play('dong'); A.knock(p, P, 5); A.setState(p, 'shaken', 0.8); return; }
    p.slaps++;
    if (p.slaps >= (G.state.gant ? 2 : RULES.SLAPS_TO_STUN)) { A.knock(p, P, G.state.gant ? 14 : 6); A.setState(p, 'stun', 8); p.recent = 9; Sound.play('stun'); }
    else { A.knock(p, P, 5); A.setState(p, 'shaken', 0.8); }
  }
  function release() {
    const i = G.state.prison.findIndex(t => t >= RULES.DAY * RULES.PRISON_DAYS), name = Rules.release(G.state); if (!name) return;
    const old = G.prisoners.splice(i, 1)[0]; scene.remove(old.rig.group);
    const d = home.prison.door, c = addCrew(name, G.crew.length); const side = home.prison.ry + Math.PI / 2; c.x = d.x + Math.sin(side) * 2; c.z = d.z + Math.cos(side) * 2; c.y = home.prison.y; c.vy = 8; c.yaw = angleTo(c, P); c.cheer = 3;
    const h = new THREE.Group(); Models.hat(h, 'tricorn', '#7b3fa0', '#e9d8ff'); FX.toss(h, d.x, home.prison.y + 2, d.z, 12);
    FX.poof(d.x, home.prison.y, d.z); FX.confetti(d.x, home.prison.y + 1, d.z, 110); Sound.play('join'); HUD.banner(name.toUpperCase() + ' est avec toi !'); save();
  }
  function openChest(c) {
    const isl = World.islandAt(c.x, c.z), n = Rules.openChest(G.state, isl.i); if (!n) return;
    setChest(isl); P.swing = 0.25; FX.poof(c.x, c.y, c.z); FX.loot('or', n, c.x, c.y + 0.5, c.z); FX.confetti(c.x, c.y, c.z, 60);
    Sound.play('cheer'); G.say('+' + n, { x: c.x, y: c.y, z: c.z }, '#ffc93c'); save();
  }
  function burn(h) {
    h.burn = 0; Sound.play('fire'); G.say('AU FEU !', { x: h.x, y: h.y + 3, z: h.z }, '#ff8a2a');
    if (!h.scared) { h.scared = true; G.pirates.forEach(p => { if (p.state !== 'stun' && dist(p, h) < 17) { p.fire = h; A.setState(p, 'panic', 6 + Math.random()); } }); }
  }
  function updateHouses(dt) {
    ISLANDS.forEach(isl => {
      if (isl.party > 0) { isl.party -= dt; if (Math.random() < dt * 25) FX.confetti(isl.x, 5, isl.z, 2); }
      isl.houses.forEach((h, i) => {
        if (h.burn < 0) return;
        h.burn += dt;
        if (Math.random() < dt * 75) FX.flame(h.x, h.y + 1.5 + Math.random() * 3, h.z, 2.2);
        if (Math.random() < dt * 1.5) Sound.play('fire');
        if (h.burn > 2.5 && !h.black) { char(h, true); const id = isl.i + '-' + i; if (!G.state.burnt.includes(id)) G.state.burnt.push(id); }
        if (h.burn > 9) h.burn = -1;
      });
    });
  }

  // --- Getting slapped, dying ---------------------------------------------------------------------
  let shake = 0;
  G.slapPlayer = from => {
    if (P.safe > 0 || P.down || G.mode !== 'play') return;
    const before = JSON.stringify({ ...G.state, slaps: 0 }), r = Rules.slapPlayer(G.state);
    // The third death starts over (the child's rule), but the game lost is kept aside: the title can give it back.
    if (r === 'restart' && !FAST) try { aside(before); } catch { /* storage full: the rule still applies */ }
    Sound.play('slap'); Sound.play('hurt'); G.say('PAF !', P, '#e8413c'); FX.hit(P.x, P.y + 1.5, P.z, '#e8413c');
    shake = 0.2; P.spin = A.TAU; P.safe = 1.5; A.knock(P, from, 11); P.vy = 4; save();
    if (r === 'hit') return;
    P.down = 2.6; P.restart = r === 'restart'; Sound.play('fall');
    setTimeout(() => HUD.fade(true), 1700);
    // The state is already a new game: nothing in flight from the old one may touch it.
    if (P.restart) { HUD.banner('Retour au départ !', 3.4); clearBullets(); clearBalls(); ISLANDS.forEach(i => i.houses.forEach(h => { h.burn = -1; })); }
  };
  function revive() {
    HUD.fade(false); P.down = 0; P.kx = P.kz = 0; P.spin = 0;
    G.pirates.forEach(p => { p.alert = false; if (A.HUNTING.includes(p.state)) A.setState(p, 'patrol'); });
    if (P.restart) { P.restart = false; populate(); startAtHome(true); save(); return; }
    const l = nearestLand() || P; P.x = l.x; P.z = l.z; P.y = World.ground(P.x, P.z); P.safe = 3; P.shots = RULES.SHOTS; P.reload = 0; snap = true;
  }

  // --- Hero and boat movement ------------------------------------------------------------------------
  function updateHero(dt) {
    P.gunT -= dt; P.handT -= dt; P.aimT -= dt; P.safe -= dt; P.swing = Math.max(0, (P.swing || 0) - dt); P.wait += dt; P.walk = 0; P.pose = '';
    if (P.reload > 0) { P.reload -= dt; if (P.reload <= 0) { P.shots = RULES.SHOTS; Sound.play('reload'); } }
    else if (P.shots < RULES.SHOTS && P.wait > 3) { P.shots = RULES.SHOTS; Sound.play('reload'); }
    if (P.down > 0) { P.pose = P.spin > 0.5 ? '' : 'flat'; A.move(P, P.kx * dt, P.kz * dt); P.kx *= Math.exp(-5 * dt); P.kz *= Math.exp(-5 * dt); A.settle(P, dt); P.down -= dt; if (P.down <= 0) revive(); return; }
    // Keys give -1, 0 or 1; the touch stick adds a value in between, like the arrows (forward and turn).
    const cl = v => Math.max(-1, Math.min(1, v));
    let f = cl((down('KeyW', 'ArrowUp') ? 1 : 0) - (down('KeyS', 'ArrowDown') ? 1 : 0) + G.stick.f), side = (down('KeyD') ? 1 : 0) - (down('KeyA') ? 1 : 0), t = cl((down('ArrowLeft') ? 1 : 0) - (down('ArrowRight') ? 1 : 0) + G.stick.t);
    if (f || side || t) learned.move += dt;
    if (P.mode === 'boat') return sail(dt, f, t - side);
    P.yaw += t * 2.7 * dt;
    const v = (G.state.bottes ? 8.6 : 6.8) * (P.swim ? 0.55 : 1) * (f < 0 ? 0.7 : 1), n = Math.max(1, Math.hypot(f, side)), s = Math.sin(P.yaw), c = Math.cos(P.yaw);
    const px = P.x, pz = P.z, done = A.move(P, ((s * f - c * side) / n * v + P.kx) * dt, ((c * f + s * side) / n * v + P.kz) * dt, { swim: true });
    P.kx *= Math.exp(-5 * dt); P.kz *= Math.exp(-5 * dt); if (Math.hypot(P.kx, P.kz) < 0.2) P.kx = P.kz = 0;
    // Swimming is for splashing near the beach: the boat is the way to travel.
    const isl = ISLANDS.reduce((m, i) => dist(i, P) - i.r < dist(m, P) - m.r ? i : m), far = dist(isl, P) - isl.r - 11;
    if (far > 0) { const a = angleTo(isl, P); P.x -= Math.sin(a) * far; P.z -= Math.cos(a) * far; }
    P.walk = v * Math.min(1, Math.hypot(f, side));
    const wet = !World.ground(P.x, P.z) && P.y < World.WATER + 0.1;
    if (wet && !P.swim) { FX.splash(P.x, P.z, 24); Sound.play('splash'); } P.swim = wet;
    if (down('Space') && P.y <= (World.ground(P.x, P.z) || World.WATER - 1.2) + 0.12 && P.vy <= 0) { P.vy = wet ? 6 : 8.6; P.y += 0.13; Sound.play('jump'); }
    if (A.settle(P, dt) && World.ground(P.x, P.z)) for (let i = 0; i < 5; i++) FX.dust(P.x, P.y, P.z);
    P.pose = P.swing > 0 ? 'swing' : wet ? 'swim' : P.aimT > 0 ? 'aim' : ''; P.poseT = 0.25 - P.swing;
    if (done > 0.02 && P.walk && !wet && Math.random() < dt * 8) FX.dust(px, P.y, pz);
    if (World.islandAt(P.x, P.z) === home && G.state.slaps) { G.state.slaps = 0; Sound.play('dawn'); }
  }
  const boatMax = () => RULES.BOAT_SPEED[G.state.boat] + (G.state.up.voiles && G.state.boat >= 3 ? 4 : 0);
  // The boat steers towards where we look: the same rule for the mouse and the arrows.
  function sail(dt, f, t) {
    const max = boatMax(); P.yaw += t * 1.5 * dt;
    if (B.stun > 0) { B.stun -= dt; f = 0; }
    const goal = max * f * (f < 0 ? 0.4 : 1); B.speed += Math.max(-8 * dt, Math.min((f ? 9 : 3) * dt, goal - B.speed));
    if (f || Math.abs(B.speed) > 0.5 || t) { const d = wrap(P.yaw - B.yaw); B.yaw += Math.max(-1.5 * dt, Math.min(1.5 * dt, d)); }
    B.x += Math.sin(B.yaw) * B.speed * dt; B.z += Math.cos(B.yaw) * B.speed * dt;
    if (boatTouches()) { const isl = World.islandAt(B.x, B.z) || ISLANDS.reduce((m, i) => dist(i, B) < dist(m, B) ? i : m), a = angleTo(isl, B); B.speed *= Math.exp(-6 * dt); for (let i = 0; i < 12 && boatTouches(); i++) { B.x += Math.sin(a) * 0.12; B.z += Math.cos(a) * 0.12; } }
    const r = Math.hypot(B.x, B.z); if (r > 330) { B.x *= 330 / r; B.z *= 330 / r; }
    if (Math.abs(B.speed) > 2 && Math.random() < dt * Math.abs(B.speed) * 3) FX.wake(B.x - Math.sin(B.yaw) * B.model.len, B.z - Math.cos(B.yaw) * B.model.len);
    if (B.model.oars) B.model.oars.forEach((o, i) => { o.rotation.y = Math.sin(G.time * 5) * 0.5 * (i ? -1 : 1) * Math.min(1, Math.abs(B.speed) / 4); });
    seat(P, B.model.hero, true); P.pose = P.aimT > 0 ? 'aim' : G.state.boat < 2 ? 'sit' : '';
  }
  function seat(a, [x, y, z], hero) {
    const c = Math.cos(B.yaw), s = Math.sin(B.yaw), low = G.state.boat < 2;
    a.x = B.x + x * c + z * s; a.z = B.z - x * s + z * c; a.y = B.model.group.position.y + y - (low && a.aimT > 0 ? 0.3 : 0); a.vy = 0; a.walk = 0;
    if (!hero) { a.yaw = B.yaw; a.pose = low ? 'sit' : ''; }
  }

  // --- Crew, prisoners -------------------------------------------------------------------------------------
  let volley = 3;
  function updateCompany(dt) {
    const n = Rules.aboard(G.state), atHome = G.here === home;
    G.crew.forEach((c, i) => {
      if (i < n && P.mode === 'boat') { c.flop = 0; seat(c, B.model.seats[i]); }
      else if (c.cheer > 0) { c.cheer -= dt; A.settle(c, dt); c.pose = 'jump'; }
      else if (i < n) A.updateCrew(c, i, dt, G);
      else {  // no room on board: they work at the cabins, or dance (round the statue once there is one)
        const j = i - n, cab = j < 4 * G.state.up.cabane && home.spots['cabane' + ((j >> 2) + 1)], st = home.spots.statue1;
        let x, z, yaw, pose = 'dance';
        if (cab) { const c0 = Math.cos(cab.ry), s0 = Math.sin(cab.ry), lx = -1.2 + (j % 4) * 0.8, lz = 4.3; x = cab.x + lx * c0 + lz * s0; z = cab.z - lx * s0 + lz * c0; yaw = cab.ry + Math.PI; pose = Math.sin(G.time * 5 + j) > 0 ? 'raise' : 'strike'; }
        else if (G.state.up.statue) { const a = (j * 0.7 + G.time * 0.3) % A.TAU, r = 4.4 + (j % 3) * 1.3; x = st.x + Math.sin(a) * r; z = st.z + Math.cos(a) * r; yaw = angleTo({ x, z }, st); }
        else { [x, z] = home.at(150 + i * 22, 6.5); yaw = angleTo({ x, z }, home); }
        c.x = x; c.z = z; A.settle(c, dt); if (!(c.flop > 0)) { c.yaw = yaw; c.pose = pose; } else { c.flop -= dt; c.pose = 'flat'; }
      }
    });
    if (P.mode === 'foot' && n && !P.down) {
      volley -= dt;
      if (volley <= 0) {
        const foes = G.pirates.filter(p => (A.HUNTING.includes(p.state) || p.state === 'panic') && p.recent <= 0 && dist(P, p) < 16).sort((a, b) => (b.pot || 0) - (a.pot || 0) || dist(P, a) - dist(P, b));
        volley = foes.length ? 5.5 / Math.sqrt(n) : 0.6;
        const ready = G.crew.slice(0, n).filter(c => !(c.flop > 0));
        if (foes.length && ready.length) { const c = ready[Math.random() * ready.length | 0]; c.yaw = angleTo(c, foes[0]); c.aimT = 0.6; fire(c, foes[0], c.yaw, false); }
      }
    }
    // At sea the crew aboard shoot at pirate ships, slowly.
    if (P.mode === 'boat' && n && !P.down) {
      const sh = G.ships.filter(x => dist(x, B) < 22).sort((a, b) => dist(a, B) - dist(b, B))[0];
      if (sh && (volley -= dt) <= 0) { volley = 5.5 / Math.sqrt(n); const c = G.crew[Math.random() * n | 0]; fire(c, sh, angleTo(c, sh), false); }
    }
    G.prisoners.forEach((p, i) => {
      const cell = home.prison.cells[i], days = G.state.prison[i] / RULES.DAY; p.x = cell.x; p.z = cell.z; p.y = home.prison.y;
      // Day one: sulks with his back turned. Day two: looks at us. Then: jumps for joy.
      p.pose = days >= RULES.PRISON_DAYS ? 'jump' : days >= 1 ? '' : 'sulk';
      p.yaw = days >= 1 ? (atHome ? angleTo(p, P) : home.prison.ry) : home.prison.ry + Math.PI;
      if (days >= RULES.PRISON_DAYS) p.yaw = home.prison.ry;
    });
  }

  // --- Day and night ----------------------------------------------------------------------------------------
  const C = { day: new THREE.Color('#9fe0f5'), dusk: new THREE.Color('#ffb27a'), night: new THREE.Color('#33477f'), seaDay: new THREE.Color('#35bfd0'), seaNight: new THREE.Color('#2a6f9e'), sunDay: new THREE.Color('#fff2d6'), moon: new THREE.Color('#b9ccff'), storm: new THREE.Color('#6b7a88'), fog: new THREE.Color('#d6e4ea') };
  function updateSky() {
    const len = RULES.DAY, t = G.state.time % len, dark = len - (G.set.longNight ? 55 : RULES.NIGHT) / 90 * len, fadeT = len * 0.07;
    const n = t < fadeT && G.state.time > len / 2 ? 1 - t / fadeT : t > dark ? Math.min(1, (t - dark) / fadeT) : 0, dusk = 1 - Math.abs(n * 2 - 1);
    const night = t > dark + fadeT * 0.5; if (G.night && !night && G.mode === 'play') Sound.play('dawn'); G.night = night;
    scene.background.copy(C.day).lerp(C.night, n).lerp(C.dusk, dusk * 0.6); if (G.set.storm) scene.background.lerp(C.storm, 0.55);
    if (G.set.fog) scene.background.lerp(C.fog, 0.5 - n * 0.3);
    scene.fog.color.copy(scene.background); scene.fog.near = G.set.fog ? 28 : 150; scene.fog.far = G.set.fog ? 130 : 460;
    sea.material.color.copy(C.seaDay).lerp(C.seaNight, n); sun.color.copy(C.sunDay).lerp(C.moon, n);
    sun.intensity = 2.4 - n * 1.5; sky.intensity = 1.6 - n * 0.5;
    const a = 0.5 + t / len * 1.6; sun.position.set(P.x + Math.cos(a) * 60, 75, P.z + 40); sun.target.position.set(P.x, 0, P.z);
  }

  // --- Where to go, hints -----------------------------------------------------------------------------------------
  let wasReady = 0;
  function updateGoal() {
    // Home calls only for something affordable that was not on the bench at our last visit.
    const s = G.state, ready = Rules.readyCount(s), boatPart = RECIPES.some(r => !r.again && !benchSeen.has(r.id) && Rules.canCraft(s, r.id));
    if (ready > wasReady) Sound.play('bell'); wasReady = ready;
    G.here = ISLANDS.find(i => dist(i, P) < i.r + 14) || null;
    const busy = G.here && G.here.i && !Rules.isFree(s, G.here.i);
    const taken = ISLANDS.filter(i => i.i && !Rules.isFree(s, i.i)).sort((a, b) => dist(a, P) - dist(b, P))[0];
    // Keep the same village as goal while sailing, so that the light never jumps around.
    const chest = ISLANDS.filter(chestWaiting).sort((a, b) => dist(a, P) - dist(b, P))[0];
    if (!busy && (ready || boatPart)) G.goal = home;
    else if (busy) G.goal = G.here;
    else if (chest) G.goal = chest;
    else if (!G.goal || G.goal === home || Rules.isFree(s, G.goal.i)) G.goal = s.level === 1 && !s.beaten[1].length ? ISLANDS[1] : taken || null;
    const spot = G.goal === home ? (ready ? home.prison : home.bench) : G.goal && chestWaiting(G.goal) ? G.goal.chest : G.goal;
    beam.visible = !!G.goal && !busy && dist(spot, P) > 8; if (beam.visible) { beam.position.set(spot.x, 78, spot.z); beam.material.opacity = 0.22 + Math.sin(G.time * 3) * 0.07; }
    const few = busy ? G.pirates.filter(p => p.isl === G.here) : [];
    arrows.forEach((a, i) => { const p = few.length < 3 && few[i]; a.visible = !!p && P.mode === 'foot'; if (a.visible) { a.position.set(p.x, p.y + 3.2 + Math.sin(G.time * 5) * 0.25, p.z); a.rotation.y = G.time * 2; } });
    if (G.here !== lastHere) { if (G.here && G.mode === 'play') HUD.place(G.here.name); lastHere = G.here; }
    // A sleeping pirate cannot be shot, so show the hand when he is the one in front of us.
    const lazy = !G.target && G.hunters === 0 && few.some(p => A.ASLEEP.includes(p.state) && dist(p, P) < 9);
    HUD.hint(showBoat > 0 ? '' : learned.move < 1 && P.mode === 'boat' ? 'move' : learned.shoot < 2 && G.target ? 'shoot' : lazy ? 'hand' : '', G.touch);
  }
  let lastHere = null;

  // --- Camera -------------------------------------------------------------------------------------------------------
  const cam = { x: 0, y: 8, z: 0 }; let snap = true, camD = 7;
  function updateCamera(dt) {
    const sailing = P.mode === 'boat', big = G.state.boat > 1, eye = P.y + (P.pose === 'sit' ? 1.5 : 1.75);
    const first = G.firstPerson && !P.down && showBoat <= 0; P.rig.group.visible = !first && !(P.safe > 0 && P.safe < 2.9 && !P.down && Math.sin(G.time * 18) > 0.4); view.visible = first;
    const s = Math.sin(P.yaw), c = Math.cos(P.yaw), cp = Math.cos(P.pitch), sp = Math.sin(P.pitch);
    camera.fov += ((first ? 74 : 62) - camera.fov) * Math.min(1, dt * 8); camera.updateProjectionMatrix();
    if (first) { camera.position.set(P.x, eye, P.z); camera.lookAt(P.x + s * cp, eye - sp + 0.1, P.z + c * cp); view.position.z = -0.75 + Math.max(0, P.gunT) * 0.3; return; }
    if (showBoat > 0 && showAt) { const a = home.front + 0.6 + G.time * 0.2; camera.position.set(showAt.x + Math.sin(a) * 16, showAt.y + 9, showAt.z + Math.cos(a) * 16); camera.lookAt(showAt.x, showAt.y + 3, showAt.z); snap = true; return; }
    if (showBoat > 0) { camera.position.set(B.x + 13 + Math.sin(G.time) * 2, 9, B.z - 12); camera.lookAt(B.x, 3, B.z); snap = true; return; }
    const D = sailing ? (big ? 18 : 11) : 7, up = sailing ? (big ? 4 : 1.6) : 1.9, pitch = P.pitch + (sailing ? (big ? 0.42 : 0.22) : 0.14), k = Math.cos(pitch);
    // Come closer when a house or a hill is in the way.
    let d = 1.5; const isl = World.islandAt(P.x, P.z);
    for (; d < D; d += 0.4) {
      const q = { x: P.x - s * k * d, z: P.z - c * k * d }, y = P.y + up + Math.sin(pitch) * d;
      if (World.ground(q.x, q.z) + 0.4 > y || (isl && isl.solids.some(o => (o.r || 2.3) > 1.5 && y < 7.6 && Math.hypot(q.x - o.x, q.z - o.z) < (o.r || (o.hw + o.hd) / 2 + 0.5) + 0.3))) break;
    }
    camD += (d - camD) * (d < camD ? 1 - Math.exp(-18 * dt) : 1 - Math.exp(-4 * dt)); if (snap) camD = d;
    const tx = P.x, ty = P.y + up, tz = P.z, e = snap ? 1 : 1 - Math.exp(-16 * dt); snap = false;
    cam.x += (tx - cam.x) * e; cam.y += (ty - cam.y) * e; cam.z += (tz - cam.z) * e;
    const j = shake > 0 ? Math.sin(G.time * 70) * 0.15 : 0;
    camera.position.set(cam.x - s * k * camD + j, Math.max(World.WATER + 0.8, cam.y + Math.sin(pitch) * camD), cam.z - c * k * camD);
    camera.lookAt(cam.x + s * 3, cam.y + 0.2, cam.z + c * 3);
  }

  // --- Dizzy stars and sleep ------------------------------------------------------------------------------------------
  function headFx(p, dt) {
    if (p.state === 'stun') { const a = G.time * 5; for (let i = 0; i < 3; i++) if (Math.random() < dt * 22) FX.spawn({ x: p.x + Math.sin(a + i * 2.1) * 0.75, y: p.y + 1.9, z: p.z + Math.cos(a + i * 2.1) * 0.75, life: 0.3, size: 0.24, color: '#ffc93c' }); }
    if (p.state === 'sleep' && dist(p, P) < 25 && Math.random() < dt * 0.6) HUD.word('Zzz', { x: p.x, y: p.y - 0.8, z: p.z }, '#ffffff');
  }

  // --- One step of the world, also used by the tests -------------------------------------------------------------------
  function step(dt) {
    const s = G.state; G.time += dt; B.bob += dt * 1.6; clock.value = G.time; shake -= dt; showBoat -= dt;
    Rules.tick(s, dt); saveT += dt; if (saveT > 10) save();
    G.hunters = G.raised = 0; G.pirates.forEach(p => { if (A.HUNTING.includes(p.state)) G.hunters++; if (p.state === 'raise') G.raised++; });
    const tier = G.here ? Math.max(2, 1 + Math.ceil(G.here.i / 3)) : 2;   // 2, 3 then 4 as the islands get harder
    G.maxHunters = s.deaths >= RULES.DEATHS_PER_GAME - 1 ? 1 : Math.min(5, tier + (s.level > 2 ? 1 : 0)); G.maxRaised = s.level > 2 ? 2 : 1;
    placeBoat(); updateHero(dt); G.target = P.down ? null : pickTarget(); G.action = showBoat > 0 ? null : pickAction();
    G.pirates.forEach(p => { if (dist(p, P) < 85) { A.updatePirate(p, dt, G); headFx(p, dt); } });
    G.villagers.forEach(v => { if (dist(v, P) < 85) A.updateVillager(v, dt, G); });
    updateCompany(dt); updateShips(dt); updateBullets(dt); updateHouses(dt); updateGoal();
    Sound.fight(G.hunters > 0);
    if (winT > 0 && (winT -= dt) <= 0) win();
  }
  function decor(dt) {
    sea.position.x = Math.round(P.x / SEA) * SEA; sea.position.z = Math.round(P.z / SEA) * SEA;
    foam.material.opacity = 0.5 + Math.sin(G.time * 1.8) * 0.14; clouds.position.x = Math.sin(G.time * 0.01) * 60;
    ISLANDS.forEach(isl => {
      isl.flames[0].scale.y = 1 + Math.sin(G.time * 11 + isl.i) * 0.3; isl.flames[1].scale.y = 0.8 + Math.sin(G.time * 15) * 0.25; isl.flag.rotation.y = Math.sin(G.time * 1.7 + isl.i) * 0.35; if (isl.animate) isl.animate(G.time);
      if (isl.i === 5 && dist(isl, P) < 260 && Math.random() < dt * 5) { const [x, z] = isl.at(180, isl.r * 0.55); FX.spawn({ x, y: 14, z, vx: 1, vy: 4, life: 4, size: 2.2, color: '#8a8490' }); }
    });
    G.crates.forEach((c, i) => c.mesh.position.set(c.x, c.y + Math.sin(G.time * 2 + i) * 0.15, c.z));
    if (G.set.storm && G.mode === 'play') for (let i = 0; i < Math.round(dt * 360); i++) FX.spawn({ x: P.x + (Math.random() - 0.5) * 50, y: P.y + 14 + Math.random() * 6, z: P.z + (Math.random() - 0.5) * 50, vx: -3, vy: -32, life: 0.6, size: 0.12, color: '#d8ecff' });
    if (rockets > 0) { rocketT -= dt; if (rocketT <= 0) { rocketT = 0.35; rockets--; const a = Math.random() * 6.28, r = 14 + Math.random() * 14; FX.firework(P.x + Math.sin(a) * r, 16 + Math.random() * 10, P.z + Math.cos(a) * r); Sound.play('poof'); } }
    const t = G.target; ring.visible = !!t && G.mode === 'play'; if (ring.visible) { ring.position.set(t.x, t.kind === 'crate' || t.kind === 'ship' ? World.WATER + 0.3 : t.y + 0.12, t.z); const k = (t.kind === 'ship' ? 5 : t.kind === 'crate' ? 1.8 : 1.1) + Math.sin(G.time * 8) * 0.1; ring.scale.set(k, k, 1); }
    const far = (a, d) => { const on = dist(a, P) < d; a.rig.group.visible = on; if (on) A.animate(a, dt, G.time); };
    G.pirates.forEach(a => far(a, 130)); G.villagers.forEach(a => far(a, 130)); G.crew.forEach(a => far(a, 130)); G.prisoners.forEach(a => far(a, 90));
    A.animate(P, dt, G.time); updateSky(); FX.update(dt, P);
  }

  let prev = 0, times = [];
  function frame(now) {
    const dt = Math.min(0.05, (now - prev) / 1000 || 0.016);
    if (G.mode === 'play' && G.touch && !low) { times.push(now - prev); if (times.length === 180) { times.sort((a, b) => a - b); if (times[90] > 25) lowQuality(); times = []; } }
    prev = now;
    // Pause and the workbench show a still picture: draw it once, then spare the battery.
    const still = G.mode === 'pause' || G.mode === 'bench'; if (still && drawn) return; drawn = still;
    if (G.mode === 'play') step(dt);
    else if (G.mode === 'title' || G.mode === 'won') { G.time += dt; B.bob += dt * 1.6; clock.value = G.time; placeBoat(); if (P.mode === 'boat') seat(P, B.model.hero, true); G.target = null; }
    if (!still) decor(dt);
    if (G.mode === 'title') { const a = 2.5 + Math.sin(G.time * 0.1) * 0.5; P.pose = 'sit'; camera.position.set(B.x + Math.sin(a) * 15, 6, B.z - 10 + Math.cos(a) * 3); camera.lookAt(0, 4, -18); } else if (!still) updateCamera(dt);
    if (!$('hud').hidden) HUD.update(G, dt, camera);
    renderer.render(scene, camera);
  }

  populate(); startAtHome(true); readSave(); show('title');
  renderer.setAnimationLoop(frame);
  return Object.assign(G, { step, begin, act, shoot, keys, pause, resume, renderer, camera, save, populate, lowQuality });
})();
