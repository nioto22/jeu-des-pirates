// Run with: node test/rules.test.js
const assert = require('node:assert');
const { RULES, RECIPES, ISLANDS, UPS, Rules } = require('../jeu/rules.js');
const fs = require('node:fs'), path = require('node:path');

// Ten islands, ours has no pirates.
assert.equal(ISLANDS.length, 10);
let s = Rules.newGame();
assert.equal(Rules.pirateCount(0, 1), 0);
assert.ok(!Rules.allFree(s));

// Three slaps = one death, three deaths = back to the start with the starting kit.
s.level = 2; s.items.bois = 5; s.boat = 2; s.crew = ['Moufle']; s.prison = [10]; s.gant = true;
Rules.beat(s, 1, 0);
const seen = []; for (let i = 0; i < 9; i++) seen.push(Rules.slapPlayer(s));
assert.deepEqual(seen, ['hit', 'hit', 'death', 'hit', 'hit', 'death', 'hit', 'hit', 'restart']);
assert.deepEqual([s.items.bois, s.boat, s.crew.length, s.prison.length, s.gant, s.deaths, s.slaps], [0, 0, 0, 0, false, 0, 0]);
assert.deepEqual(s, Rules.newGame(), 'a full restart at level 1');

// Two full days in prison, not one, then the pirate joins.
s = Rules.newGame();
assert.ok(Rules.capture(s, 1, 0));
assert.equal(Rules.left(s, 1), 2, 'a captured pirate has left the village');
Rules.tick(s, RULES.DAY); assert.equal(Rules.release(s), null);
Rules.tick(s, RULES.DAY - 1); assert.equal(Rules.release(s), null);
Rules.tick(s, 1); assert.equal(Rules.release(s), 'Moufle');
assert.deepEqual([s.prison.length, s.crew.length], [0, 1]);

// The prison has a limit, and a refused capture does not lose the pirate.
s = Rules.newGame();
for (let n = 0; n < RULES.PRISON_SLOTS; n++) assert.ok(Rules.capture(s, 7, n));
assert.ok(!Rules.capture(s, 7, RULES.PRISON_SLOTS)); assert.equal(s.beaten[7].length, RULES.PRISON_SLOTS);

// Pots: none on the first three islands, then one, then two.
const pots = i => Array.from({ length: Rules.pirateCount(i, 1) }, (_, n) => Rules.hasPot(i, n, 1)).filter(Boolean).length;
assert.deepEqual([1, 2, 3, 4, 5, 6, 7, 8, 9].map(pots), [0, 0, 0, 1, 1, 1, 2, 2, 2]);

// Beating the same pirate twice gives loot once.
s = Rules.newGame(); Rules.beat(s, 2, 0); const before = JSON.stringify(s.items);
assert.ok(!Rules.beat(s, 2, 0)); assert.equal(JSON.stringify(s.items), before);

// All villages free = level 2 with more pirates, belongings kept.
s = Rules.newGame(); s.boat = 2;
ISLANDS.forEach((_, i) => { for (let n = 0; n < Rules.pirateCount(i, 1); n++) Rules.beat(s, i, n); });
assert.ok(Rules.allFree(s));
const items = s.items.bois; Rules.nextLevel(s);
assert.equal(s.level, 2); assert.equal(s.boat, 2); assert.equal(s.items.bois, items);
assert.ok(!Rules.allFree(s)); assert.ok(Rules.pirateCount(1, 2) > Rules.pirateCount(1, 1));

// Level 1 loot pays for every useful recipe, and the sail is affordable after the first island.
s = Rules.newGame();
for (let n = 0; n < 3; n++) Rules.beat(s, 1, n);
assert.ok(Rules.craft(s, 'voile'), 'sail after island 1');
assert.ok(!Rules.craft(s, 'voile'), 'only once'); assert.ok(!Rules.canCraft(s, 'pavillon'), 'boat stages in order');
for (let i = 2; i < 10; i++) for (let n = 0; n < Rules.pirateCount(i, 1); n++) Rules.beat(s, i, n);
for (const r of RECIPES.filter(r => r.id !== 'voile' && !r.up)) assert.ok(Rules.craft(s, r.id), r.id);

// Saves survive a round trip, and broken ones are refused.
assert.deepEqual(Rules.load(JSON.stringify(s)), s);
for (const bad of [null, '', '{}', '{"version":1}', JSON.stringify({ ...s, level: 'x' }), JSON.stringify({ ...s, beaten: [] })]) assert.equal(Rules.load(bad), null);
// An imported file cannot break the game: whole numbers, at most 12 prisoners, hats as a list.
for (const bad of [{ boat: 2.5 }, { level: 1.5 }, { joined: 0.5 }, { prison: Array(13).fill(1) }, { prison: [1], hats: 'x' }, { up: { ...s.up, cabane: 9 } },
  { crew: Array(1001).fill('Moufle') }, { chests: ['x'] }, { burnt: [3] }, { beaten: s.beaten.map(() => [0.5]) }]) assert.equal(Rules.load(JSON.stringify({ ...s, ...bad })), null, JSON.stringify(bad).slice(0, 40));

// --- Version 2: our island, the boat parts, gold ---------------------------------------

// Version 1 saves (test/fixtures, levels 5 and 6) load whole, completed, and nothing is lost.
for (const n of [5, 6]) {
  const old = JSON.parse(fs.readFileSync(path.join(__dirname, `fixtures/save-niveau-${n}.json`), 'utf8')), m = Rules.load(JSON.stringify(old));
  assert.ok(m, `level ${n} save loads`);
  assert.equal(m.version, 2); assert.equal(m.items.or, 0); assert.ok(UPS.every(k => m.up[k] === 0));
  assert.equal(m.hats.length, m.prison.length);
  for (const k of ['level', 'boat', 'crew', 'beaten', 'prison', 'burnt', 'gant', 'bottes', 'joined', 'deaths', 'slaps']) assert.deepEqual(m[k], old[k], k);
  for (const k of ['bois', 'tissu', 'fer']) assert.equal(m.items[k], old.items[k]);
  assert.deepEqual(Rules.load(JSON.stringify(m)), m, 'and survives a second round trip');
}

// The workbench offers only the next step; port and first cabin need no gold.
s = Rules.load(fs.readFileSync(path.join(__dirname, 'fixtures/save-niveau-6.json'), 'utf8'));
const offered = () => RECIPES.filter(r => Rules.offered(s, r)).map(r => r.id);
assert.deepEqual(offered(), ['fusee', 'port', 'cabane1', 'statue1', 'perroquet', 'longuevue']);
assert.ok(Rules.craft(s, 'port') && Rules.craft(s, 'cabane1')); assert.ok(!Rules.canCraft(s, 'cabane2'), 'gold needed');
assert.deepEqual(offered(), ['fusee', 'cabane2', 'statue1', 'cale', 'voiledor', 'canons', 'blindage', 'perroquet', 'longuevue']);
assert.ok(offered().length <= 12, 'fits the bench');
s.items.or = 100; assert.ok(Rules.craft(s, 'cale')); assert.equal(Rules.aboard(s), 8);

// Chests: from level 2, once per freed village and per level.
s = Rules.newGame(); for (let n = 0; n < 3; n++) Rules.beat(s, 1, n);
assert.equal(Rules.openChest(s, 1), 0, 'no chest at level 1');
s = Rules.newGame(); s.level = 2; for (let n = 0; n < Rules.pirateCount(1, 2); n++) Rules.beat(s, 1, n); s.items.or = 0;
assert.equal(Rules.openChest(s, 2), 0, 'not before the village is free');
assert.equal(Rules.openChest(s, 1), RULES.CHEST); assert.equal(Rules.openChest(s, 1), 0); assert.equal(s.items.or, RULES.CHEST);
Rules.nextLevel(s); assert.deepEqual([s.chests, s.ships], [[], []]);
// A chest left unopened when the level ends still pays.
s = Rules.newGame(); s.level = 2; for (let n = 0; n < Rules.pirateCount(1, 2); n++) Rules.beat(s, 1, n); s.items.or = 0;
Rules.nextLevel(s); assert.equal(s.items.or, RULES.CHEST);
// At level 1 there is no gold yet: the bench does not tease with gold prices.
s = Rules.newGame(); assert.ok(RECIPES.filter(r => Rules.offered(s, r)).every(r => !r.cost.or));

// The captain: island 9, pirate 0, from level 4; captured he pays double and keeps his hat.
s = Rules.newGame(); s.level = 4;
assert.ok(Rules.isCaptain(9, 0, 4) && !Rules.isCaptain(9, 0, 3) && !Rules.isCaptain(8, 0, 4));
assert.ok(Rules.capture(s, 9, 0)); assert.equal(s.items.or, RULES.CAPTAIN_ALIVE); assert.deepEqual(s.hats, [true]);
Rules.tick(s, RULES.DAY * 2); assert.equal(Rules.release(s), 'Capitaine Moufle'); assert.deepEqual(s.hats, []);
s = Rules.newGame(); s.level = 4; Rules.beat(s, 9, 0); assert.equal(s.items.or, RULES.CAPTAIN_GOLD);
s = Rules.newGame(); s.level = 10; Rules.beat(s, 9, 0); assert.equal(s.items.or, RULES.KING_GOLD);

// Ships give gold once.
s = Rules.newGame(); assert.ok(Rules.beatShip(s, 1)); assert.ok(!Rules.beatShip(s, 1)); assert.equal(s.items.or, RULES.SHIP_GOLD);

// Third death: back to level 1 with nothing, except the buildings of our island.
s = Rules.newGame(); s.level = 6; s.items.or = 50; s.up.port = 1; s.up.cabane = 2; s.up.statue = 1; s.up.canons = 1; s.crew = ['Moufle'];
for (let i = 0; i < 9; i++) Rules.slapPlayer(s);
assert.deepEqual([s.level, s.items.or, s.up.canons, s.crew.length], [1, 0, 0, 0]);
assert.deepEqual([s.up.port, s.up.cabane, s.up.statue], [1, 2, 1]);
assert.equal(s.seen, 1, 'seen kept');

// Every level from 2 to 10 brings something new; the economy matches study 6.
for (let l = 2; l <= 10; l++) assert.ok(Rules.settings(l).news.length, 'level ' + l);
assert.equal(RECIPES.reduce((a, r) => a + (r.cost.or || 0), 0), 136);
const goldPerLevel = l => 9 * RULES.CHEST + Rules.settings(l).ships * RULES.SHIP_GOLD + (Rules.has(l, 'captain') ? RULES.CAPTAIN_GOLD : 0);
assert.deepEqual([2, 3, 4, 6].map(goldPerLevel), [36, 44, 52, 52]);
assert.deepEqual(Rules.newsUpTo(6), ['chest', 'ship', 'captain', 'night', 'fog']);
// An old level-6 save sees everything new once; then each level shows its own news once.
s = Rules.load(fs.readFileSync(path.join(__dirname, 'fixtures/save-niveau-6.json'), 'utf8'));
assert.deepEqual(Rules.takeNews(s), ['chest', 'ship', 'captain', 'night', 'fog']); assert.deepEqual(Rules.takeNews(s), []);
Rules.nextLevel(s); assert.deepEqual(Rules.takeNews(s), ['storm']);
s = Rules.newGame(); assert.deepEqual(Rules.takeNews(s), [], 'nothing at level 1');
console.log('rules ok');
