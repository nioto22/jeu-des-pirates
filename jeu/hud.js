// Everything drawn over the 3D view: pictures rather than sentences.
const HUD = (() => {
  const $ = id => document.getElementById(id);
  const svg = (body, vb = '0 0 24 24') => `<svg viewBox="${vb}" aria-hidden="true">${body}</svg>`;
  const I = {
    heart: svg('<path d="M12 21 3 12a5.5 5.5 0 0 1 9-6 5.5 5.5 0 0 1 9 6z" fill="#e8413c" stroke="#1e2b3a" stroke-width="1.6"/><path d="M7 8.5a2 2 0 0 1 2-1" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>'),
    hat: svg('<path d="M2 15c3-1 4-8 10-8s7 7 10 8c-2 3-18 3-20 0z" fill="#ff8a2a" stroke="#1e2b3a" stroke-width="1.6"/><circle cx="12" cy="12" r="2" fill="#fff"/>'),
    foe: svg('<rect x="6" y="9" width="12" height="11" rx="2" fill="#d99e6a" stroke="#1e2b3a" stroke-width="1.4"/><path d="M1 10c4-1 4-7 11-7s7 6 11 7c-3 2-19 2-22 0z" fill="#7b3fa0" stroke="#1e2b3a" stroke-width="1.4"/><path d="M7.5 12.5 11 14M16.500 12.500 13 14M9 18q3-2 6 0" stroke="#1e2b3a" stroke-width="1.6" fill="none"/>'),
    friend: svg('<rect x="6" y="7" width="12" height="13" rx="2" fill="#d99e6a" stroke="#1e2b3a" stroke-width="1.4"/><path d="M5 9c0-7 14-7 14 0z" fill="#ff8a2a" stroke="#1e2b3a" stroke-width="1.4"/><path d="M8.500 12h1.500M14 12h1.500M8.500 15.500q3.500 3.500 7 0" stroke="#1e2b3a" stroke-width="1.8" fill="none" stroke-linecap="round"/>'),
    bullet: svg('<circle cx="12" cy="12" r="8.500" fill="#ff8a2a" stroke="#1e2b3a" stroke-width="1.8"/><circle cx="9" cy="9" r="2" fill="#fff"/>'),
    bois: svg('<g stroke="#1e2b3a" stroke-width="1.4" fill="#b57a45"><rect x="2" y="5" width="20" height="6" rx="1"/><rect x="2" y="13" width="20" height="6" rx="1"/></g><path d="M5 8h7M11 16h8" stroke="#7a4f2a" stroke-width="1.4"/>'),
    tissu: svg('<path d="M4 4h16v13l-3 3-3-3-3 3-3-3-4 3z" fill="#d9383a" stroke="#1e2b3a" stroke-width="1.6"/><path d="M7 8h10M7 12h10" stroke="#fff" stroke-width="1.4"/>'),
    fer: svg('<path d="M6 7h12l4 10H2z" fill="#9fb0bd" stroke="#1e2b3a" stroke-width="1.6"/><path d="M8 10h6" stroke="#fff" stroke-width="1.8"/>'),
    hand: svg('<path d="M6 12V6a1.500 1.500 0 0 1 3 0V4a1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v2a1.500 1.500 0 0 1 3 0v8a6 6 0 0 1-6 6c-4 0-5-2-8-6.500a1.500 1.500 0 0 1 2-2z" fill="#f6cfa3" stroke="#1e2b3a" stroke-width="1.6"/>'),
    cage: svg('<rect x="3" y="4" width="18" height="17" rx="2" fill="#ffe9b8" stroke="#1e2b3a" stroke-width="2"/><path d="M8 4v17M12 4v17M16 4v17" stroke="#4b4f58" stroke-width="2"/>'),
    boat: svg('<path d="M2 15h20l-4 6H6z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="1.6"/><path d="M12 14V3M12 4l7 8h-7z" fill="#fff" stroke="#1e2b3a" stroke-width="1.6"/>'),
    land: svg('<path d="M2 20q10-9 20 0z" fill="#f6dfa0" stroke="#1e2b3a" stroke-width="1.6"/><path d="M12 15V6M12 6q-6-3-8 2M12 6q6-3 8 2M12 6q0-4 4-4" stroke="#3fa34d" stroke-width="2.400" fill="none"/>'),
    hammer: svg('<path d="M11 10 3 18l3 3 8-8z" fill="#b57a45" stroke="#1e2b3a" stroke-width="1.600"/><path d="M9 6l6-4 7 7-4 4z" fill="#9fb0bd" stroke="#1e2b3a" stroke-width="1.600"/>'),
    fire: svg('<path d="M12 2c1 5 7 7 7 13a7 7 0 0 1-14 0c0-3 2-4 3-7 2 1 2 2 2 3 2-2 3-5 2-9z" fill="#ff8a2a" stroke="#1e2b3a" stroke-width="1.600"/><path d="M12 13c1 2 3 2 3 5a3 3 0 0 1-6 0c0-2 2-2 3-5z" fill="#ffc93c"/>'),
    full: svg('<rect x="3" y="4" width="18" height="17" rx="2" fill="#ddd" stroke="#1e2b3a" stroke-width="2"/><path d="M4 5l16 15M20 5 4 20" stroke="#e8413c" stroke-width="3"/>'),
    gun: svg('<path d="M3 8h18v4H11l-2 8H4l2-8H3z" fill="#9fb0bd" stroke="#1e2b3a" stroke-width="1.600" stroke-linejoin="round"/>'),
    jump: svg('<path d="M12 3l7 8h-4v5H9v-5H5z" fill="#ffc93c" stroke="#1e2b3a" stroke-width="1.600"/><path d="M5 20h14" stroke="#fff" stroke-width="2.500"/>'),
    eye: svg('<path d="M1 12q11-13 22 0-11 13-22 0z" fill="#fff" stroke="#1e2b3a" stroke-width="1.600"/><circle cx="12" cy="12" r="4" fill="#2aa7a1"/><circle cx="12" cy="12" r="1.800" fill="#1e2b3a"/>'),
    mouse: svg('<rect x="6" y="2" width="12" height="20" rx="6" fill="#fff" stroke="#1e2b3a" stroke-width="1.600"/><path d="M6 10V8a6 6 0 0 1 6-6v8z" fill="#ff8a2a" stroke="#1e2b3a" stroke-width="1.200"/>'),
    walk: svg('<path d="M12 2v20M2 12h20M12 2 9 5M12 2l3 3M12 22l-3-3M12 22l3-3M2 12l3-3M2 12l3 3M22 12l-3-3M22 12l-3 3" stroke="#fff" stroke-width="2.500" fill="none" stroke-linecap="round"/>'),
    star: svg('<path d="M12 1l3.300 7.200 7.700.9-5.700 5.300 1.600 7.800L12 18.300 5.100 22.200l1.600-7.800L1 9.100l7.700-.9z" fill="#ffc93c" stroke="#1e2b3a" stroke-width="1.500"/>'),
    speed: svg('<path d="M3 5l8 7-8 7zM12 5l8 7-8 7z" fill="#2aa7a1" stroke="#1e2b3a" stroke-width="1.400"/>'),
    stunned: svg('<circle cx="12" cy="13" r="8" fill="#d99e6a" stroke="#1e2b3a" stroke-width="1.500"/><path d="M7 11l3 3M10 11l-3 3M14 11l3 3M17 11l-3 3" stroke="#1e2b3a" stroke-width="1.600"/><path d="M4 4l2 2M12 1v3M20 4l-2 2" stroke="#ffc93c" stroke-width="2.600"/>'),
    sail: svg('<path d="M4 30h40l-6 8H10z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="2"/><path d="M24 30V3" stroke="#7a4f2a" stroke-width="3"/><path d="M14 6h20v18H14z" fill="#fff" stroke="#1e2b3a" stroke-width="2"/><path d="M14 13h20v5H14z" fill="#ff8a2a"/>', '0 0 48 40'),
    ship: svg('<path d="M2 22h8v4h28v-4h8l-6 16H9z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="2"/><path d="M8 31h32" stroke="#ff8a2a" stroke-width="3"/><path d="M24 26V2" stroke="#7a4f2a" stroke-width="3"/><path d="M13 5h22v15H13z" fill="#fff" stroke="#1e2b3a" stroke-width="2"/>', '0 0 48 40'),
    flag: svg('<path d="M2 24h7v3h30v-3h7l-6 14H9z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="2"/><path d="M17 27V4M33 27V8" stroke="#7a4f2a" stroke-width="3"/><path d="M8 11h17v12H8zM27 13h13v10H27z" fill="#fff" stroke="#1e2b3a" stroke-width="2"/><path d="M17 2h13l-4 3 4 4H17z" fill="#ff8a2a" stroke="#1e2b3a" stroke-width="1.500"/>', '0 0 48 40'),
    glove: svg('<path d="M12 36V20a4 4 0 0 1 2-9 4 4 0 0 1 7-5 4 4 0 0 1 7 1 4 4 0 0 1 7 4v13q0 5-5 8v4z" fill="#e8413c" stroke="#1e2b3a" stroke-width="2"/><path d="M11 31h20" stroke="#fff" stroke-width="4"/>', '0 0 48 40'),
    boots: svg('<path d="M6 4h12v18l8 5v8H6zM26 4h11v18l8 5v8H28" fill="#8a5a2b" stroke="#1e2b3a" stroke-width="2"/><path d="M6 9h12M26 9h11" stroke="#ffc93c" stroke-width="4"/>', '0 0 48 40'),
    or: svg('<circle cx="12" cy="12" r="9" fill="#ffc93c" stroke="#1e2b3a" stroke-width="1.600"/><circle cx="12" cy="12" r="5.500" fill="none" stroke="#e0a92a" stroke-width="1.600"/><path d="M8.500 8.500a5 5 0 0 1 3-1.500" stroke="#fff" stroke-width="1.600" fill="none" stroke-linecap="round"/>'),
    chest: svg('<path d="M3 10a9 6 0 0 1 18 0v2H3z" fill="#b57a45" stroke="#1e2b3a" stroke-width="1.600"/><rect x="3" y="12" width="18" height="9" rx="1" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="1.600"/><path d="M3 12h18" stroke="#ffc93c" stroke-width="2"/><rect x="10" y="11" width="4" height="5" fill="#ffc93c" stroke="#1e2b3a" stroke-width="1.200"/>'),
    port: svg('<path d="M4 28h40v4H4z" fill="#b57a45" stroke="#1e2b3a" stroke-width="2"/><path d="M8 32v6M20 32v6M32 32v6M44 32v6" stroke="#6b4a2f" stroke-width="3"/><path d="M36 28V4M36 6H18" stroke="#7a5230" stroke-width="3.500"/><path d="M20 6v10" stroke="#4b4f58" stroke-width="1.500"/><rect x="16" y="16" width="8" height="7" fill="#b07d46" stroke="#1e2b3a" stroke-width="1.600"/>', '0 0 48 40'),
    cabane: svg('<rect x="10" y="18" width="28" height="18" fill="#c08a50" stroke="#1e2b3a" stroke-width="2"/><path d="M4 20 24 4l20 16z" fill="#e9c46a" stroke="#1e2b3a" stroke-width="2"/><rect x="20" y="24" width="8" height="12" fill="#5a3a22"/>', '0 0 48 40'),
    statue: svg('<rect x="12" y="31" width="24" height="7" fill="#a9a196" stroke="#1e2b3a" stroke-width="2"/><rect x="18" y="14" width="12" height="17" fill="#ffc93c" stroke="#1e2b3a" stroke-width="2"/><rect x="18" y="3" width="12" height="11" fill="#ffc93c" stroke="#1e2b3a" stroke-width="2"/><path d="M30 17l8-12" stroke="#ffc93c" stroke-width="5" stroke-linecap="round"/><path d="M17 5h14v3H17z" fill="#e0a92a"/>', '0 0 48 40'),
    canons: svg('<rect x="6" y="14" width="30" height="12" rx="4" fill="#2b2f38" stroke="#1e2b3a" stroke-width="2"/><rect x="34" y="12" width="6" height="16" fill="#4b4f58" stroke="#1e2b3a" stroke-width="2"/><circle cx="14" cy="30" r="6" fill="#8a5a2b" stroke="#1e2b3a" stroke-width="2"/><circle cx="44" cy="20" r="3" fill="#2b2f38"/>', '0 0 48 40'),
    cale: svg('<path d="M2 18h44l-6 18H8z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="2"/>' + [8, 17, 26, 35].map(x => `<rect x="${x}" y="8" width="7" height="10" rx="2" fill="#fff4e0" stroke="#1e2b3a" stroke-width="1.500"/><rect x="${x}" y="4" width="7" height="4" fill="#ff8a2a"/>`).join(''), '0 0 48 40'),
    blindage: svg('<path d="M2 14h44l-6 22H8z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="2"/><path d="M8 20h8v12H8zM20 20h8v12h-8zM32 20h8v12h-8z" fill="#9fb0bd" stroke="#1e2b3a" stroke-width="1.500"/><circle cx="12" cy="26" r="1" fill="#1e2b3a"/><circle cx="24" cy="26" r="1" fill="#1e2b3a"/><circle cx="36" cy="26" r="1" fill="#1e2b3a"/>', '0 0 48 40'),
    voiledor: svg('<path d="M4 32h40l-6 6H10z" fill="#9c6b3c" stroke="#1e2b3a" stroke-width="2"/><path d="M24 32V2" stroke="#7a4f2a" stroke-width="3"/><path d="M12 5h24v22H12z" fill="#ffd23f" stroke="#1e2b3a" stroke-width="2"/><path d="M16 9l3 3M30 20l3 3M28 8l2 2" stroke="#fff" stroke-width="2"/>', '0 0 48 40'),
    shipfoe: svg('<path d="M2 26h44l-6 12H8z" fill="#5a4636" stroke="#1e2b3a" stroke-width="2"/><path d="M24 26V2" stroke="#3e3026" stroke-width="3"/><path d="M12 5h24v17H12z" fill="#4b2e6b" stroke="#1e2b3a" stroke-width="2"/><path d="M12 11h24v4H12z" fill="#e9d8ff"/><circle cx="14" cy="31" r="2" fill="#1e2b3a"/><circle cx="24" cy="31" r="2" fill="#1e2b3a"/><circle cx="34" cy="31" r="2" fill="#1e2b3a"/>', '0 0 48 40'),
    captain: svg('<path d="M2 26c6-2 8-16 22-16s16 14 22 16c-4 6-40 6-44 0z" fill="#3b1f4f" stroke="#1e2b3a" stroke-width="2"/><path d="M8 24q16-6 32 0" stroke="#ffc93c" stroke-width="3" fill="none"/><path d="M30 12q8-10 14-8-4 6-12 10z" fill="#ffc93c" stroke="#1e2b3a" stroke-width="1.600"/>', '0 0 48 40'),
    king: svg('<path d="M6 34V12l9 9 9-15 9 15 9-9v22z" fill="#ffc93c" stroke="#1e2b3a" stroke-width="2"/><circle cx="24" cy="26" r="3.500" fill="#e8413c" stroke="#1e2b3a" stroke-width="1.500"/>', '0 0 48 40'),
    night: svg('<path d="M30 4a16 16 0 1 0 14 22A13 13 0 0 1 30 4z" fill="#ffe08a" stroke="#1e2b3a" stroke-width="2"/><path d="M8 8l1.500 3 3 1.500-3 1.500L8 17l-1.500-3-3-1.500 3-1.500z" fill="#fff"/>', '0 0 48 40'),
    fog: svg('<path d="M4 10h30M10 18h34M4 26h30M10 34h30" stroke="#d6e4ea" stroke-width="5" stroke-linecap="round"/>', '0 0 48 40'),
    storm: svg('<path d="M10 20a9 9 0 0 1 14-10 9 9 0 0 1 16 4 6 6 0 0 1 0 12H10a6 6 0 0 1 0-12z" fill="#8b96a3" stroke="#1e2b3a" stroke-width="2"/><path d="M14 30l-2 6M24 30l-2 6M34 30l-2 6" stroke="#8ec5ff" stroke-width="3" stroke-linecap="round"/><path d="M26 22l-4 8h5l-3 8" stroke="#ffc93c" stroke-width="2.500" fill="none"/>', '0 0 48 40'),
    longuevue: svg('<path d="M4 24 38 8l4 8L8 32z" fill="#b57a45" stroke="#1e2b3a" stroke-width="2"/><path d="M30 12l4 8" stroke="#ffc93c" stroke-width="3"/><path d="M38 8l4 8 4-2-4-8z" fill="#9fb0bd" stroke="#1e2b3a" stroke-width="2"/><path d="M14 30l-2 8M18 28l4 10" stroke="#6b4a2f" stroke-width="2.500"/>', '0 0 48 40'),
    perroquet: svg('<path d="M24 6c8 0 10 6 10 12 0 8-6 14-6 20h-8c0-6-4-8-4-16 0-10 2-16 8-16z" fill="#2fbf71" stroke="#1e2b3a" stroke-width="2"/><path d="M33 12l8 3-8 4z" fill="#ffc93c" stroke="#1e2b3a" stroke-width="1.600"/><circle cx="28" cy="12" r="2" fill="#1e2b3a"/><path d="M18 22q6 8 4 14" stroke="#e8413c" stroke-width="4" fill="none"/>', '0 0 48 40'),
    firework: svg('<path d="M24 20V4M24 20l12-10M24 20l14 4M24 20l8 14M24 20l-8 14M24 20l-14 4M24 20 12 10" stroke="#ff5d8f" stroke-width="4" stroke-linecap="round"/><circle cx="24" cy="20" r="5" fill="#ffc93c"/>', '0 0 48 40'),
  };
  I.statue2 = I.statue.replaceAll('#ffc93c', '#c9d3db').replaceAll('#e0a92a', '#9fb0bd');
  I.statue3 = I.statue; I.statue = I.statue.replaceAll('#ffc93c', '#c08a50').replaceAll('#e0a92a', '#9c6b3c');
  const NEWS = { chest: ['chest'], ship: ['shipfoe'], fleet: ['shipfoe', 'shipfoe', 'shipfoe'], captain: ['captain'], night: ['night'], fog: ['fog'], storm: ['storm'], king: ['king'] };
  const CARD = { voile: ['sail', ['speed']], coque: ['ship', ['speed', 'friend', 'friend', 'friend', 'friend']], pavillon: ['flag', ['speed', 'speed', 'friend', 'friend', 'friend', 'friend', 'friend']], gant: ['glove', ['stunned']], bottes: ['boots', ['speed']], fusee: ['firework', []],
    port: ['port', ['ship']], cabane1: ['cabane', ['friend']], cabane2: ['cabane', ['friend']], cabane3: ['cabane', ['friend']], statue1: ['statue', ['star']], statue2: ['statue2', ['star', 'star']], statue3: ['statue3', ['star', 'star', 'star']], longuevue: ['longuevue', ['foe']],
    canons: ['canons', []], cale: ['cale', ['friend', 'friend', 'friend']], blindage: ['blindage', []], voiledor: ['voiledor', ['speed']], perroquet: ['perroquet', []] };
  const STOCK = ['bois', 'tissu', 'fer', 'or'];
  const key = k => `<span class="key">${k}</span>`;
  const sun = f => { const a = Math.min(0.9999, f) * Math.PI * 2, x = 12 + 7 * Math.sin(a), y = 12 - 7 * Math.cos(a); return svg(`<circle cx="12" cy="12" r="10" fill="none" stroke="${f >= 1 ? '#ffc93c' : '#8b96a3'}" stroke-width="3" stroke-dasharray="3 3.300"/><circle cx="12" cy="12" r="7" fill="#8b96a3"/>${f > 0 ? `<path d="M12 12V5A7 7 0 ${f > 0.5 ? 1 : 0} 1 ${x} ${y}z" fill="#ffc93c"/>` : ''}`); };

  // Touch: the stick, a finger dragging, the pause bars, a tablet to turn.
  I.stick = svg('<circle cx="12" cy="12" r="10.500" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width="1.600"/><circle cx="12" cy="8.500" r="5" fill="#fff" stroke="#1e2b3a" stroke-width="1.400"/>');
  I.swipe = svg('<path d="M2 5h8M2 5l2.500-2.500M2 5l2.500 2.500M22 5h-8M22 5l-2.500-2.500M22 5l-2.500 2.500" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M9 23l-3-5a1.500 1.500 0 0 1 2.500-1.500L10 18v-8a1.500 1.500 0 0 1 3 0v4l5 1.200a2 2 0 0 1 1.500 2.300L19 23z" fill="#f6cfa3" stroke="#1e2b3a" stroke-width="1.400" stroke-linejoin="round"/>');
  I.pause = svg('<rect x="5" y="4" width="5" height="16" rx="1.500" fill="#fff" stroke="#1e2b3a" stroke-width="1.400"/><rect x="14" y="4" width="5" height="16" rx="1.500" fill="#fff" stroke="#1e2b3a" stroke-width="1.400"/>');
  I.turn = svg('<rect x="13" y="8" width="26" height="40" rx="4" fill="#fff" stroke="#1e2b3a" stroke-width="2.500" transform="rotate(-90 26 28)"/><path d="M8 14a20 20 0 0 1 28-6l-2-5M36 8l-5 1" stroke="#ffc93c" stroke-width="3" fill="none" stroke-linecap="round"/>', '0 0 52 52');
  const tb = (icon, c = '') => `<span class="tbx ${c}">${I[icon]}</span>`;
  document.querySelectorAll('.keys').forEach(k => {
    k.innerHTML = [`${I.walk}${key('W')}${key('A')}${key('S')}${key('D')}<small>/</small>${key('←')}${key('↑')}${key('↓')}${key('→')}`, `${I.eye}${I.mouse}<small>/</small>${key('V')}`, `${I.gun}${I.mouse}<small>/</small>${key('F')}`, `${I.hand}${key('E')}`, `${I.jump}${key('ESPACE')}`].map(d => `<div class="kb">${d}</div>`).join('') +
      [I.walk + I.stick, I.eye + I.swipe, tb('gun', 'fire'), tb('hand'), tb('jump')].map(d => `<div class="tc">${d}</div>`).join('');
  });

  // Only touch the page when something changed.
  const last = {};
  function put(id, html) { if (last[id] === html) return false; last[id] = html; $(id).innerHTML = html; return true; }
  const row = (icon, n, total) => Array.from({ length: total }, (_, i) => i < n ? icon : icon.replace('<svg', '<svg class="off"')).join('');

  const v = new THREE.Vector3();
  function project(x, y, z, cam) { v.set(x, y, z).project(cam); return v.z > 1 ? null : [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  const words = [];

  function map(G) {
    const c = $('map').getContext('2d'), S = 340, k = S / 2 / 285, at = (x, z) => [S / 2 + x * k, S / 2 + z * k];
    c.clearRect(0, 0, S, S);
    ISLANDS.forEach((isl, i) => {
      const [x, y] = at(isl.x, isl.z), free = !i || Rules.isFree(G.state, i);
      c.fillStyle = isl.palette.grass; c.strokeStyle = isl.palette.sand; c.lineWidth = 6; c.beginPath(); c.arc(x, y, isl.r * k * 1.05, 0, 7); c.stroke(); c.fill();
      c.lineWidth = 3; c.strokeStyle = '#1e2b3a'; c.fillStyle = !i ? '#ff8a2a' : free ? '#ffc93c' : '#7b3fa0'; c.beginPath();
      if (!i) { c.moveTo(x - 11, y + 10); c.lineTo(x - 11, y - 2); c.lineTo(x, y - 12); c.lineTo(x + 11, y - 2); c.lineTo(x + 11, y + 10); }
      else if (free) for (let j = 0; j < 10; j++) { const a = j * Math.PI / 5, r = j % 2 ? 6 : 14; c.lineTo(x + Math.sin(a) * r, y - Math.cos(a) * r); }
      else c.arc(x, y, 8, 0, 7);
      c.closePath(); c.fill(); c.stroke();
      if (G.goal === isl) { c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 22 + Math.sin(G.time * 5) * 3, 0, 7); c.stroke(); }
    });
    // The spyglass shows every pirate left, and the pirate ships.
    if (G.state.up.longuevue) {
      c.fillStyle = '#e8413c'; G.pirates.forEach(p => { const [x, y] = at(p.x, p.z); c.fillRect(x - 2, y - 2, 4, 4); });
      c.fillStyle = '#7b3fa0'; c.strokeStyle = '#fff'; c.lineWidth = 2; (G.ships || []).forEach(b => { const [x, y] = at(b.x, b.z); c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill(); c.stroke(); });
    }
    const [x, y] = at(G.player.x, G.player.z);
    c.save(); c.translate(x, y); c.rotate(Math.PI - G.player.yaw); c.fillStyle = '#fff'; c.strokeStyle = '#1e2b3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, -15); c.lineTo(11, 12); c.lineTo(0, 6); c.lineTo(-11, 12); c.closePath(); c.stroke(); c.fill(); c.restore();
  }

  let bannerT, placeT, newsT;
  return {
    I, key, $, sun, CARD, STOCK,
    banner(t, sec = 3) { clearTimeout(bannerT); $('banner').textContent = t; $('banner').classList.add('on'); bannerT = setTimeout(() => $('banner').classList.remove('on'), sec * 1000); },
    place(t) { clearTimeout(placeT); $('place').textContent = t; $('place').style.opacity = 1; placeT = setTimeout(() => { $('place').style.opacity = 0; }, 2200); },
    fade(on) { $('fade').style.opacity = on ? 1 : 0; },
    word(t, a, color) {
      if (words.length > 12) words.shift().el.remove();
      const el = document.createElement('div'); el.className = 'word'; el.textContent = t; el.style.color = color; $('words').append(el);
      words.push({ el, x: a.x, y: a.y + 2.7, z: a.z, t: 0 });
    },
    clearWords() { words.forEach(w => w.el.remove()); words.length = 0; },
    // A big "NEW!" card with one picture per new thing, no sentence.
    news(list) { clearTimeout(newsT); $('news').querySelector('div').innerHTML = list.flatMap(k => NEWS[k]).map(k => I[k]).join(''); $('news').classList.add('on'); newsT = setTimeout(() => $('news').classList.remove('on'), 5500); },
    // What to learn next: keys under the hero, or on a tablet the touch control itself calls.
    hint(want, touch) {
      const html = touch ? '' : { move: key('W') + key('↑') + I.boat, shoot: I.gun + I.mouse + key('F'), hand: key('E') + I.hand }[want] || '';
      $('hint').hidden = !html; if (html) put('hint', html);
      if (last.call !== want + touch) { last.call = want + touch; [['move', 'stick'], ['shoot', 't-fire'], ['hand', 't-hand']].forEach(([w, id]) => $(id).classList.toggle('call', touch && want === w)); }
    },
    update(G, dt, cam) {
      const s = G.state;
      if (put('hearts', row(I.heart, RULES.SLAPS_PER_DEATH - s.slaps, RULES.SLAPS_PER_DEATH))) { $('hearts').classList.remove('pop'); void $('hearts').offsetWidth; $('hearts').classList.add('pop'); }
      put('hats', row(I.hat, RULES.DEATHS_PER_GAME - s.deaths, RULES.DEATHS_PER_GAME));
      put('foes', G.here && G.here.i && !Rules.isFree(s, G.here.i) ? row(I.foe, Rules.left(s, G.here.i), Rules.pirateCount(G.here.i, s.level)) : '');
      put('level', 'NIVEAU ' + s.level);
      put('items', STOCK.map(k => `<div>${I[k]}${s.items[k]}</div>`).join(''));
      put('ammo', row(I.bullet, G.player.shots, RULES.SHOTS));
      const best = s.prison.length ? Math.max(...s.prison) / RULES.DAY : -1;
      put('jail', best < 0 ? '' : best >= RULES.PRISON_DAYS ? I.cage + I.friend + I.heart : I.cage + Array.from({ length: RULES.PRISON_DAYS }, (_, i) => sun(Math.round(Math.max(0, Math.min(1, best - i)) * 40) / 40)).join(''));
      $('jail').classList.toggle('ready', best >= RULES.PRISON_DAYS);
      $('cross').style.display = G.firstPerson ? 'block' : 'none';
      const a = G.action, b = $('bubble'), p = a && a.icon && project(a.x, a.y, a.z, cam);
      b.hidden = !p;
      if (p) { if (last.b !== a.icon) { last.b = a.icon; b.querySelector('i').innerHTML = I[a.icon]; } b.style.transform = `translate(${Math.max(70, Math.min(innerWidth - 70, p[0]))}px,${Math.max(70, Math.min(innerHeight - 150, p[1]))}px) translate(-50%,-100%)`; }
      // The hand button shows what the hand would do, like the bubble.
      if (G.touch) { put('t-hand', I[p ? a.icon : 'hand']); $('t-hand').classList.toggle('ready', !!p); }
      for (let i = words.length - 1; i >= 0; i--) {
        const w = words[i]; w.t += dt;
        if (w.t > 1.1) { w.el.remove(); words.splice(i, 1); continue; }
        const q = project(w.x, w.y + w.t * 1.3, w.z, cam); w.el.style.display = q ? '' : 'none';
        if (q) w.el.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%) scale(${Math.min(1.2, 0.4 + w.t * 6)})`;
        w.el.style.opacity = Math.min(1, (1.1 - w.t) * 3);
      }
      map(G);
    },
  };
})();
