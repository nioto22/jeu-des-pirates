// The rules of the game, without any graphics. The child's own numbers are marked CHILD.
const RULES = {
  SLAPS_PER_DEATH: 3,      // CHILD: three slaps and we die
  DEATHS_PER_GAME: 3,      // CHILD: three deaths and we go back to the start
  PRISON_DAYS: 2,          // CHILD: two days in prison and the pirate joins us
  SHOTS: 4,                // CHILD (probably) (the child's words, not published)
  SLAPS_TO_STUN: 3,        // mirror of the child's rule, for capturing a pirate alive
  DAY: 90,                 // seconds in one game day, night included
  NIGHT: 25,               // of which night
  PRISON_SLOTS: 12,
  CREW: [1, 1, 4, 5],      // crew places on board, by boat stage: never more than the seats in Actors.boat
  BOAT_SPEED: [12, 16, 18, 22],
  LOOT: 2,                 // pieces dropped by a pirate who is shot
  LOOT_ALIVE: 3,           // pieces from a captured one: riskier, so it pays more
  HOLD: 3,                 // extra crew places with the big hold
  CHEST: 4,                // gold in the chest of a freed village
  SHIP_GOLD: 4, SHIP_HP: 8, CANNON: 4,   // a pirate ship takes 8 bullets or 2 cannonballs
  CAPTAIN_GOLD: 8, CAPTAIN_ALIVE: 16, CAPTAIN_HAT: 4,   // capturing him pays double
  KING_GOLD: 30, KING_HAT: 8,
};

const RECIPES = [
  { id: 'voile',   name: 'Voile',     cost: { bois: 4, tissu: 4 },         boat: 1 },
  { id: 'coque',   name: 'Grand bateau', cost: { bois: 8, fer: 4 },           boat: 2 },
  { id: 'pavillon', name: 'Drapeau',   cost: { tissu: 6, fer: 4 },      boat: 3 },
  { id: 'gant',    name: 'Gros gant', cost: { tissu: 2, fer: 2 } },
  { id: 'bottes',  name: 'Bottes',    cost: { bois: 6, tissu: 6, fer: 6 } },
  { id: 'fusee',   name: "Feu d'artifice", cost: { bois: 1, tissu: 1, fer: 1 }, again: true },
  // Our island. 'up' names a counter in state.up, 'lvl' the value the recipe brings it to.
  // Wood, cloth and iron pile up by the hundred: gold is the real price.
  { id: 'port',    name: 'Port',      cost: { bois: 40, fer: 20 },           up: 'port', lvl: 1, where: 'ile' },
  { id: 'cabane1', name: 'Cabane',    cost: { bois: 30, tissu: 15 },         up: 'cabane', lvl: 1, where: 'ile' },
  { id: 'cabane2', name: 'Cabane',    cost: { bois: 40, tissu: 20, or: 6 },  up: 'cabane', lvl: 2, where: 'ile' },
  { id: 'cabane3', name: 'Cabane',    cost: { bois: 50, tissu: 25, or: 10 }, up: 'cabane', lvl: 3, where: 'ile' },
  { id: 'statue1', name: 'Statue',    cost: { bois: 60, or: 15 },            up: 'statue', lvl: 1, where: 'ile' },
  { id: 'statue2', name: 'Statue en fer', cost: { fer: 60, or: 20 },         up: 'statue', lvl: 2, where: 'ile' },
  { id: 'statue3', name: 'Statue en or', cost: { or: 25 },                   up: 'statue', lvl: 3, where: 'ile' },
  // Built at the port, on the big ship.
  { id: 'cale',    name: 'Grande cale', cost: { bois: 40, or: 6 },           up: 'cale', lvl: 1, needs: { boat: 2, port: 1 } },
  { id: 'voiledor', name: 'Voiles dorées', cost: { tissu: 40, or: 18 },      up: 'voiles', lvl: 1, needs: { boat: 3, port: 1 } },
  { id: 'canons',  name: 'Canons',    cost: { fer: 30, or: 8 },              up: 'canons', lvl: 1, needs: { boat: 2, port: 1, level: 3 } },
  { id: 'blindage', name: 'Coque en fer', cost: { fer: 50, or: 12 },         up: 'coque', lvl: 1, needs: { boat: 2, port: 1, level: 3 } },
  // For us.
  { id: 'perroquet', name: 'Perroquet', cost: { tissu: 15, or: 6 },          up: 'perroquet', lvl: 1 },
  { id: 'longuevue', name: 'Longue-vue', cost: { fer: 15, or: 10 },          up: 'longuevue', lvl: 1 },
];
const UPS = ['port', 'cabane', 'statue', 'canons', 'cale', 'coque', 'voiles', 'perroquet', 'longuevue'];

const NAMES = ['Moufle', 'Nouille', 'Grelot', 'Boulon', 'Crevette', 'Biscuit', 'Zigzag', 'Pantoufle', 'Bigorneau', 'Radis', 'Tartine', 'Chaussette'];

// CHILD: ten islands, ours in the middle and nine around.
const ISLANDS = [
  { name: 'La Maison',        x: 0,    z: 0,    r: 28, base: 0 },
  { name: 'Île Coco',         x: 0,    z: -165, r: 24, base: 3 },
  { name: 'Île Moulin',       x: 132,  z: -157, r: 26, base: 3 },
  { name: 'Île Citrouille',   x: 222,  z: -39,  r: 26, base: 3 },
  { name: 'Île Glagla',       x: 178,  z: 102,  r: 28, base: 4 },
  { name: 'Île Volcan',       x: 79,   z: 216,  r: 28, base: 4 },
  { name: 'Île Bonbon',       x: -72,  z: 197,  r: 28, base: 4 },
  { name: 'Île Fantôme',      x: -204, z: 118,  r: 30, base: 5 },
  { name: 'Île Cactus',       x: -212, z: -37,  r: 30, base: 5 },
  { name: 'Île des Pirates', x: -154, z: -184, r: 32, base: 5 },
];

const Rules = {
  newGame() {
    return {
      version: 2, level: 1, slaps: 0, deaths: 0, time: 0,
      items: { bois: 0, tissu: 0, fer: 0, or: 0 }, boat: 0, gant: false, bottes: false,
      up: Object.fromEntries(UPS.map(k => [k, 0])),   // what we built since version 2
      chests: [],                      // islands whose chest is opened, this level
      ships: [],                       // pirate ships beaten, this level
      hats: [],                        // one per prisoner: true for a captain
      seen: 1,                         // the news of levels up to this one were shown
      beaten: ISLANDS.map(() => []),   // per island: numbers of the pirates shot or captured
      prison: [],                      // seconds already spent inside, one entry per prisoner
      crew: [], joined: 0,
      burnt: [],                       // houses left black, as "island-house"
    };
  },
  // CHILD: level 2 has more pirates.
  pirateCount(isl, level) { const b = ISLANDS[isl].base; return b ? Math.min(10, b + 2 * (level - 1)) : 0; },
  left(s, isl) { return Rules.pirateCount(isl, s.level) - s.beaten[isl].length; },
  isFree(s, isl) { return Rules.left(s, isl) <= 0; },
  freeCount(s) { return ISLANDS.filter((_, i) => i > 0 && Rules.isFree(s, i)).length; },
  allFree(s) { return Rules.freeCount(s) === ISLANDS.length - 1; },
  // Pirates with a cooking pot on the head: the bullet goes "dong", a slap knocks it off.
  hasPot(isl, n, level) { const c = Rules.pirateCount(isl, level); return n >= c - Math.min(3, c - 3); },
  lootOf(isl, n) {
    if (isl === 1 && n < 3) return ['bois', 'tissu', 'tissu'][n];
    return ['fer', 'bois', 'tissu'][(isl + n) % 3];
  },
  // A pirate leaves the island for good, shot or captured, and gives what he carried.
  beat(s, isl, n, loot = RULES.LOOT) {
    if (s.beaten[isl].includes(n)) return false;
    s.beaten[isl].push(n);
    s.items[Rules.lootOf(isl, n)] += loot;
    if (Rules.isCaptain(isl, n, s.level)) s.items.or += Rules.settings(s.level).king ? RULES.KING_GOLD : loot === RULES.LOOT_ALIVE ? RULES.CAPTAIN_ALIVE : RULES.CAPTAIN_GOLD;
    if (Rules.isFree(s, isl)) { s.slaps = 0; s.items.bois += 2; }
    return true;
  },
  capture(s, isl, n) {
    if (s.prison.length >= RULES.PRISON_SLOTS || !Rules.beat(s, isl, n, RULES.LOOT_ALIVE)) return false;
    s.prison.push(0); s.hats.push(Rules.isCaptain(isl, n, s.level));
    return true;
  },
  tick(s, dt) {
    s.time += dt;
    for (let i = 0; i < s.prison.length; i++) s.prison[i] = Math.min(RULES.DAY * RULES.PRISON_DAYS, s.prison[i] + dt);
  },
  days(sec) { return sec / RULES.DAY; },
  readyCount(s) { return s.prison.filter(p => p >= RULES.DAY * RULES.PRISON_DAYS).length; },
  release(s) {
    const i = s.prison.findIndex(p => p >= RULES.DAY * RULES.PRISON_DAYS);
    if (i < 0) return null;
    s.prison.splice(i, 1);
    const name = (s.hats.splice(i, 1)[0] ? 'Capitaine ' : '') + NAMES[s.joined++ % NAMES.length];
    s.crew.push(name);
    return name;
  },
  aboard(s) { return Math.min(s.crew.length, RULES.CREW[s.boat] + (s.boat >= 2 && s.up.cale ? RULES.HOLD : 0)); },
  // Returns 'hit', 'death' or 'restart'.
  slapPlayer(s) {
    s.slaps++;
    if (s.slaps < RULES.SLAPS_PER_DEATH) return 'hit';
    s.slaps = 0; s.deaths++;
    if (s.deaths < RULES.DEATHS_PER_GAME) return 'death';
    Rules.restart(s);
    return 'restart';
  },
  // CHILD (the child's words, not published)
  // Level 1 again, pirates included: without crew or boat, a higher level cannot be won back.
  // Our island's buildings are "what we were meant to have": they stay.
  restart(s) { const keep = { port: s.up.port, cabane: s.up.cabane, statue: s.up.statue }, seen = s.seen; Object.assign(s, Rules.newGame(), { seen }); Object.assign(s.up, keep); },
  // Shown at the workbench: the next step of each thing, never what is owned or locked.
  offered(s, r) {
    if (Rules.owned(s, r)) return false;
    if (r.boat && s.boat !== r.boat - 1) return false;
    if (r.up && s.up[r.up] !== r.lvl - 1) return false;
    const n = r.needs || {};
    if (r.cost.or && !s.items.or && !Rules.has(s.level, 'chests')) return false;   // no gold exists yet
    return !(n.boat > s.boat) && !(n.port > s.up.port) && !(n.level > s.level);
  },
  canCraft(s, id) {
    const r = RECIPES.find(x => x.id === id);
    return !!r && Rules.offered(s, r) && Object.entries(r.cost).every(([k, n]) => s.items[k] >= n);
  },
  owned(s, r) { return r.again ? false : r.boat ? s.boat >= r.boat : r.up ? s.up[r.up] >= r.lvl : !!s[r.id]; },
  craft(s, id) {
    if (!Rules.canCraft(s, id)) return false;
    const r = RECIPES.find(x => x.id === id);
    for (const [k, n] of Object.entries(r.cost)) s.items[k] -= n;
    if (r.boat) s.boat = r.boat; else if (r.up) s.up[r.up] = r.lvl; else if (!r.again) s[id] = true;
    return true;
  },
  // A chest left behind is not lost: its gold comes with the next level.
  nextLevel(s) { ISLANDS.forEach((_, i) => { if (Rules.has(s.level, 'chests') && i && Rules.isFree(s, i) && !s.chests.includes(i)) s.items.or += RULES.CHEST; }); s.level++; s.beaten = ISLANDS.map(() => []); s.burnt = []; s.chests = []; s.ships = []; s.slaps = 0; s.deaths = 0; },
  // --- What each level brings. Always a function of the level, never stored. ---
  has(level, what) { return level >= { chests: 2, ships: 3, captain: 4 }[what]; },
  isCaptain(isl, n, level) { return Rules.has(level, 'captain') && isl === 9 && n === 0; },
  // One new thing per level up to 10, then the weathers take turns.
  settings(level) {
    const w = level > 10 ? ['night', 'fog', 'storm'][level % 3] : null;
    return {
      ships: level >= 8 ? 4 : level >= 3 ? 2 : 0,
      longNight: level === 5 || level === 9 || w === 'night',   // 55 s of night in each 90 s day
      fog: level === 6 || level === 9 || w === 'fog',
      storm: level === 7 || w === 'storm',
      king: level >= 10,
      news: { 2: ['chest'], 3: ['ship'], 4: ['captain'], 5: ['night'], 6: ['fog'], 7: ['storm'], 8: ['fleet'], 9: ['night', 'fog'], 10: ['king'] }[level] || (w ? [w] : []),
    };
  },
  // What an old save discovers at once when it first opens this version.
  newsUpTo(level, from = 2) { const all = []; for (let l = from; l <= level; l++) for (const n of Rules.settings(l).news) if (!all.includes(n)) all.push(n); return all; },
  // The news not shown yet, once: one level after another, or all at once for an old save.
  takeNews(s) { const n = Rules.newsUpTo(s.level, s.seen + 1); s.seen = Math.max(s.seen, s.level); return n; },
  // The chest of a freed village, opened once per level.
  openChest(s, isl) {
    if (!Rules.has(s.level, 'chests') || !Rules.isFree(s, isl) || !isl || s.chests.includes(isl)) return 0;
    s.chests.push(isl); s.items.or += RULES.CHEST; return RULES.CHEST;
  },
  beatShip(s, k) { if (s.ships.includes(k)) return false; s.ships.push(k); s.items.or += RULES.SHIP_GOLD; return true; },
  // A damaged or foreign save gives null, and the caller starts a new game.
  // Version 1 saves (before the island and boat upgrades) are completed, never reset.
  load(text) {
    try {
      const s = JSON.parse(text), f = Rules.newGame();
      if (!s || (s.version !== 1 && s.version !== 2) || !['level', 'items', 'boat', 'beaten', 'prison', 'crew', 'burnt'].every(k => k in s)) return null;
      const out = Object.assign(f, s, { version: 2, items: { ...f.items, ...s.items }, up: { ...f.up, ...s.up } });
      if (out.hats.length !== out.prison.length) out.hats = out.prison.map((_, i) => !!out.hats[i]);
      // A save can now come from an imported file: whole numbers and the prison size are checked too.
      const num = v => Number.isFinite(v) && v >= 0, int = v => Number.isInteger(v) && v >= 0;
      const ok = [out.time, out.seen].every(num) && [out.level, out.slaps, out.deaths, out.boat, out.joined].every(int) &&
        out.level >= 1 && out.boat <= 3 && Object.keys(f.items).every(k => num(out.items[k])) && UPS.every(k => int(out.up[k]) && out.up[k] <= 3) &&
        out.beaten.length === ISLANDS.length && out.beaten.every(Array.isArray) && out.prison.every(num) && out.prison.length <= RULES.PRISON_SLOTS && Array.isArray(out.hats) &&
        [out.burnt, out.chests, out.ships].every(Array.isArray) && out.crew.every(n => typeof n === 'string') && out.crew.length <= 1000 &&
        [...out.beaten.flat(), ...out.chests, ...out.ships].every(Number.isInteger) && out.burnt.every(b => typeof b === 'string');
      return ok ? out : null;
    } catch { return null; }
  },
};

if (typeof module !== 'undefined') module.exports = { RULES, RECIPES, ISLANDS, NAMES, UPS, Rules };
