// Runs the real game in a headless Chrome with its own empty profile: a player's own save is never touched.
// Run with: node test/browser.test.js   (needs Google Chrome and a playwright-core somewhere; see PLAYWRIGHT_CORE)
const assert = require('node:assert');
const fs = require('node:fs');
const { playwright, CHROME, PAGE, KEY, fixture, open, run } = require('./harness.js');
const saved = page => page.evaluate(k => JSON.parse(localStorage.getItem(k)), KEY);
const sane = s => JSON.stringify(s, (k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('not a number in ' + k); return v; });

async function migration(browser, n) {
  const before = JSON.parse(fixture(n));
  const { ctx, page, errors } = await open(browser, fixture(n));
  assert.equal(await page.textContent('#play'), 'CONTINUER', `level ${n}: the save is offered`);
  await page.click('#play'); await run(page, 20);
  for (let round = 0; round < 2; round++) {
    await page.evaluate(() => G.save()); const s = await saved(page); sane(s);
    assert.equal(s.level, before.level); assert.equal(s.boat, before.boat); assert.deepEqual(s.crew, before.crew);
    assert.deepEqual(s.beaten, before.beaten); assert.equal(s.prison.length, before.prison.length);
    for (const k of Object.keys(before.items)) assert.ok(s.items[k] >= before.items[k], `level ${n}: ${k} kept`);
    await page.reload(); await page.waitForFunction(() => typeof G !== 'undefined');
    assert.equal(await page.textContent('#play'), 'CONTINUER'); await page.click('#play'); await run(page, 20);
  }
  assert.deepEqual(errors, []); await ctx.close();
  console.log(`save level ${n} ok`);
}

// A broken save is kept aside, never silently lost.
async function broken(browser) {
  const { ctx, page } = await open(browser, '{"version":1,"level":"oops"}');
  assert.equal(await page.textContent('#play'), 'JOUER');
  const kept = await page.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + '-secours')).map(x => localStorage.getItem(x)), KEY);
  assert.deepEqual(kept, ['{"version":1,"level":"oops"}']);
  await ctx.close(); console.log('broken save kept aside ok');
}

// Two tabs: an old tab never writes over a newer save, whether it was paused, on the title screen or missed the event.
async function twoTabs(browser) {
  const { ctx, page: a, errors } = await open(browser, fixture(6));
  const ready = p => p.waitForFunction(() => typeof G !== 'undefined');
  const b = await ctx.newPage(); b.on('pageerror', e => errors.push(e.message)); await b.goto(PAGE); await ready(b);
  const gold = (p, n) => p.evaluate(n => { G.state.items.or = n; G.save(); }, n);
  // The review's case: A paused, B plays and saves, A comes back.
  await a.click('#play'); await a.evaluate(() => G.pause());
  await b.click('#play'); await Promise.all([a.waitForEvent('load'), gold(b, 999)]); await ready(a);
  assert.equal(await a.evaluate(() => G.mode), 'title', 'the old tab reloaded');
  // A playing again makes B, which was playing, reload in turn.
  await a.click('#play'); await Promise.all([b.waitForEvent('load'), run(a, 12)]); await ready(b);
  await a.evaluate(() => G.save());
  assert.equal((await saved(a)).items.or, 999, 'the old tab continues the newer game');
  // A on the title screen picks up B's save without reloading.
  await b.click('#play'); await Promise.all([a.waitForEvent('load'), gold(b, 500)]); await ready(a);
  await gold(b, 501); await a.waitForFunction(() => document.querySelector('#play').textContent === 'CONTINUER');
  await a.click('#play'); assert.equal(await a.evaluate(() => G.state.items.or), 501);
  // No event at all (the same tab writes behind the game's back): the guard in save() still refuses.
  const other = JSON.stringify({ ...await saved(a), joined: 77 });
  await a.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, other]);
  await Promise.all([a.waitForEvent('load'), a.evaluate(() => G.save()).catch(() => {})]);
  assert.equal(await a.evaluate(k => localStorage.getItem(k), KEY), other, 'not overwritten');
  assert.deepEqual(errors, []); await ctx.close();
  console.log('two tabs ok');
}

// "Nouvelle partie" keeps the old game aside, twice in a row, and the title gives the level 6 back unchanged.
async function wipeAndRestore(browser) {
  const { ctx, page, errors } = await open(browser, fixture(6));
  for (let round = 0; round < 2; round++) {
    await page.click('#fresh'); await page.click('#yes'); await run(page, 3); await page.evaluate(() => G.save());
    assert.equal((await saved(page)).level, 1);
    await page.reload(); await page.waitForFunction(() => typeof G !== 'undefined');
    assert.equal(await page.textContent('#back'), "Partie d'avant : niveau 6");
  }
  await page.click('#back');
  assert.deepEqual(await saved(page), JSON.parse(fixture(6)), 'the level 6 save comes back exactly');
  assert.ok(await page.isHidden('#back')); assert.equal(await page.textContent('#play'), 'CONTINUER');
  const aside = await page.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + '-secours-')).map(x => JSON.parse(localStorage.getItem(x)).level), KEY);
  assert.deepEqual([...new Set(aside)].sort(), [1, 6], 'the level 1 game is kept aside too (identical copies once)');
  await page.click('#play'); assert.equal(await page.evaluate(() => G.state.level), 6);
  assert.deepEqual(errors, []); await ctx.close();
  console.log('new game kept aside and restored ok');
}

// The third death still starts over, but the level 6 is kept aside, at the start of its last life, and the title gives it back.
async function thirdDeath(browser) {
  const { ctx, page, errors } = await open(browser, fixture(6));
  await page.click('#play'); await run(page, 1);
  const before = await page.evaluate(() => { const P = G.player; G.state.deaths = 2; G.state.slaps = 2; P.safe = 0; P.down = 0; const s = JSON.parse(JSON.stringify(G.state)); G.slapPlayer({ x: P.x + 1, z: P.z }); return { ...s, slaps: 0 }; });
  assert.equal((await saved(page)).level, 1, 'the rule still applies');
  const copy = await page.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k + '-secours-')).map(x => JSON.parse(localStorage.getItem(x))).find(s => s.level === 6), KEY);
  assert.deepEqual(copy, before, 'the level 6 is kept as it was, at the start of its last life');
  await run(page, 4); await page.reload(); await page.waitForFunction(() => typeof G !== 'undefined');
  assert.equal(await page.textContent('#back'), "Partie d'avant : niveau 6");
  await page.click('#back'); await page.click('#play'); assert.deepEqual(await page.evaluate(() => [G.state.level, G.state.deaths]), [6, 2]);
  assert.deepEqual(errors, []); await ctx.close();
  console.log('third death kept aside ok');
}

// Every 2 levels the victory screen offers to keep the game in a file; the other levels say nothing.
async function remind(browser) {
  for (const level of [6, 5]) {
    const { ctx, page, errors } = await open(browser, fixture(6));
    await page.evaluate(([k, level]) => { const s = JSON.parse(localStorage.getItem(k)); s.level = level; s.beaten = ISLANDS.map((_, i) => i ? Array.from({ length: Rules.pirateCount(i, level) }, (_, n) => n) : []); localStorage.setItem(k, JSON.stringify(s)); }, [KEY, level]);
    await page.reload(); await page.waitForFunction(() => typeof G !== 'undefined');
    await page.click('#play'); await page.waitForFunction(() => { G.step(0.05); return G.mode === 'won'; });
    assert.equal(await page.isVisible('#remind'), level === 6, `reminder at level ${level}`);
    if (level === 6) {
      const [file] = await Promise.all([page.waitForEvent('download'), page.click('#keep')]);
      assert.equal(JSON.parse(fs.readFileSync(await file.path(), 'utf8')).level, 6); assert.equal(await page.textContent('#remind'), "C'est enregistré !");
    }
    await page.click('#next'); assert.equal(await page.evaluate(() => G.state.level), level + 1);
    assert.deepEqual(errors, [], `level ${level}`); await ctx.close();
  }
  console.log('save reminder ok');
}

// The level 6 save goes out to a file and comes back in another browser; a bad file changes nothing.
async function exportImport(browser) {
  const { ctx, page } = await open(browser, fixture(6));
  const [file] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  const text = fs.readFileSync(await file.path(), 'utf8');
  assert.equal(text, fixture(6)); assert.match(file.suggestedFilename(), /^pirates-niveau-6-\d{4}-\d\d-\d\d\.json$/);
  await ctx.close();
  const fresh = await open(browser, null), p = fresh.page;
  assert.ok(await p.isHidden('#export'));
  await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2,"level":"x"}') });
  await p.waitForFunction(() => document.querySelector('#import').textContent.startsWith('Fichier illisible'));
  assert.equal(await p.evaluate(k => localStorage.getItem(k), KEY), null);
  await p.setInputFiles('#file', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(text) });
  await p.waitForFunction(() => document.querySelector('#play').textContent === 'CONTINUER');
  await p.click('#play'); assert.deepEqual(await p.evaluate(() => [G.state.level, G.state.crew]), [6, JSON.parse(text).crew]);
  assert.deepEqual(fresh.errors, []); await fresh.ctx.close();
  console.log('export and import ok');
}

// Random keys for a long while, from a fresh game and from the level 6 save: no error, no NaN.
async function mash(browser, save, label) {
  const { ctx, page, errors } = await open(browser, save);
  await page.click('#play');
  await page.evaluate(() => {
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const codes = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'];
    for (let i = 0; i < 6000; i++) {
      if (G.mode === 'bench') { if (rnd() < 0.5) document.dispatchEvent(new KeyboardEvent('keydown', { code: ['KeyE', 'ArrowRight', 'Escape'][i % 3], bubbles: true })); else G.resume(); }
      if (G.mode !== 'play') G.resume();
      const c = codes[rnd() * codes.length | 0]; if (rnd() < 0.5) G.keys.add(c); else G.keys.delete(c);
      const r = rnd(); if (r < 0.06) G.act(); else if (r < 0.12) G.shoot(); else if (r < 0.13) dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }));
      // Every so often teleport near an island so the bot meets pirates, ships and buildings.
      if (i % 600 === 0) { const isl = ISLANDS[i / 600 % ISLANDS.length]; G.player.x = isl.x + 2; G.player.z = isl.z + 9; G.player.mode = 'foot'; }
      G.step(0.05);
    }
  });
  await page.evaluate(() => G.save()); sane(await saved(page));
  assert.ok(await page.evaluate(k => Rules.load(localStorage.getItem(k)) !== null, KEY), `${label}: the save written still loads`);
  assert.deepEqual(errors, [], label); await ctx.close();
  console.log(`mashing ${label} ok`);
}

// The smallest loop on the level 6 save: open a chest, build at the bench, see it on our island and on the boat.
async function progression(browser) {
  const { ctx, page, errors } = await open(browser, fixture(6));
  await page.click('#play'); await run(page, 1);
  const r = await page.evaluate(() => {
    const out = {}, P = G.player, goTo = (o, dx = 1.2) => { P.mode = 'foot'; P.x = o.x + dx; P.z = o.z + dx; P.y = World.ground(P.x, P.z); for (let k = 0; k < 10; k++) G.step(0.05); };
    out.goalFirst = G.goal && G.goal.name;
    out.chests = ISLANDS.filter(i => i.chest && i.chest.g.visible).map(i => i.i);
    goTo(ISLANDS[1].chest); G.act(); out.gold = G.state.items.or;
    goTo(ISLANDS[0].bench); G.act(); out.mode = G.mode;
    const press = c => document.dispatchEvent(new KeyboardEvent('keydown', { code: c, bubbles: true }));
    press('KeyE');                                  // the first card is the port
    out.port = ISLANDS[0].built.port.g.visible;
    G.state.items.or = 30; goTo(ISLANDS[0].bench); G.act();
    const i = [...document.querySelectorAll('#cards .card')].findIndex(c => c.textContent.includes('Grande cale'));
    for (let k = 0; k < i; k++) press('ArrowRight'); press('KeyE');
    out.seats = G.boat.model.seats.length; out.aboard = Rules.aboard(G.state);
    G.state.crew.length >= 8 && goTo(ISLANDS[1]);   // eight crew walking beside us on land
    return out;
  });
  assert.deepEqual(r, { goalFirst: 'La Maison', chests: [1, 2], gold: 4, mode: 'bench', port: true, seats: 8, aboard: 8 });
  assert.deepEqual(errors, []); await ctx.close();
  console.log('progression loop ok');
}

// The captain: four slaps knock his big hat off, three more stun him, then he goes to prison and pays double.
async function captain(browser) {
  const { ctx, page, errors } = await open(browser, null);
  await page.click('#play');
  const r = await page.evaluate(() => {
    G.state.level = 4; G.populate();
    const c = G.pirates.find(p => p.captain), P = G.player, out = { hat: c.pot };
    let tries = 0;
    while (G.pirates.includes(c) && tries++ < 60) {
      P.mode = 'foot'; P.safe = 99; P.x = c.x + 1.2; P.z = c.z; P.y = c.y; P.yaw = A_angle(P, c);
      G.act(); for (let k = 0; k < 8; k++) G.step(0.05);
    }
    function A_angle(a, b) { return Math.atan2(b.x - a.x, b.z - a.z); }
    out.gone = !G.pirates.includes(c); out.gold = G.state.items.or; out.hats = G.state.hats; out.tries = tries;
    return out;
  });
  assert.equal(r.hat, 4); assert.ok(r.gone, 'captured'); assert.equal(r.gold, 16); assert.deepEqual(r.hats, [true]);
  assert.deepEqual(errors, []); await ctx.close();
  console.log(`captain ok (${r.tries} hand presses)`);
}

// Pirate ships: they shoot at our boat without costing a heart; 8 bullets or 2 cannonballs beat one.
async function ships(browser) {
  const { ctx, page, errors } = await open(browser, null);
  await page.click('#play');
  const r = await page.evaluate(() => {
    const s = G.state; s.level = 3; s.boat = 2; G.populate();
    const out = { ships: G.ships.length }, P = G.player, B = G.boat;
    const fight = () => {
      const sh = G.ships[0], kinds = []; let shots = 0, stunned = false;
      for (let i = 0; i < 2000 && G.ships.includes(sh); i++) {
        const a = sh.angle + 0.3 * sh.dir; B.x = sh.isl.x + Math.sin(a) * sh.rad; B.z = sh.isl.z + Math.cos(a) * sh.rad; B.speed = 0;
        P.mode = 'boat'; P.yaw = Math.atan2(sh.x - B.x, sh.z - B.z); B.yaw = P.yaw;
        if (i === 0) G.step(0.05);   // aim at the ship before the first shot
        const before = G.bullets.length; G.shoot(); if (G.bullets.length > before) { shots++; kinds.push(G.bullets.at(-1).target && G.bullets.at(-1).target.kind); }
        G.step(0.05); if (B.stun > 0) stunned = true;
      }
      return { gone: !G.ships.includes(sh), shots, stunned, kinds };
    };
    // Parked next to a ship, the boat gets hit: it stops, no heart is lost.
    { const sh = G.ships[1]; let stunned = false; P.mode = 'boat'; const a = sh.angle + 0.25 * sh.dir; B.x = sh.isl.x + Math.sin(a) * (sh.rad + 5); B.z = sh.isl.z + Math.cos(a) * (sh.rad + 5);
      for (let i = 0; i < 160; i++) { G.step(0.05); if (B.stun > 0) stunned = true; } out.parked = stunned; }
    const c0 = G.crates.length; out.pistol = fight(); out.slaps = s.slaps; out.gold = s.items.or; out.crates = G.crates.length - c0;
    s.up.canons = 1; s.up.port = 1; G.populate(); out.left = G.ships.length;
    out.cannon = fight(); out.gold2 = s.items.or; out.saved = JSON.parse(localStorage.getItem('pirates-dix-iles-1')).ships;
    return out;
  });
  assert.equal(r.ships, 2); assert.ok(r.pistol.gone && r.cannon.gone, 'both ships beaten');
  assert.ok(r.pistol.shots >= 8, 'eight bullets at least, crew help counts too'); assert.ok(r.cannon.shots <= 2, 'two cannonballs');
  assert.ok(r.parked, 'the ships fire back'); assert.equal(r.slaps, 0, 'no heart lost at sea');
  assert.equal(r.gold, 4); assert.equal(r.gold2, 8); assert.equal(r.crates, 3); assert.equal(r.left, 1);
  assert.deepEqual(errors, []); await ctx.close();
  console.log(`ships ok (pistol ${r.pistol.shots} shots, cannon ${r.cannon.shots})`);
}

// Everything built, lots of gold, the crew of the level 6 save: cabins, statue, parrot, spyglass, cannons, hull, hold.
const built = () => { const s = JSON.parse(fixture(6)); s.version = 2; s.items.or = 200; s.up = { port: 1, cabane: 3, statue: 3, canons: 1, cale: 1, coque: 1, voiles: 1, perroquet: 1, longuevue: 1 }; return JSON.stringify(s); };

(async () => {
  const browser = await playwright().chromium.launch({ executablePath: CHROME, headless: true });
  try {
    await migration(browser, 5); await migration(browser, 6);
    await broken(browser); await twoTabs(browser); await wipeAndRestore(browser); await exportImport(browser); await thirdDeath(browser); await remind(browser); await progression(browser); await captain(browser); await ships(browser);
    await mash(browser, null, 'new game'); await mash(browser, fixture(6), 'level 6 save');
    await mash(browser, built(), 'everything built');
    for (const level of [7, 10]) await mash(browser, JSON.stringify({ ...JSON.parse(fixture(6)), level }), `level ${level} save`);
  } finally { await browser.close(); }
  console.log('browser ok');
})().catch(e => { console.error(e); process.exit(1); });
