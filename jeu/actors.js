// Everyone who walks: looks, animation, collisions, pirate behaviour, villagers, crew. Also the boats.
const Actors = (() => {
  const { box, pivot, character, pistol, hat } = Models;
  const SKIN = ['#f6cfa3', '#d99e6a', '#a86b3f', '#6e432a'], TAU = Math.PI * 2;
  const pick = (a, n) => a[((n % a.length) + a.length) % a.length];
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const angleTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z);

  // --- Looks -----------------------------------------------------------------
  const heroLook = { skin: SKIN[0], shirt: '#fff4e0', stripes: '#ff8a2a', vest: '#2aa7a1', pants: '#3a4f7a', hair: '#6b3f22', hat: 'bandana', hatColor: '#ff8a2a', hatTrim: '#ffffff' };
  function pirateLook(i, n) {
    const k = i * 5 + n * 3;
    return { skin: pick(SKIN, k + n), shirt: pick(['#5b4a6b', '#e9e2f2', '#6d5a3a', '#44506b'], k), stripes: k % 3 === 1 ? '#7b3fa0' : null, pants: '#3b3046', hair: pick(['#2b2030', '#7a3b1e', '#8d8d8d'], k), brows: true, beard: n % 2 === 0 ? pick(['#2b2030', '#7a3b1e', '#8d8d8d'], k) : null, patch: k % 4 === 1, peg: k % 5 === 2, fat: k % 3 === 0, hat: 'tricorn', hatColor: '#7b3fa0', hatTrim: '#e9d8ff' };
  }
  const crewLook = (n, captain) => ({ ...pirateLook(n, n + 1), brows: false, shirt: '#fff4e0', stripes: '#ff8a2a', pants: '#3a4f7a', hat: captain ? 'feather' : 'bandana', hatColor: captain ? '#3b1f4f' : '#ff8a2a', hatTrim: captain ? '#ffc93c' : '#ffffff' });
  const villagerLook = (i, n) => ({ skin: pick(SKIN, i + n * 2), shirt: pick(['#ffd166', '#7fd6c9', '#ff9db5', '#9ad27a', '#8ec5ff'], i * 2 + n), pants: pick(['#4f86c6', '#8a5a2b', '#5d8a4a'], i + n), hair: pick(['#c9742c', '#3a2a20', '#8d8d8d', '#e8c25a'], i + n * 3), bun: n === 1, hat: n === 2 ? 'bandana' : 'straw', hatColor: '#e8413c' });

  function make(look, x, z, yaw = 0) {
    const rig = character(look);
    return { rig, look, x, z, y: World.ground(x, z), vy: 0, yaw, pose: '', walk: 0, phase: Math.random() * 9, t: 0, spin: 0 };
  }

  // --- Animation: sines only, no skeleton ------------------------------------
  function animate(a, dt, time) {
    const r = a.rig, g = r.group, w = Math.min(1, a.walk / 4), s = Math.sin(a.phase) * 0.9 * w;
    a.phase += dt * (4 + a.walk * 1.7);
    r.legL.rotation.x = s; r.legR.rotation.x = -s;
    r.armL.rotation.set(-s, 0, -0.08); r.armR.rotation.set(s, 0, 0.08);
    r.body.rotation.set(0, 0, 0); r.head.rotation.set(0, 0, 0);
    let y = Math.abs(Math.cos(a.phase)) * 0.07 * w, tilt = 0, sy = 1 + Math.sin(time * 2.4 + a.phase * 0.02) * 0.012;
    const p = a.pose;
    if (p === 'aim') { r.armR.rotation.x = -1.5; }
    else if (p === 'swing') { r.armR.rotation.set(-1.4, 0, 0); r.body.rotation.y = 0.9 - a.poseT * 6; }
    else if (p === 'raise') { r.armR.rotation.x = -2.8; r.body.rotation.y = -0.35; r.body.rotation.x = -0.12; }
    else if (p === 'strike') { r.armR.rotation.x = -1.1; r.body.rotation.y = 0.8; r.body.rotation.x = 0.3; }
    else if (p === 'tired') { r.body.rotation.x = 0.5 + Math.sin(time * 9) * 0.05; }
    else if (p === 'jump') { y += Math.abs(Math.sin(time * 9)) * 0.6; r.armL.rotation.x = r.armR.rotation.x = -2.9; }
    else if (p === 'dance') { y += Math.abs(Math.sin(time * 6 + a.phase * 0.01)) * 0.45; r.armL.rotation.z = -2.2 + Math.sin(time * 6) * 0.5; r.armR.rotation.z = 2.2 + Math.sin(time * 6) * 0.5; r.body.rotation.y = Math.sin(time * 3) * 0.5; }
    else if (p === 'wave') { r.armR.rotation.z = 2.6 + Math.sin(time * 8) * 0.35; }
    else if (p === 'panic') { r.armL.rotation.x = -2.9 + Math.sin(time * 20) * 0.3; r.armR.rotation.x = -2.9 - Math.sin(time * 20) * 0.3; }
    else if (p === 'sit' || p === 'sleep' || p === 'stun') {
      y -= 0.42; r.legL.rotation.x = r.legR.rotation.x = -1.5;
      if (p !== 'sit') { r.head.rotation.x = 0.35; r.head.rotation.z = p === 'stun' ? Math.sin(time * 5) * 0.35 : 0.25; }
      if (p === 'sleep') sy = 1 + Math.sin(time * 2) * 0.05;
    } else if (p === 'sulk') { r.armL.rotation.set(-1.2, 0.8, 0); r.armR.rotation.set(-1.2, -0.8, 0); r.head.rotation.x = 0.2; }
    else if (p === 'flat') { tilt = -1.45; y += 0.25; r.armL.rotation.z = -1.4; r.armR.rotation.z = 1.4; }
    else if (p === 'swim') { tilt = 0.9; r.armL.rotation.x = -2 + Math.sin(time * 7) * 0.9; r.armR.rotation.x = -2 - Math.sin(time * 7) * 0.9; }
    if (a.spin > 0) a.spin = Math.max(0, a.spin - dt * 14);
    const k = a.size || 1;
    g.position.set(a.x, a.y + y * k, a.z); g.rotation.set(tilt, a.yaw + a.spin, 0, 'YXZ'); g.scale.set(k, sy * k, k);
  }

  // --- Collisions ------------------------------------------------------------
  function pushOut(a, r, round) {
    const isl = World.islandAt(a.x, a.z); if (!isl) return;
    for (const s of isl.solids) {
      const dx = a.x - s.x, dz = a.z - s.z;
      if (s.r || round) {
        const R = (s.r || 3) + r, d = Math.hypot(dx, dz) || 0.01;
        if (d < R) { a.x = s.x + dx / d * R; a.z = s.z + dz / d * R; }
      } else {
        const c = Math.cos(s.ry), n = Math.sin(s.ry), lx = dx * c - dz * n, lz = dx * n + dz * c, px = s.hw + r - Math.abs(lx), pz = s.hd + r - Math.abs(lz);
        if (px > 0 && pz > 0) {
          const ox = px < pz ? Math.sign(lx || 1) * px : 0, oz = px < pz ? 0 : Math.sign(lz || 1) * pz;
          a.x += ox * c + oz * n; a.z += -ox * n + oz * c;
        }
      }
    }
  }
  // Slides along obstacles and climbs one block by itself.
  function move(a, dx, dz, { swim = false, r = 0.4, round = false } = {}) {
    const ox = a.x, oz = a.z, base = Math.max(a.y, 0) + 1.15;
    const can = (x, z) => { const g = World.ground(x, z); return g === 0 ? swim : g <= base; };
    if (can(a.x + dx, a.z)) a.x += dx;
    if (can(a.x, a.z + dz)) a.z += dz;
    pushOut(a, r, round);
    if (!can(a.x, a.z)) { a.x = ox; a.z = oz; }
    return Math.hypot(a.x - ox, a.z - oz);
  }
  function settle(a, dt) {
    const g = World.ground(a.x, a.z), floor = g || World.WATER - 1.25;
    if (a.vy > 0 || a.y > floor + 0.05) { a.vy -= 24 * dt; a.y += a.vy * dt; if (a.y <= floor) { a.y = floor; a.vy = 0; return true; } }
    else { a.vy = 0; a.y += (floor - a.y) * Math.min(1, dt * 14); }
    return false;
  }
  function turn(a, to, speed, dt) { a.yaw += Math.max(-speed * dt, Math.min(speed * dt, wrap(to - a.yaw))); }

  // --- Pirates ---------------------------------------------------------------
  const PACK = { bois: g => { for (let i = 0; i < 3; i++) box(g, '#b57a45', 0.18, 1.1, 0.14, -0.22 + i * 0.22, 0.4, 0); }, tissu: g => box(g, '#d9383a', 0.9, 0.34, 0.34, 0, 0.45, 0), fer: g => box(g, '#9fb0bd', 0.56, 0.5, 0.34, 0, 0.35, 0) };

  function makePirate(isl, n, level) {
    const p = make(pirateLook(isl.i, n), isl.x, isl.z), total = Rules.pirateCount(isl.i, level);
    Object.assign(p, { isl, n, kind: 'pirate', state: 'patrol', slaps: 0, recent: 0, stuck: 0, alert: false, ring: 7 + (n % 3) * 1.7, angle: n / total * TAU, dir: n % 2 ? 1 : -1 });
    // Some walk around the village, some sit by the fire, some guard the doors.
    p.post = n % 2 === 0 ? 'walk' : ['walk', 'fire', 'door'][isl.i % 3];
    p.loot = Rules.lootOf(isl.i, n);
    const back = pivot(p.rig.body, 0, 0, p.look.fat ? -0.46 : -0.36); PACK[p.loot](back);
    p.fist = box(p.rig.armR, '#e8413c', 0.75, 0.85, 0.4, 0, -0.75, 0); p.fist.visible = false;
    if (Rules.isCaptain(isl.i, n, level)) addCaptainHat(p, Rules.settings(level).king);
    else if (Rules.hasPot(isl.i, n, level)) addPot(p);
    let pos = [isl.x + Math.sin(p.angle) * p.ring, isl.z + Math.cos(p.angle) * p.ring];
    if (p.post === 'fire') pos = [isl.x + Math.sin(p.angle) * 2.6, isl.z + Math.cos(p.angle) * 2.6];
    if (p.post === 'door') pos = isl.at([-110, -55, 55, 110][n % 4], 9.4);
    if (isl.i === 1 && n === 0) { p.post = 'beach'; pos = isl.at(0, isl.r - 6); }
    if (isl.i === 1 && n === 2 && level === 1) { p.post = 'nap'; pos = isl.at(-28, 8); p.state = 'sleep'; }
    [p.x, p.z] = pos; p.hx = p.x; p.hz = p.z; p.y = World.ground(p.x, p.z);
    p.yaw = p.post === 'fire' || p.post === 'beach' ? angleTo(p, isl) : isl.front;
    return p;
  }
  function addPot(p) {
    p.pot = 2; p.rig.hat.visible = false;
    const g = p.potMesh = pivot(p.rig.head, 0, 0.5, 0);
    box(g, '#6b7280', 0.86, 0.55, 0.8, 0, 0.16, 0); box(g, '#9fb0bd', 0.96, 0.1, 0.9, 0, -0.1, 0); box(g, '#4b4f58', 0.16, 0.14, 0.3, 0.52, 0.2, 0); box(g, '#4b4f58', 0.16, 0.14, 0.3, -0.52, 0.2, 0);
  }
  // The captain is taller and wears a big feathered hat that takes several hits; the king has a crown on it.
  function addCaptainHat(p, king) {
    p.captain = true; p.size = 1.35; p.pot = king ? RULES.KING_HAT : RULES.CAPTAIN_HAT; p.rig.hat.visible = false;
    const g = p.potMesh = pivot(p.rig.head, 0, 0.6, 0); g.scale.setScalar(1.45); hat(g, 'feather', '#3b1f4f', '#ffc93c');
    if (king) { box(g, '#ffc93c', 0.6, 0.25, 0.5, 0, 0.5, 0); for (const x of [-0.22, 0, 0.22]) box(g, '#ffc93c', 0.12, 0.22, 0.12, x, 0.72, 0.18); box(g, '#e8413c', 0.12, 0.12, 0.06, 0, 0.5, 0.26); }
    p.fist.scale.setScalar(1.2);
  }
  function dropPot(p) {
    p.pot = 0; p.rig.hat.visible = true; p.potMesh.removeFromParent();
    FX.toss(p.potMesh, p.x, p.y + 2.2, p.z, 7);
  }

  function setState(p, state, t = 0) { p.state = state; p.t = t; p.fist.visible = state === 'raise' || state === 'strike'; }
  const HUNTING = ['surprised', 'chase', 'raise', 'strike', 'breath', 'shaken'];
  const ASLEEP = ['sleep', 'stun'];

  function updatePirate(p, dt, G) {
    const P = G.player, d = dist(p, P), reach = P.mode === 'foot' && !P.swim && !P.down && Math.abs(P.y - p.y) < 3.5;
    p.t -= dt; p.recent -= dt; p.walk = 0; p.pose = '';
    const go = (x, z, speed) => {
      const a = Math.atan2(x - p.x, z - p.z); turn(p, a, 9, dt);
      const done = move(p, Math.sin(a) * speed * dt, Math.cos(a) * speed * dt, { round: true });
      p.walk = speed; p.stuck = done < speed * dt * 0.3 ? p.stuck + dt : 0;
    };
    if (p.recent <= 0 && p.state !== 'stun') p.slaps = 0;
    switch (p.state) {
      case 'sleep':
        p.pose = 'sleep';
        if (p.post !== 'nap' && !G.night) setState(p, 'patrol');
        break;
      case 'patrol': {
        // At night every other pirate sleeps: the hour of captures.
        if (G.night && p.n % 2 === 1) { setState(p, 'sleep'); break; }
        if (reach && (d < 15 || p.alert) && G.hunters < G.maxHunters) { setState(p, 'surprised', 0.5); G.hunters++; G.say('!', p, '#ff8a2a'); break; }
        if (p.post === 'walk' || p.post === 'nap') {
          p.angle += p.dir * dt * 2.2 / p.ring;
          const x = p.isl.x + Math.sin(p.angle) * p.ring, z = p.isl.z + Math.cos(p.angle) * p.ring;
          if (Math.hypot(x - p.x, z - p.z) > 0.4) go(x, z, Math.hypot(x - p.x, z - p.z) > 2 ? 3 : 2.2);
          if (p.stuck > 1.5) { p.stuck = 0; p.dir *= -1; }
        } else if (Math.hypot(p.hx - p.x, p.hz - p.z) > 0.6 && p.stuck < 2) go(p.hx, p.hz, 2.5);
        else { if (p.post === 'fire') p.pose = 'sit'; turn(p, p.post === 'door' ? p.isl.front + Math.sin(G.time * 0.7 + p.n) * 1.2 : angleTo(p, p.isl), 3, dt); }
        break;
      }
      case 'surprised': p.pose = 'jump'; turn(p, angleTo(p, P), 12, dt); if (p.t <= 0) setState(p, 'chase'); break;
      case 'chase':
        if (!reach || d > 22) { p.alert = false; setState(p, 'patrol'); break; }
        if (d < 1.9) { turn(p, angleTo(p, P), 9, dt); if (G.raised < G.maxRaised) { G.raised++; setState(p, 'raise', 0.7); Sound.play('raise'); } }
        else go(P.x, P.z, 5.3);
        if (p.stuck > 2) { p.stuck = 0; p.alert = false; setState(p, 'patrol'); }
        break;
      case 'raise': p.pose = 'raise'; turn(p, angleTo(p, P), 3, dt); if (p.t <= 0) { setState(p, 'strike', 0.18); Sound.play('whoosh'); if (reach && d < 2.5 && Math.abs(wrap(angleTo(p, P) - p.yaw)) < 0.95) G.slapPlayer(p); } break;
      case 'strike': p.pose = 'strike'; if (p.t <= 0) setState(p, 'breath', 1); break;
      case 'breath': p.pose = 'tired'; if (p.t <= 0) setState(p, 'chase'); break;
      case 'shaken': if (p.t <= 0) setState(p, 'chase'); break;
      case 'stun': p.pose = 'stun'; if (p.t <= 0) { p.slaps = 0; setState(p, 'chase'); } break;
      case 'panic': {
        p.pose = 'panic'; const a = angleTo(p.fire, p) + dt * 2.2;
        go(p.fire.x + Math.sin(a + 0.4) * 5, p.fire.z + Math.cos(a + 0.4) * 5, 5);
        if (p.t <= 0) setState(p, 'patrol'); break;
      }
    }
    // Knock-back slides to a stop.
    if (p.kx || p.kz) { move(p, p.kx * dt, p.kz * dt, { round: true }); const k = Math.exp(-6 * dt); p.kx *= k; p.kz *= k; if (Math.hypot(p.kx, p.kz) < 0.2) p.kx = p.kz = 0; }
    settle(p, dt);
  }
  function knock(a, from, force) { const t = angleTo(from, a); a.kx = Math.sin(t) * force; a.kz = Math.cos(t) * force; }

  // --- Villagers and crew who get slapped for fun: they always get up --------
  function flop(v, G) {
    if (v.flop > 0) return;
    v.flop = 2.2; v.spin = TAU * 2; Sound.play('slap'); G.say('PAF !', v, '#ffc93c'); FX.hit(v.x, v.y + 1.5, v.z);
  }
  function updateFlop(v, dt) {
    if (!(v.flop > 0)) return false;
    v.flop -= dt; v.walk = 0; v.pose = v.spin > 0.5 ? '' : 'flat';
    if (v.flop <= 0) { v.vy = 6; v.y += 0.1; Sound.play('boing'); }
    return true;
  }
  function makeVillager(isl, n) {
    const [x, z] = isl.at([-55, 55, 110][n], 8.8), v = make(villagerLook(isl.i, n), x, z, isl.front);
    return Object.assign(v, { isl, kind: 'villager', hx: x, hz: z });
  }
  function updateVillager(v, dt, G) {
    settle(v, dt);
    if (updateFlop(v, dt)) return;
    const free = Rules.isFree(G.state, v.isl.i), P = G.player, near = dist(v, P) < 30;
    v.walk = 0;
    if (free && v.isl.party > 0 && dist(v, P) > 3 && P.mode === 'foot') { v.yaw = angleTo(v, P); move(v, Math.sin(v.yaw) * 5 * dt, Math.cos(v.yaw) * 5 * dt); v.walk = 5; v.pose = ''; return; }
    if (near) turn(v, angleTo(v, P), 5, dt);
    v.pose = free ? 'dance' : near ? 'wave' : '';
  }

  // Crew walk on both sides of the hero, never between him and the camera.
  const SIDES = [[-1.9, 0.3], [1.9, 0.3], [-3.5, -0.4], [3.5, -0.4], [-5, 0.5], [5, 0.5], [-2.7, -1.6], [2.7, -1.6]];   // as many as places aboard
  function updateCrew(c, i, dt, G) {
    settle(c, dt);
    if (updateFlop(c, dt)) return;
    c.pose = c.aimT > 0 ? 'aim' : ''; c.aimT -= dt; c.walk = 0;
    const P = G.player, [side, ahead] = SIDES[i], s = Math.sin(P.yaw), k = Math.cos(P.yaw);
    const to = { x: P.x - k * side + s * ahead, z: P.z + s * side + k * ahead }, d = dist(c, to);
    // Stuck behind a house: no path finding, he simply pops up next to us.
    if (d > 13) { FX.poof(c.x, c.y, c.z); c.x = P.x; c.z = P.z; c.y = P.y; return; }
    if (d > 0.5) { const v = Math.min(9, d * 4); move(c, (to.x - c.x) / d * v * dt, (to.z - c.z) / d * v * dt, { swim: true, r: 0.3 }); c.walk = v; if (c.aimT <= 0) turn(c, angleTo(c, to), 12, dt); }
    else if (c.aimT <= 0) turn(c, P.yaw, 6, dt);
    if (!World.ground(c.x, c.z)) c.pose = 'swim';
  }

  // --- Boats: 0 rowing boat, 1 sail, 2 big ship, 3 big ship with flag --------
  // up: the parts built at the port, drawn on the big ship only. enemy: a pirate ship.
  function boat(stage, up = {}, enemy = false) {
    const g = new THREE.Group(), W = enemy ? '#5a4636' : '#9c6b3c', D = enemy ? '#3e3026' : '#7a4f2a', L = '#c08a50', sail = enemy ? '#4b2e6b' : up.voiles ? '#ffd23f' : '#fff8ea';
    const b = { group: g, seats: [], len: stage < 2 ? 2.6 : 5, stage };
    if (stage < 2) {
      box(g, W, 2, 0.4, 4, 0, 0.1, 0); box(g, D, 0.25, 0.7, 4.2, -1.05, 0.5, 0); box(g, D, 0.25, 0.7, 4.2, 1.05, 0.5, 0);
      box(g, D, 2, 0.8, 0.3, 0, 0.5, -2.1); box(g, D, 1.5, 0.9, 0.6, 0, 0.55, 2.2); box(g, D, 0.8, 1, 0.5, 0, 0.65, 2.65);
      box(g, L, 1.9, 0.14, 0.6, 0, 0.6, -0.6); box(g, L, 1.9, 0.14, 0.6, 0, 0.6, 1.1);
      b.hero = [0, 0.75, -0.6]; b.seats = [[0, 0.75, 1.1]];
      if (!stage) { b.oars = [-1, 1].map(s => { const o = pivot(g, s * 1.1, 0.9, 0); box(o, L, 2.6, 0.12, 0.12, s * 1.1, -0.2, 0).rotation.z = -s * 0.25; box(o, L, 0.7, 0.08, 0.4, s * 2.5, -0.55, 0); return o; }); }
      else { box(g, D, 0.22, 6, 0.22, 0, 3, 0.4); b.sail = box(g, sail, 2.8, 2.8, 0.12, 0, 4, 0.6); box(g, '#ff8a2a', 2.82, 0.6, 0.14, 0, 4, 0.6); box(g, D, 3.2, 0.16, 0.16, 0, 5.5, 0.5); }
    } else {
      box(g, W, 3.6, 1.2, 8, 0, 0.5, -0.4); box(g, W, 2.6, 1.2, 1.6, 0, 0.6, 4); box(g, W, 1.4, 1.3, 1.2, 0, 0.75, 5);
      box(g, L, 3.4, 0.14, 8, 0, 1.15, -0.4); for (const s of [-1, 1]) { box(g, D, 0.22, 0.7, 8, s * 1.8, 1.5, -0.4); box(g, enemy ? '#7b3fa0' : '#ff8a2a', 0.06, 0.3, 8, s * 1.84, 0.75, -0.4); }
      box(g, W, 3.8, 1.5, 2, 0, 1.6, -4); box(g, L, 3.8, 0.14, 2, 0, 2.4, -4); box(g, D, 3.8, 0.6, 0.2, 0, 2.7, -5); [-0.9, 0.9].forEach(x => box(g, '#fff3c4', 0.7, 0.6, 0.1, x, 1.7, -5.02, { emissive: '#ffcf5c', emissiveIntensity: 0.5 }));
      box(g, D, 0.34, 9, 0.34, 0, 5.4, 0.4); box(g, D, 4.8, 0.2, 0.2, 0, 8.6, 0.5); b.sail = box(g, sail, 4.4, 4.2, 0.14, 0, 6.4, 0.65); box(g, enemy ? '#e9d8ff' : '#ff8a2a', 4.42, 0.9, 0.16, 0, 6.4, 0.65);
      b.hero = [0, 2.5, -4]; b.seats = [[-1, 1.25, 1.6], [1, 1.25, 1.6], [-1, 1.25, -1.2], [1, 1.25, -1.2], [0, 1.25, 3]];
      if (up.cale) b.seats.push([-1, 1.25, 0.2], [1, 1.25, 0.2], [0, 1.25, -2.4]);
      // Cannons poke out of both sides; the second set doubles them.
      const guns = enemy ? 2 : up.canons ? up.canons * 2 : 0;
      for (let i = 0; i < guns; i++) for (const s of [-1, 1]) {
        const z = guns > 1 ? 2.2 - i * 5.4 / (guns - 1) : 0.5;
        box(g, '#2b2f38', 1.1, 0.5, 0.5, s * 1.95, 1.55, z); box(g, '#4b4f58', 0.2, 0.62, 0.62, s * 2.5, 1.55, z);
      }
      if (up.coque) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(g, '#9fb0bd', 0.12, 0.8, 1.7, s * 1.86, 0.45, 2.6 - i * 2.1, { emissive: '#30363d', emissiveIntensity: 0.2 });
      if (enemy) { box(g, '#7b3fa0', 1.8, 1.1, 0.08, 0.95, 10.1, 0.4); box(g, '#e9d8ff', 0.5, 0.5, 0.12, 0.9, 10.1, 0.4); }
      if (stage > 2 && !enemy) {
        box(g, D, 0.28, 6, 0.28, 0, 4, 3.4); box(g, sail, 3.2, 2.6, 0.14, 0, 5.2, 3.6); box(g, '#2aa7a1', 3.22, 0.6, 0.16, 0, 5.2, 3.6);
        box(g, '#ff8a2a', 1.8, 1.1, 0.08, 0.95, 10.1, 0.4); box(g, '#ffffff', 0.5, 0.5, 0.12, 0.9, 10.1, 0.4);
        const h = pivot(g, 0, 1.6, 5.9); box(h, '#ffc93c', 0.8, 0.9, 0.9); box(h, '#ffc93c', 0.5, 0.4, 0.6, 0, -0.1, 0.7); box(h, '#1e2b3a', 0.14, 0.14, 0.1, -0.2, 0.2, 0.46); box(h, '#1e2b3a', 0.14, 0.14, 0.1, 0.2, 0.2, 0.46);
      }
    }
    return b;
  }

  return { SKIN, TAU, wrap, dist, angleTo, heroLook, pirateLook, crewLook, make, animate, move, settle, turn, pushOut, knock, makePirate, dropPot, setState, HUNTING, ASLEEP, updatePirate, flop, makeVillager, updateVillager, updateCrew, boat, pistol };
})();
