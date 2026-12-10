// Islands, sea, houses and props. Terrain is a grid of 1-unit blocks per island.
const World = (() => {
  const { box, pivot, bake, mat, PIX, BOX } = Models;
  const WATER = 0.35;               // sea level; the lowest beach block tops out at y = 1
  const JETTY = -1;                 // marks a jetty cell; it is as high as the beach
  const hash = (a, b, s) => { const v = Math.sin(a * 127.1 + b * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };

  // --- Terrain heights -------------------------------------------------------
  function buildHeights(isl) {
    const R = isl.r + 4, n = R * 2 + 1, h = new Int8Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i - R, z = j - R, a = Math.atan2(z, x);
      const edge = isl.r * (0.9 + 0.07 * Math.sin(a * 3 + isl.seed) + 0.05 * Math.sin(a * 5 + isl.seed * 2));
      const d = Math.hypot(x, z) / edge;
      if (d > 1) continue;
      let y = d > 0.8 ? 1 : 2;
      for (const [mx, mz, mr, mh] of isl.hills || []) {
        const m = 1 - Math.hypot(x - mx, z - mz) / mr;
        if (m > 0) y = Math.max(y, 2 + Math.round(m * mh));
      }
      h[j * n + i] = y;
    }
    // Home has a jetty, made of terrain so that everyone can walk on it.
    if (isl.i === 0) for (let j = 0; j < 12; j++) for (let i = -1; i <= 1; i++) if (!h[j * n + R + i]) h[j * n + R + i] = JETTY;
    isl.R = R; isl.n = n; isl.h = h;
  }
  function islandAt(x, z) {
    for (const isl of ISLANDS) if (Math.abs(x - isl.x) <= isl.r + 4 && Math.abs(z - isl.z) <= isl.r + 4) return isl;
    return null;
  }
  function cell(isl, x, z) {
    const i = Math.round(x - isl.x) + isl.R, j = Math.round(z - isl.z) + isl.R;
    return i < 0 || j < 0 || i >= isl.n || j >= isl.n ? 0 : Math.abs(isl.h[j * isl.n + i]);
  }
  // Top of the ground at a point, 0 for open sea.
  function ground(x, z) { const isl = islandAt(x, z); return isl ? cell(isl, x, z) : 0; }

  function terrainMesh(isl) {
    const p = isl.palette, pos = [], col = [], c = new THREE.Color();
    for (let j = 0; j < isl.n; j++) for (let i = 0; i < isl.n; i++) {
      const jetty = isl.h[j * isl.n + i] === JETTY, y = Math.abs(isl.h[j * isl.n + i]); if (!y) continue;
      const at = (a, b) => (a < 0 || b < 0 || a >= isl.n || b >= isl.n ? -1 : Math.abs(isl.h[b * isl.n + a]) || -1);
      const low = Math.min(y - 1, at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1));
      for (let k = y; k > (jetty ? 0 : low); k--) {
        pos.push(i - isl.R, k - 0.5, j - isl.R);
        c.set(jetty ? (j % 2 ? '#b57a45' : '#a56c3a') : k < y ? p.side : y === 1 ? p.sand : y >= (isl.snow || 99) ? p.peak : p.grass);
        c.multiplyScalar(0.93 + 0.12 * hash(i, j, k + isl.seed));
        col.push(c.r, c.g, c.b);
      }
    }
    const m = new THREE.InstancedMesh(BOX, new THREE.MeshLambertMaterial({ map: PIX }), pos.length / 3), M = new THREE.Matrix4();
    for (let i = 0; i < pos.length / 3; i++) { M.setPosition(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]); m.setMatrixAt(i, M); }
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(col), 3);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  // --- Props -----------------------------------------------------------------
  const P = {
    palm(g) {
      for (let i = 0; i < 5; i++) box(g, i % 2 ? '#9c6b3c' : '#8a5d33', 0.42, 0.85, 0.42, i * i * 0.035, 0.4 + i * 0.8, 0);
      const t = pivot(g, 0.6, 4.1, 0);
      for (let i = 0; i < 6; i++) { const l = pivot(t, 0, 0, 0); l.rotation.y = i * Math.PI / 3; const a = box(l, '#3fa34d', 0.5, 0.12, 1.3, 0, 0.05, 0.7); a.rotation.x = 0.15; const b = box(l, '#2f8a3e', 0.42, 0.12, 1.1, 0, -0.3, 1.7); b.rotation.x = 0.6; }
      box(t, '#6b4423', 0.3, 0.3, 0.3, 0.25, -0.2, 0.2); box(t, '#6b4423', 0.3, 0.3, 0.3, -0.2, -0.2, 0.25);
    },
    pine(g, o) {
      box(g, '#6b4a2f', 0.5, 1.4, 0.5, 0, 0.7, 0);
      const c = o.leaf || '#2d6a4f';
      [[2.4, 1.5], [1.8, 2.4], [1.2, 3.3], [0.6, 4]].forEach(([w, y]) => box(g, c, w, 0.8, w, 0, y, 0));
      if (o.snow) [[1.82, 2.86], [1.22, 3.76], [0.62, 4.45]].forEach(([w, y]) => box(g, '#ffffff', w, 0.14, w, 0, y, 0));
    },
    tree(g, o) { box(g, '#7a5230', 0.55, 2, 0.55, 0, 1, 0); const c = o.leaf || '#52b04a'; box(g, c, 2.4, 1.5, 2.4, 0, 2.6, 0); box(g, c, 1.5, 0.9, 1.5, 0.1, 3.7, 0.1); },
    cactus(g) { box(g, '#4f9d55', 0.6, 2.4, 0.6, 0, 1.2, 0); box(g, '#4f9d55', 0.7, 0.4, 0.4, 0.6, 1.3, 0); box(g, '#4f9d55', 0.4, 1, 0.4, 0.85, 1.8, 0); box(g, '#ff7eb6', 0.3, 0.2, 0.3, 0, 2.5, 0); },
    mushroom(g, o) { box(g, '#f3e6cf', 0.7, 2.2, 0.7, 0, 1.1, 0); const c = o.cap || '#e63946'; box(g, c, 2.6, 0.6, 2.6, 0, 2.4, 0); box(g, c, 1.8, 0.5, 1.8, 0, 2.95, 0); [[-0.7, 0.4], [0.5, -0.7], [0.8, 0.8]].forEach(([x, z]) => box(g, '#ffffff', 0.4, 0.1, 0.4, x, 2.74, z)); },
    rock(g, o) { const c = o.rock || '#8d99ae'; box(g, c, 1.6, 1.1, 1.3, 0, 0.5, 0); box(g, c, 0.9, 0.8, 0.9, 0.6, 1, -0.2); },
    crystal(g, o) { const c = o.cap || '#9b5de5'; const a = box(g, c, 0.6, 2.6, 0.6, 0, 1.2, 0, { emissive: c, emissiveIntensity: 0.35 }); a.rotation.z = 0.15; const b = box(g, c, 0.45, 1.6, 0.45, 0.6, 0.7, 0.2, { emissive: c, emissiveIntensity: 0.35 }); b.rotation.z = -0.4; },
    bones(g) { for (let i = 0; i < 5; i++) { const s = 1 - Math.abs(i - 2) * 0.16; box(g, '#f1ead6', 0.2, 2 * s, 0.25, -1 * s, s, i * 0.9 - 2); box(g, '#f1ead6', 0.2, 2 * s, 0.25, s, s, i * 0.9 - 2); box(g, '#f1ead6', 2.2 * s, 0.22, 0.3, 0, 2 * s, i * 0.9 - 2); } },
    barrel(g) { box(g, '#8a5a2b', 0.8, 1, 0.8, 0, 0.5, 0); box(g, '#4b4f58', 0.86, 0.12, 0.86, 0, 0.25, 0); box(g, '#4b4f58', 0.86, 0.12, 0.86, 0, 0.78, 0); },
    crate(g) { box(g, '#b07d46', 0.95, 0.95, 0.95, 0, 0.48, 0); box(g, '#7d552c', 1, 0.14, 1, 0, 0.1, 0); box(g, '#7d552c', 1, 0.14, 1, 0, 0.88, 0); },
  };

  function house(isl, i) {
    const g = new THREE.Group(), p = isl.palette;
    const wall = p.walls[i % p.walls.length], roof = p.roofs[i % p.roofs.length];
    box(g, '#8d8478', 4.3, 0.3, 4.3, 0, 0.1, 0);
    box(g, wall, 4, 2.6, 4, 0, 1.5, 0);
    for (const [x, z] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) box(g, '#6b4a2f', 0.3, 2.7, 0.3, x, 1.5, z);
    [[4.8, 2.95], [3.8, 3.4], [2.8, 3.85], [1.8, 4.3], [0.8, 4.75]].forEach(([w, y]) => box(g, roof, w, 0.46, 4.9, 0, y, 0));
    box(g, '#5a3a22', 1.1, 1.9, 0.12, 0, 1.1, 2.02); box(g, '#ffd23f', 0.14, 0.14, 0.1, 0.35, 1.1, 2.12);
    for (const s of [-1, 1]) { box(g, '#fff3c4', 0.7, 0.7, 0.1, s * 1.3, 1.8, 2.02, { emissive: '#ffcf5c', emissiveIntensity: 0.25 }); box(g, '#5a3a22', 0.9, 0.12, 0.14, s * 1.3, 1.4, 2.04); box(g, '#fff3c4', 0.1, 0.8, 0.8, s * 2.02, 1.8, 0); }
    box(g, '#8d8478', 0.6, 1.4, 0.6, 1.2, 4.3, -1.2);
    return g;
  }

  function flagpole(isl) {
    const g = new THREE.Group();
    box(g, '#8d8478', 1.6, 0.4, 1.6, 0, 0.2, 0); box(g, '#7a5230', 0.22, 8, 0.22, 0, 4, 0); box(g, '#ffd23f', 0.4, 0.4, 0.4, 0, 8.1, 0);
    const flag = pivot(g, 0.1, 7, 0);
    isl.flagCloth = {
      enemy: pivot(flag, 0, 0, 0), mine: pivot(flag, 0, 0, 0),
    };
    const f = (p, a, b) => { box(p, a, 2.4, 1.5, 0.08, 1.25, 0, 0); box(p, b, 0.5, 0.5, 0.12, 1.2, 0.1, 0); box(p, b, 0.8, 0.16, 0.12, 1.2, -0.4, 0); };
    f(isl.flagCloth.enemy, '#7b3fa0', '#e9d8ff'); f(isl.flagCloth.mine, '#ff8a2a', '#ffffff');
    isl.flag = flag;
    return g;
  }

  return { WATER, hash, buildHeights, islandAt, cell, ground, terrainMesh, P, house, flagpole };
})();
