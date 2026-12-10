// Particles: one pool of little cubes for smoke, confetti, splashes, flames and flying loot.
const FX = (() => {
  const MAX = 700, ps = [], debris = [];
  let mesh;
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CONFETTI = ['#ff8a2a', '#ffc93c', '#2aa7a1', '#ff5d8f', '#7fd6c9', '#ffffff'];
  const ITEM = { bois: '#b57a45', tissu: '#d9383a', fer: '#9fb0bd', or: '#ffc93c' };

  function init(scene) {
    mesh = new THREE.InstancedMesh(Models.BOX, new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
    mesh.frustumCulled = false; mesh.count = 0;
    mesh.setColorAt(0, C.set('#ffffff'));   // allocates the colour buffer
    scene.add(mesh);
    FX.scene = scene;
  }
  function spawn(o) { if (ps.length < MAX) ps.push({ vx: 0, vy: 0, vz: 0, g: 0, drag: 0, life: 1, size: 0.3, grow: 0, color: '#ffffff', age: 0, r: Math.random() * 6, ...o }); }

  const api = {
    init, spawn, ITEM, scene: null,
    poof(x, y, z) { for (let i = 0; i < 26; i++) { const a = rnd(0, 6.28), v = rnd(1, 4); spawn({ x, y: y + rnd(0.2, 1.6), z, vx: Math.cos(a) * v, vy: rnd(0.5, 3), vz: Math.sin(a) * v, drag: 3, life: rnd(0.5, 0.9), size: rnd(0.3, 0.7), color: Math.random() < 0.7 ? '#ffffff' : '#e4dcef' }); } },
    hit(x, y, z, color = '#ffc93c') { for (let i = 0; i < 10; i++) spawn({ x, y, z, vx: rnd(-5, 5), vy: rnd(0, 5), vz: rnd(-5, 5), g: 12, life: 0.4, size: 0.16, color }); },
    confetti(x, y, z, n = 60) { for (let i = 0; i < n; i++) spawn({ x: x + rnd(-3, 3), y: y + rnd(2, 6), z: z + rnd(-3, 3), vx: rnd(-3, 3), vy: rnd(1, 7), vz: rnd(-3, 3), g: 5, drag: 1, life: rnd(1.5, 3), size: rnd(0.1, 0.22), color: CONFETTI[i % 6] }); },
    splash(x, z, n = 14) { for (let i = 0; i < n; i++) spawn({ x: x + rnd(-0.6, 0.6), y: World.WATER, z: z + rnd(-0.6, 0.6), vx: rnd(-2, 2), vy: rnd(2, 5), vz: rnd(-2, 2), g: 13, life: 0.6, size: rnd(0.12, 0.28), color: '#e9fbff' }); },
    wake(x, z) { spawn({ x: x + rnd(-0.7, 0.7), y: World.WATER + 0.1, z: z + rnd(-0.7, 0.7), vy: 0.3, life: 1, size: rnd(0.25, 0.5), color: '#dff8ff' }); },
    flame(x, y, z, w) { spawn({ x: x + rnd(-w, w), y, z: z + rnd(-w, w), vy: rnd(1.5, 4), life: rnd(0.4, 0.9), size: rnd(0.4, 1), color: ['#ff8a2a', '#ffc93c', '#ff5a1f'][Math.random() * 3 | 0] }); if (Math.random() < 0.35) api.smoke(x + rnd(-w, w), y + 2, z + rnd(-w, w)); },
    smoke(x, y, z, color = '#5b5f68') { spawn({ x, y, z, vx: rnd(-0.3, 0.6), vy: rnd(1.5, 3), vz: rnd(-0.3, 0.3), life: rnd(1.2, 2.4), size: rnd(0.4, 0.9), color }); },
    dust(x, y, z) { spawn({ x, y: y + 0.1, z, vy: 0.8, life: 0.35, size: 0.18, color: '#efe2c0' }); },
    firework(x, y, z) { const c = CONFETTI[Math.random() * 5 | 0]; for (let i = 0; i < 50; i++) { V.set(rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)).normalize().multiplyScalar(rnd(7, 10)); spawn({ x, y, z, vx: V.x, vy: V.y, vz: V.z, g: 3, drag: 1, life: rnd(0.9, 1.6), size: 0.35, color: i % 3 ? c : '#ffffff' }); } },
    // Loot jumps out, then flies to the player from anywhere: nothing to search for.
    loot(type, n, x, y, z) { for (let i = 0; i < n; i++) spawn({ x, y: y + 1, z, vx: rnd(-3, 3), vy: rnd(5, 8), vz: rnd(-3, 3), g: 12, life: 9, size: 0.42, color: ITEM[type], home: 0.6 + i * 0.12 }); },
    // A real object thrown in the air (a hat, a pot), removed after a few seconds.
    toss(obj, x, y, z, v = 6) { obj.position.set(x, y, z); FX.scene.add(obj); debris.push({ obj, vx: rnd(-2, 2), vy: v, vz: rnd(-2, 2), t: 3.5 }); },
    update(dt, target) {
      for (let i = ps.length - 1; i >= 0; i--) {
        const p = ps[i]; p.age += dt;
        if (p.home && p.age > p.home) {
          V.set(target.x - p.x, target.y + 1.2 - p.y, target.z - p.z); const d = V.length();
          if (d < 0.9) { Sound.play('coin'); ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
          V.multiplyScalar((14 + p.age * 12) / d); p.x += V.x * dt; p.y += V.y * dt; p.z += V.z * dt; continue;
        }
        if (p.age > p.life) { ps[i] = ps[ps.length - 1]; ps.pop(); continue; }
        const k = Math.exp(-p.drag * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.g * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.home) p.y = Math.max(p.y, World.ground(p.x, p.z) + 0.2);
      }
      for (let i = debris.length - 1; i >= 0; i--) {
        const d = debris[i]; d.t -= dt; d.vy -= 13 * dt; const o = d.obj;
        o.position.x += d.vx * dt; o.position.z += d.vz * dt; o.position.y += d.vy * dt; 
        const g = (World.ground(o.position.x, o.position.z) || World.WATER) + 0.1;
        if (o.position.y < g) { o.position.y = g; d.vx = d.vz = 0; d.vy = 0; } else o.rotation.y += dt * 7;
        if (d.t < 0) { FX.scene.remove(o); debris.splice(i, 1); }
      }
      mesh.count = ps.length;
      ps.forEach((p, i) => {
        const f = p.home ? 1 : 1 - p.age / p.life, s = p.size * (0.3 + 0.7 * f);
        E.set(p.r + p.age * 3, p.r * 2 + p.age * 2, 0); M.compose(V.set(p.x, p.y, p.z), Q.setFromEuler(E), S.set(s, s, s));
        mesh.setMatrixAt(i, M); mesh.setColorAt(i, C.set(p.color));
      });
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    },
    clear() { ps.length = 0; debris.forEach(d => FX.scene.remove(d.obj)); debris.length = 0; },
  };
  return api;
})();
