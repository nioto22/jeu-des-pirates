// Everything visible is built from boxes here. No image or model files.
const Models = (() => {
  // One small noise texture, drawn once, gives every box a hand-painted pixel look.
  function pixelTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 8;
    const g = c.getContext('2d');
    let s = 7;
    for (let i = 0; i < 64; i++) {
      s = (s * 16807) % 2147483647;
      const v = 222 + (s % 34);
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i % 8, i >> 3, 1, 1);
    }
    const t = new THREE.CanvasTexture(c);
    t.magFilter = THREE.NearestFilter; t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const PIX = pixelTexture();
  const BOX = new THREE.BoxGeometry(1, 1, 1);
  const mats = new Map();
  function mat(color, opts) {
    const key = color + (opts ? JSON.stringify(opts) : '');
    if (!mats.has(key)) mats.set(key, new THREE.MeshLambertMaterial({ color, map: PIX, ...opts }));
    return mats.get(key);
  }
  function box(parent, color, w, h, d, x = 0, y = 0, z = 0, opts) {
    const m = new THREE.Mesh(BOX, mat(color, opts));
    m.scale.set(w, h, d); m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function pivot(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; }

  // Characters face +z. Feet at y = 0, about 1.9 tall with a big head.
  function character(o) {
    const g = new THREE.Group(), r = { group: g };
    const hip = 0.6;
    r.legL = pivot(g, -0.17, hip, 0); r.legR = pivot(g, 0.17, hip, 0);
    for (const [l, peg] of [[r.legL, false], [r.legR, o.peg]]) {
      if (peg) { box(l, '#8a5a2b', 0.14, 0.6, 0.14, 0, -0.3, 0); continue; }
      box(l, o.pants, 0.28, 0.42, 0.3, 0, -0.2, 0);
      box(l, o.boots || '#3b2a20', 0.3, 0.2, 0.38, 0, -0.5, 0.04);
    }
    r.body = pivot(g, 0, hip, 0);
    const bw = o.fat ? 0.82 : 0.62, bd = o.fat ? 0.56 : 0.36;
    box(r.body, o.shirt, bw, 0.62, bd, 0, 0.31, 0);
    if (o.stripes) [0.14, 0.34, 0.54].forEach(y => box(r.body, o.stripes, bw + 0.02, 0.09, bd + 0.02, 0, y, 0));
    if (o.vest) { box(r.body, o.vest, 0.2, 0.6, bd + 0.06, -bw / 2 + 0.08, 0.32, 0); box(r.body, o.vest, 0.2, 0.6, bd + 0.06, bw / 2 - 0.08, 0.32, 0); }
    box(r.body, o.belt || '#4a3020', bw + 0.04, 0.12, bd + 0.04, 0, 0.04, 0);
    box(r.body, '#ffd23f', 0.14, 0.14, 0.04, 0, 0.04, bd / 2 + 0.03);
    r.armL = pivot(r.body, -bw / 2 - 0.12, 0.56, 0); r.armR = pivot(r.body, bw / 2 + 0.12, 0.56, 0);
    for (const a of [r.armL, r.armR]) {
      box(a, o.sleeve || o.shirt, 0.22, 0.36, 0.26, 0, -0.14, 0);
      box(a, o.skin, 0.2, 0.22, 0.24, 0, -0.42, 0);
    }
    r.hand = pivot(r.armR, 0, -0.52, 0.08);
    r.head = pivot(r.body, 0, 0.64, 0);
    const hd = r.head;
    box(hd, o.skin, 0.64, 0.58, 0.58, 0, 0.3, 0);
    // Eyes are big so that expressions read from far away.
    r.eyes = [];
    for (const s of [-1, 1]) {
      if (o.patch && s === 1) { box(hd, '#20242c', 0.2, 0.18, 0.03, 0.15, 0.34, 0.3); box(hd, '#20242c', 0.66, 0.05, 0.6, 0, 0.44, 0); continue; }
      const e = pivot(hd, s * 0.15, 0.34, 0.295); r.eyes.push(e);
      box(e, '#ffffff', 0.17, 0.18, 0.02); box(e, '#20242c', 0.08, 0.11, 0.02, 0, 0, 0.012);
    }
    if (o.brows) for (const s of [-1, 1]) { const b = box(hd, o.hair, 0.2, 0.06, 0.04, s * 0.15, 0.48, 0.31); b.rotation.z = s * 0.35; }
    box(hd, o.nose || o.skin, 0.12, 0.12, 0.12, 0, 0.24, 0.34);
    if (o.beard) { box(hd, o.beard, 0.66, 0.2, 0.36, 0, 0.06, 0.16); box(hd, o.beard, 0.4, 0.16, 0.2, 0, -0.08, 0.26); }
    else box(hd, '#7a2f2f', 0.2, 0.05, 0.02, 0, 0.12, 0.295);
    if (o.hair) { box(hd, o.hair, 0.68, 0.16, 0.62, 0, 0.56, -0.02); box(hd, o.hair, 0.68, 0.46, 0.14, 0, 0.34, -0.27); }
    if (o.bun) box(hd, o.hair, 0.26, 0.26, 0.26, 0, 0.62, -0.3);
    r.hat = pivot(hd, 0, 0.6, 0);
    hat(r.hat, o.hat, o.hatColor || '#22262e', o.hatTrim || '#ffd23f');
    g.traverse(m => { if (m.isMesh) m.castShadow = true; });
    return r;
  }

  function hat(p, kind, color, trim) {
    if (kind === 'tricorn') {
      box(p, color, 0.98, 0.1, 0.84, 0, 0.04, 0); box(p, color, 0.58, 0.3, 0.54, 0, 0.2, 0);
      box(p, color, 0.9, 0.28, 0.1, 0, 0.18, 0.38); box(p, trim, 0.92, 0.05, 0.12, 0, 0.33, 0.38);
      box(p, color, 0.1, 0.24, 0.7, -0.45, 0.16, 0); box(p, color, 0.1, 0.24, 0.7, 0.45, 0.16, 0);
    } else if (kind === 'bandana') {
      box(p, color, 0.7, 0.2, 0.64, 0, 0.02, 0); box(p, color, 0.16, 0.12, 0.2, 0.2, -0.06, -0.38); box(p, trim, 0.1, 0.1, 0.02, -0.15, 0.02, 0.33);
    } else if (kind === 'straw') {
      box(p, '#e9c46a', 1.02, 0.07, 0.96, 0, 0.02, 0); box(p, '#e9c46a', 0.56, 0.22, 0.54, 0, 0.14, 0); box(p, color, 0.58, 0.08, 0.56, 0, 0.09, 0);
    } else if (kind === 'feather') {
      hat(p, 'tricorn', color, trim); const f = box(p, trim, 0.08, 0.5, 0.2, 0.36, 0.46, -0.06); f.rotation.z = -0.35;
    }
  }

  function pistol(parent) {
    const g = pivot(parent, 0, 0, 0.1);
    box(g, '#8a5a2b', 0.1, 0.2, 0.12, 0, -0.06, -0.04); box(g, '#6b7280', 0.1, 0.1, 0.46, 0, 0.06, 0.18); box(g, '#ffd23f', 0.13, 0.13, 0.08, 0, 0.06, 0.42);
    return g;
  }

  // Merge a static group into one mesh per material, so a village is a few draw calls.
  function bake(group) {
    group.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert(), by = new Map();
    group.traverse(m => { if (m.isMesh) { if (!by.has(m.material)) by.set(m.material, []); by.get(m.material).push(m); } });
    const out = new THREE.Group();
    out.position.copy(group.position); out.rotation.copy(group.rotation); out.scale.copy(group.scale);
    const v = new THREE.Vector3(), nm = new THREE.Matrix3(), M = new THREE.Matrix4();
    for (const [material, list] of by) {
      const pos = [], nor = [], uv = [], idx = [];
      for (const m of list) {
        M.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(M);
        const ge = m.geometry, base = pos.length / 3;
        for (let i = 0; i < ge.attributes.position.count; i++) {
          v.fromBufferAttribute(ge.attributes.position, i).applyMatrix4(M); pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(ge.attributes.normal, i).applyMatrix3(nm).normalize(); nor.push(v.x, v.y, v.z);
          uv.push(ge.attributes.uv.getX(i), ge.attributes.uv.getY(i));
        }
        for (let i = 0; i < ge.index.count; i++) idx.push(base + ge.index.getX(i));
      }
      const ge = new THREE.BufferGeometry();
      ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      ge.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      ge.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      ge.setIndex(idx);
      const mesh = new THREE.Mesh(ge, material);
      mesh.castShadow = mesh.receiveShadow = true;
      out.add(mesh);
    }
    return out;
  }

  // A name floating above a head.
  function label(text) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const g = c.getContext('2d'), font = px => { g.font = px + 'px "Arial Rounded MT Bold", sans-serif'; };
    font(40); font(Math.min(40, Math.floor(40 * 236 / g.measureText(text).width)));   // "Capitaine Bigorneau" must fit whole
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineJoin = 'round'; g.lineWidth = 10; g.strokeStyle = '#1e2b3a'; g.strokeText(text, 128, 32); g.fillStyle = '#ffc93c'; g.fillText(text, 128, 32);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t })); s.scale.set(1.5, 0.375, 1); s.position.y = 2.45;
    return s;
  }

  return { label, mat, box, pivot, character, hat, pistol, bake, PIX, BOX };
})();
