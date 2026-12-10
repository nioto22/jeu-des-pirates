// Looks of the ten islands: palette, trees and one big landmark each, visible from afar.
const LOOKS = [
  { grass: '#86cf63', sand: '#f6dfa0', side: '#c9a66b', roofs: ['#2aa7a1'], walls: ['#fff1d6'], trees: ['palm'] },
  { grass: '#8ccb5e', sand: '#f6dfa0', side: '#c9a66b', roofs: ['#e2703a', '#f2a541'], walls: ['#fff1d6', '#ffe0b5'], trees: ['palm'], mark: 'coconut' },
  { grass: '#6fbf4b', sand: '#e8d9a8', side: '#a9825a', roofs: ['#d9483b', '#e8734f'], walls: ['#fffaf0', '#f3e2c7'], trees: ['tree', 'flowers'], mark: 'windmill' },
  { grass: '#c98a3c', sand: '#e3c08a', side: '#8f5e2c', roofs: ['#7a4b2a', '#95592c'], walls: ['#f7dfb2', '#eec98f'], trees: ['tree'], leaf: '#e8762c', mark: 'pumpkin' },
  { grass: '#f2f8fc', sand: '#bfe0ee', side: '#9cc6da', roofs: ['#4a7fb5', '#3f6ea0'], walls: ['#d9a877', '#c9945f'], trees: ['pine'], snow: true, mark: 'snowman' },
  { grass: '#5a4f60', sand: '#3d3745', side: '#2f2b36', roofs: ['#a83a2e', '#c14b36'], walls: ['#b9a59a', '#a08f88'], trees: ['rock'], rock: '#2f2b36', mark: 'volcano', hills: [[0, -15, 14, 13]] },
  { grass: '#f7a8c9', sand: '#fff0d6', side: '#e58bb3', roofs: ['#7fd6c9', '#ffd166'], walls: ['#fffdf7', '#ffe3ef'], trees: ['lolly'], mark: 'lollipop' },
  { grass: '#7c8c9a', sand: '#a9b4b8', side: '#5d6a76', roofs: ['#3f4a5c', '#4d5a6e'], walls: ['#a7a39a', '#8f8d88'], trees: ['dead', 'lantern'], mark: 'wreck' },
  { grass: '#e0a35a', sand: '#f3d39a', side: '#b87738', roofs: ['#b5552f', '#c96a3d'], walls: ['#f5d6a4', '#ecc184'], trees: ['cactus'], mark: 'arch' },
  { grass: '#5e7a4a', sand: '#8a8172', side: '#5b5347', roofs: ['#4b2e6b', '#5a3880'], walls: ['#8d8478', '#7a7268'], trees: ['stake', 'barrel'], mark: 'tower' },
];
ISLANDS.forEach((isl, i) => { const L = LOOKS[i]; Object.assign(isl, { i, seed: i * 1.7 + 1, palette: L, look: L, hills: [] }); });

const Islands = (() => {
  const { box, pivot, bake } = Models, { P, hash } = World;

  Object.assign(P, {
    flowers(g) { ['#ff5d8f', '#ffd23f', '#ffffff', '#ff8a2a'].forEach((c, i) => { const x = (i % 2) * 0.9 - 0.4, z = (i >> 1) * 0.9 - 0.4; box(g, '#3f8f3a', 0.1, 0.5, 0.1, x, 0.25, z); box(g, c, 0.34, 0.2, 0.34, x, 0.55, z); }); },
    lolly(g, o) { box(g, '#ffffff', 0.2, 2.4, 0.2, 0, 1.2, 0); const c = ['#ff5d8f', '#7fd6c9', '#ffd166'][o.n % 3]; box(g, c, 1.5, 1.5, 0.4, 0, 3, 0); box(g, '#ffffff', 0.9, 0.9, 0.46, 0, 3, 0); box(g, c, 0.4, 0.4, 0.52, 0, 3, 0); },
    dead(g) { box(g, '#4d4640', 0.5, 3, 0.5, 0, 1.5, 0); const a = box(g, '#4d4640', 0.25, 1.6, 0.25, 0.6, 2.8, 0); a.rotation.z = -0.8; const b = box(g, '#4d4640', 0.25, 1.4, 0.25, -0.5, 3.2, 0); b.rotation.z = 0.7; },
    lantern(g) { box(g, '#4d4640', 0.2, 2.2, 0.2, 0, 1.1, 0); box(g, '#ffe08a', 0.5, 0.6, 0.5, 0, 2.4, 0, { emissive: '#ffc93c', emissiveIntensity: 0.9 }); box(g, '#2f3640', 0.6, 0.12, 0.6, 0, 2.75, 0); },
    stake(g) { for (let i = -1; i <= 1; i++) { const s = box(g, '#8a6a45', 0.35, 2.4, 0.35, i * 0.6, 1.1, 0); s.rotation.z = i * 0.12; box(g, '#d8c3a0', 0.2, 0.4, 0.2, i * 0.75, 2.4, 0); } },
  });

  // Landmarks stand on the plateau, at the back of the village, facing the village (+z).
  const MARKS = {
    coconut(g) { box(g, '#8d99ae', 7, 2.5, 6, 0, 1.2, 0); box(g, '#6b4423', 7, 6, 7, 0, 6, 0); box(g, '#7a5230', 6, 7.4, 6, 0, 6, 0); box(g, '#7a5230', 8, 4.4, 5.6, 0, 6, 0); [[-1.2, 7.4], [1.2, 7.4], [0, 5.4]].forEach(([x, y]) => box(g, '#2f1d10', 1.2, 1.2, 0.4, x, y, 3.5)); },
    windmill(g, isl) {
      [[6, 0], [5.4, 3], [4.8, 6], [4.2, 9]].forEach(([w, y]) => box(g, '#fff8ea', w, 3, w, 0, y + 1.5, 0)); box(g, '#d9483b', 5, 1.2, 5, 0, 12.5, 0); box(g, '#d9483b', 3, 1.2, 3, 0, 13.6, 0); box(g, '#5a3a22', 1.8, 2.8, 0.2, 0, 1.4, 3.05);
      isl.moving = w => { const b = pivot(w, 0, 11, 2.6); for (let i = 0; i < 4; i++) { const a = pivot(b, 0, 0, 0); a.rotation.z = i * Math.PI / 2; box(a, '#7a5230', 0.3, 6.5, 0.2, 0, 3.2, 0); box(a, '#ffffff', 1.6, 5, 0.12, 0.9, 3.8, 0); } return t => { b.rotation.z = t * 0.6; }; };
    },
    pumpkin(g) { const o = '#f07f1f', d = '#d96a12'; box(g, o, 9, 7, 8, 0, 4, 0); box(g, d, 7, 8, 7, 0, 4, 0); box(g, d, 10, 5, 6, 0, 4, 0); box(g, '#4f7a35', 1.2, 2.2, 1.2, 0.3, 9, 0); const l = { emissive: '#ffc93c', emissiveIntensity: 0.8 }; box(g, '#ffe08a', 1.6, 1.6, 0.4, -2, 5.6, 4.05, l); box(g, '#ffe08a', 1.6, 1.6, 0.4, 2, 5.6, 4.05, l); box(g, '#ffe08a', 5, 1, 0.4, 0, 2.6, 4.05, l); box(g, '#ffe08a', 1, 1, 0.4, -2.8, 3.4, 4.05, l); box(g, '#ffe08a', 1, 1, 0.4, 2.8, 3.4, 4.05, l); },
    snowman(g) { box(g, '#ffffff', 7, 5.5, 7, 0, 2.7, 0); box(g, '#ffffff', 5.2, 4.2, 5.2, 0, 7.3, 0); box(g, '#ffffff', 3.8, 3.4, 3.8, 0, 11, 0); box(g, '#2b2f38', 4.6, 0.5, 4.6, 0, 12.9, 0); box(g, '#2b2f38', 2.8, 2.4, 2.8, 0, 14.2, 0); box(g, '#ff8a2a', 0.6, 0.6, 2, 0, 11, 2.6); [-0.9, 0.9].forEach(x => box(g, '#2b2f38', 0.6, 0.6, 0.3, x, 11.8, 1.9)); box(g, '#e8413c', 4.4, 0.8, 4.4, 0, 9.4, 0); [6, 7.4].forEach(y => box(g, '#2b2f38', 0.6, 0.6, 0.3, 0, y, 2.65)); },
    volcano(g) { const l = { emissive: '#ff5a1f', emissiveIntensity: 1 }; box(g, '#ff7a2a', 5, 1.2, 5, 0, 12.6, 0, l); [[11.2, 2.6], [10.2, 3.7], [9.2, 4.8], [8.2, 5.9], [7.2, 7], [6.2, 8]].forEach(([y, z], i) => box(g, i % 2 ? '#ff7a2a' : '#ffa53a', 1.6, 1.3, 1.6, (i % 3 - 1) * 0.4, y, z, l)); },
    lollipop(g) { box(g, '#ffffff', 0.9, 8, 0.9, 0, 4, 0); ['#ff5d8f', '#ffffff', '#ff5d8f', '#ffffff', '#ff5d8f'].forEach((c, i) => { const w = 8 - i * 1.6, d = 1 + i * 0.12; box(g, c, w, w * 0.7, d, 0, 11.5, 0); box(g, c, w * 0.7, w, d, 0, 11.5, 0); }); },
    wreck(g) { const h = pivot(g, 0, 4, 0); h.rotation.x = -0.75; box(h, '#6b5844', 5, 10, 3.4, 0, 1, 0); box(h, '#574736', 3.6, 3, 3, 0, 7, 0); box(h, '#7d6750', 5.6, 0.6, 4, 0, -2, 0); box(h, '#7d6750', 5.6, 0.6, 4, 0, 2.5, 0); const m = box(g, '#574736', 0.6, 14, 0.6, 0, 7, 2); m.rotation.z = 0.3; box(g, '#c9c5ba', 4, 4, 0.15, -2.2, 9.5, 2).rotation.z = 0.3; },
    arch(g) { const c = '#b5552f', d = '#c96a3d'; box(g, c, 3.4, 11, 3.6, -4.6, 5.5, 0); box(g, d, 3.8, 9, 3.2, 4.6, 4.5, 0); box(g, d, 13, 3, 3.4, 0, 11.6, 0); box(g, c, 9, 1.6, 3, 0.6, 13.6, 0); },
    tower(g) { const c = '#7a7268'; box(g, c, 6, 13, 6, 0, 6.5, 0); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; box(g, '#8d8478', 2, 1.6, 2, Math.sin(a + 0.785) * 3.6, 13.8, Math.cos(a + 0.785) * 3.6); } box(g, '#5a3a22', 2.2, 3.4, 0.2, 0, 1.7, 3.05); box(g, '#7a5230', 0.3, 8, 0.3, 0, 17, 0); box(g, '#7b3fa0', 5, 3, 0.15, 2.6, 19, 0); box(g, '#f3e9ff', 1, 0.5, 0.25, 1.8, 19.4, 0); box(g, '#f3e9ff', 1, 0.5, 0.25, 3.4, 19.4, 0); box(g, '#f3e9ff', 2, 0.4, 0.25, 2.6, 18.4, 0); },
  };

  const built = [];
  function buildAll(scene) { ISLANDS.forEach(isl => built.push(build(scene, isl))); }

  function build(scene, isl) {
    const look = isl.look, home = isl.i === 0;
    // The front of a village looks towards home, where the player arrives from.
    isl.front = home ? Math.PI : Math.atan2(-isl.x, -isl.z);
    const at = (deg, d) => { const a = isl.front + deg * Math.PI / 180; return [isl.x + Math.sin(a) * d, isl.z + Math.cos(a) * d]; };
    isl.at = at;
    if (look.hills) { const [x, z] = at(180, isl.r * 0.55); isl.hills = look.hills.map(h => [x - isl.x, z - isl.z, h[2], h[3]]); }
    World.buildHeights(isl);
    const root = new THREE.Group(); scene.add(root); isl.root = root;
    const t = World.terrainMesh(isl); t.position.set(isl.x, 0, isl.z); root.add(t);
    isl.solids = []; isl.houses = []; isl.villagers = [];
    const place = (g, x, z, ry = 0) => { g.position.set(x, World.ground(x, z), z); g.rotation.y = ry; return g; };
    const faceCentre = (x, z) => Math.atan2(isl.x - x, isl.z - z);
    const statics = new THREE.Group();

    (home ? [0] : [-110, -55, 55, 110]).forEach((deg, i) => {
      const [x, z] = home ? at(180, 15) : at(deg, 13);
      const ry = faceCentre(x, z), g = bake(World.house(isl, i));
      place(g, x, z, ry); root.add(g);
      const solid = { x, z, ry, hw: 2.15, hd: 2.15 };
      isl.solids.push(solid); isl.houses.push({ g, x, z, ry, y: g.position.y, burn: -1, isl });
    });

    if (look.mark) {
      const g = new THREE.Group(), [x, z] = at(180, isl.r * 0.55), ry = faceCentre(x, z);
      MARKS[look.mark](g, isl);
      g.position.set(x, look.mark === 'volcano' ? 2 : World.ground(x, z), z); g.rotation.y = ry; statics.add(g);
      if (look.mark === 'arch') for (const s of [-4.6, 4.6]) isl.solids.push({ x: x + Math.cos(ry) * s, z: z - Math.sin(ry) * s, r: 2.1 });
      else if (look.mark !== 'volcano') isl.solids.push({ x, z, r: look.mark === 'lollipop' ? 1 : 4.2 });
      if (isl.moving) { const w = new THREE.Group(); place(w, x, z, ry); root.add(w); isl.animate = isl.moving(w); }
    }

    // Home keeps room for the buildings that come later.
    if (home) isl.spots = Object.fromEntries(Object.entries(SPOTS).map(([k, [deg, d]]) => { const [x, z] = at(deg, d); return [k, { x, z, ry: k === 'port' ? 0 : faceCentre(x, z) }]; }));
    // Trees go on the outer ring, away from houses, the landing beach and the landmark.
    for (let n = 0, tries = 0; n < 13 && tries < 200; tries++) {
      const deg = hash(tries, 1, isl.seed) * 360, d = isl.r * (0.5 + 0.36 * hash(tries, 2, isl.seed));
      const [x, z] = at(deg, d), off = Math.abs(((deg + 180) % 360) - 180);
      if (off < 24 || World.ground(x, z) !== 2 && World.ground(x, z) !== 1) continue;
      if (home && (Math.abs(off - 90) < 34 || Object.values(isl.spots).some(s => Math.hypot(s.x - x, s.z - z) < 6))) continue;
      if (isl.solids.some(s => Math.hypot(s.x - x, s.z - z) < (s.r || 3) + 2.2)) continue;
      const kind = look.trees[n % look.trees.length], g = new THREE.Group();
      P[kind](g, { ...look, n }); place(g, x, z, hash(tries, 3, isl.seed) * 6.28);
      g.scale.setScalar(0.85 + hash(tries, 4, isl.seed) * 0.4); statics.add(g);
      if (kind !== 'flowers') isl.solids.push({ x, z, r: kind === 'rock' ? 1 : 0.5 });
      n++;
    }
    root.add(bake(statics));

    if (home) { prison(isl, at, root, place); bench(isl, at, root, place); buildings(isl, root, place); }

    const [fx, fz] = at(home ? 0 : 35, home ? 4 : 6);
    const pole = World.flagpole(isl); place(pole, fx, fz); root.add(pole); isl.solids.push({ x: fx, z: fz, r: 0.6 });

    // Camp fire at the centre.
    const fire = new THREE.Group(); isl.fire = fire;
    for (let k = 0; k < 6; k++) box(fire, '#8d8478', 0.5, 0.4, 0.5, Math.sin(k * 1.05) * 0.9, 0.15, Math.cos(k * 1.05) * 0.9);
    box(fire, '#6b4423', 1.3, 0.25, 0.25, 0, 0.2, 0); box(fire, '#6b4423', 0.25, 0.25, 1.3, 0, 0.25, 0);
    const bakedFire = bake(fire); place(bakedFire, isl.x, isl.z); root.add(bakedFire);
    const flame = pivot(root, isl.x, World.ground(isl.x, isl.z) + 0.3, isl.z);
    const em = { emissive: '#ff8a1f', emissiveIntensity: 1 };
    isl.flames = [box(flame, '#ff8a2a', 0.6, 1, 0.6, 0, 0.5, 0, em), box(flame, '#ffd23f', 0.36, 0.8, 0.36, 0.05, 0.55, 0.05, em)];
    isl.flames.forEach(f => { f.castShadow = false; });
    isl.solids.push({ x: isl.x, z: isl.z, r: 1.1 });
    return isl;
  }

  // The big cage, open towards the fire. Prisoners stand in three rows of four.
  function prison(isl, at, root, place) {
    const [x, z] = at(90, 15), ry = Math.atan2(isl.x - x, isl.z - z), g = new THREE.Group(), W = 9, D = 6, bar = '#4b4f58';
    box(g, '#a9825a', W + 0.6, 0.3, D + 0.6, 0, 0.05, 0); box(g, '#7a5230', W + 0.6, 0.3, D + 0.6, 0, 3.3, 0);
    for (let i = 0; i <= 12; i++) { const px = -W / 2 + i * W / 12; box(g, bar, 0.14, 3.1, 0.14, px, 1.7, D / 2); box(g, bar, 0.14, 3.1, 0.14, px, 1.7, -D / 2); }
    for (let i = 1; i < 8; i++) for (const s of [-1, 1]) box(g, bar, 0.14, 3.1, 0.14, s * W / 2, 1.7, -D / 2 + i * D / 8);
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(g, '#7a5230', 0.4, 3.4, 0.4, s * W / 2, 1.7, t * D / 2);
    const b = bake(g); place(b, x, z, ry); root.add(b);
    isl.solids.push({ x, z, ry, hw: W / 2 + 0.2, hd: D / 2 + 0.2 });
    const y = b.position.y + 0.2, c = Math.cos(ry), n = Math.sin(ry), to = (lx, lz) => ({ x: x + lx * c + lz * n, z: z - lx * n + lz * c });
    isl.prison = { x, z, y, ry, door: to(0, D / 2 + 1), cells: Array.from({ length: RULES.PRISON_SLOTS }, (_, i) => to(-3.3 + (i % 4) * 2.2, 1.9 - Math.floor(i / 4) * 1.9)) };
  }
  function bench(isl, at, root, place) {
    const [x, z] = at(-90, 14), ry = Math.atan2(isl.x - x, isl.z - z), g = new THREE.Group();
    box(g, '#b57a45', 3.6, 0.3, 1.6, 0, 1.2, 0); for (const a of [-1.5, 1.5]) for (const b of [-0.6, 0.6]) box(g, '#7a5230', 0.25, 1.2, 0.25, a, 0.6, b);
    box(g, '#7a5230', 0.2, 0.2, 1, -0.8, 1.45, 0); box(g, '#9fb0bd', 0.6, 0.4, 0.4, -0.8, 1.5, 0.5); box(g, '#d9383a', 0.9, 0.3, 0.6, 0.8, 1.5, 0);
    for (const s of [-1, 1]) box(g, '#7a5230', 0.25, 4, 0.25, s * 2.2, 2, -1.1); box(g, '#ff8a2a', 5, 0.2, 3, 0, 4, 0); box(g, '#ffffff', 1.2, 0.22, 3.02, -1, 4.02, 0); box(g, '#ffffff', 1.2, 0.22, 3.02, 1.4, 4.02, 0);
    for (let i = 0; i < 4; i++) box(g, '#b57a45', 2.4, 0.3, 0.4, 3.6, 0.15 + i * 0.3, i % 2 * 0.4);
    const b = bake(g); place(b, x, z, ry); root.add(b);
    isl.solids.push({ x, z, ry, hw: 1.9, hd: 0.9 });
    isl.bench = { x, z, y: b.position.y };
  }

  // Our own buildings, made once and hidden; the game shows the ones that are built.
  const SPOTS = { port: [0, 23], statue1: [-42, 13], statue2: [-42, 13], statue3: [-42, 13], cabane1: [138, 15], cabane2: [-138, 15], cabane3: [160, 22] };
  const BUILD = {
    port(g) {
      // A wider pier beside the jetty, a crane and a pile of crates.
      for (let i = 0; i < 9; i++) box(g, i % 2 ? '#b57a45' : '#a56c3a', 3, 0.3, 1, -3.6, -0.15, -1 - i);
      for (const z of [-3, -6, -9]) box(g, '#6b4a2f', 0.4, 2, 0.4, -5, -1, z);
      box(g, '#7a5230', 0.6, 7, 0.6, -6, 3.5, 1); const arm = box(g, '#7a5230', 0.4, 0.4, 6, -6, 6.8, -1.4); arm.rotation.x = -0.15;
      box(g, '#4b4f58', 0.08, 2.6, 0.08, -6, 4.9, -4); box(g, '#b07d46', 1, 1, 1, -6, 3.4, -4);
      [[0, 0, 0], [1.1, 0, 0.3], [0.5, 1, 0.1]].forEach(([x, y, z]) => box(g, '#b07d46', 1, 1, 1, x + 3, 0.5 + y, z + 1));
    },
    statue(g, stage) {
      // Our pirate, three times our size: in wood, then iron, then gold.
      box(g, '#8d8478', 3.2, 1.6, 3.2, 0, 0.8, 0); box(g, '#a9a196', 3.6, 0.3, 3.6, 0, 1.6, 0);
      const [gold, dark] = [['#c08a50', '#9c6b3c'], ['#c9d3db', '#9fb0bd'], ['#ffc93c', '#e0a92a']][stage - 1];
      const look = { skin: gold, shirt: gold, pants: dark, vest: dark, hair: gold, hat: 'bandana', hatColor: dark, hatTrim: gold, boots: dark, belt: dark };
      const c = Models.character(look); c.group.scale.setScalar(2.6); c.group.position.y = 1.75; c.armR.rotation.x = -2.6; g.add(c.group);
      Models.pistol(c.hand);
    },
    cabane(g) {
      box(g, '#c08a50', 3.4, 2.2, 3, 0, 1.1, 0); box(g, '#e9c46a', 4, 0.5, 3.6, 0, 2.4, 0); box(g, '#e9c46a', 2.8, 0.5, 3.6, 0, 2.85, 0); box(g, '#e9c46a', 1.4, 0.5, 3.6, 0, 3.3, 0);
      box(g, '#5a3a22', 0.9, 1.6, 0.12, 0, 0.8, 1.52); box(g, '#ff8a2a', 0.6, 0.4, 0.1, 1.1, 1.5, 1.52);
      // A trestle with a plank outside, where the crew works.
      for (const x of [-0.8, 0.8]) box(g, '#7a5230', 0.2, 0.9, 0.9, x + 0.2, 0.45, 3.2); box(g, '#b57a45', 2.4, 0.2, 0.5, 0.2, 0.95, 3.2);
    },
  };
  function buildings(isl, root, place) {
    isl.built = {};
    for (const [k, s] of Object.entries(isl.spots)) {
      const g = new THREE.Group(); BUILD[k.replace(/\d/, '')](g, +k.slice(-1));
      const b = bake(g); place(b, s.x, s.z, s.ry); b.visible = false; root.add(b);
      isl.built[k] = { g: b, x: s.x, z: s.z, y: b.position.y, solid: k === 'port' ? { x: s.x - 6, z: s.z + 1, r: 0.8 } : { x: s.x, z: s.z, r: 2.2 } };
    }
  }

  return { buildAll };
})();
