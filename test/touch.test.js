// Touch controls on tablet sizes, with real touch events (Chrome's device emulation), plus screenshots in test/captures/.
// Run with: node test/touch.test.js   (same needs as browser.test.js). Not a real iPad or Android tablet: see LISEZ-MOI.md.
const assert = require('node:assert');
const fs = require('node:fs'), path = require('node:path');
const { playwright, CHROME, fixture, open, run, standBy } = require('./harness.js');
const SAVE = fixture(6);
const SHOTS = path.join(__dirname, 'captures'); fs.mkdirSync(SHOTS, { recursive: true });
const DEVICES = {
  ipad: { viewport: { width: 1024, height: 768 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' },
  android: { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, userAgent: 'Mozilla/5.0 (Linux; Android 14; SM-X200) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36' },
};

async function tablet(browser, name) {
  const dev = DEVICES[name], { ctx, page, errors } = await open(browser, SAVE, dev);
  const cdp = await ctx.newCDPSession(page);
  // All the fingers on the glass at once, as Chrome's touch screen gets them.
  const fingers = new Map();
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...fingers].map(([id, [x, y]]) => ({ id, x, y, radiusX: 12, radiusY: 12 })) });
  const center = async sel => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const T = {
    down: async (id, at) => { fingers.set(id, at); await send('touchStart'); },
    move: async (id, at) => { fingers.set(id, at); await send('touchMove'); },
    // touchEnd lifts every finger: lifting one of several is a move that leaves it out.
    up: async id => { fingers.delete(id); await send(fingers.size ? 'touchMove' : 'touchEnd'); },
    tap: async (sel, id = 9) => { await T.down(id, await center(sel)); await T.up(id); },
  };
  const shot = n => page.screenshot({ path: path.join(SHOTS, `${name}-${n}.png`) });
  return { ctx, page, errors, T, center, shot, W: dev.viewport.width, H: dev.viewport.height };
}

async function play(browser, name) {
  const { ctx, page, errors, T, center, shot, W, H } = await tablet(browser, name);
  await page.waitForTimeout(300); await shot('1-titre');
  await T.tap('#play');
  assert.equal(await page.evaluate(() => [G.mode, G.touch].join()), 'play,true', 'a tap starts the game in touch mode');
  assert.ok(await page.isVisible('#t-fire') && await page.isVisible('#stick'), 'touch controls shown');
  await page.evaluate(() => { HUD.$('news').classList.remove('on'); }); await run(page, 0.5); await page.waitForTimeout(300); await shot('2-en-mer');

  // Move and shoot at once: the left thumb pushes the stick forward while the right thumb taps fire.
  const before = await page.evaluate(() => ({ x: G.boat.x, z: G.boat.z, shots: G.player.shots, gunT: (G.player.gunT = 0) }));
  await T.down(1, [170, H - 170]); await T.move(1, [170, H - 170 - 70]);
  assert.ok(await page.evaluate(() => G.stick.f > 0.9 && Math.abs(G.stick.t) < 0.05), 'stick pushed forward');
  await T.down(2, await center('#t-fire')); await T.up(2);
  await run(page, 1.5);
  const after = await page.evaluate(() => ({ x: G.boat.x, z: G.boat.z, shots: G.player.shots, speed: G.boat.speed }));
  assert.ok(Math.hypot(after.x - before.x, after.z - before.z) > 3 && after.speed > 3, 'the boat moved while the fire button was pressed');
  assert.ok(after.shots < before.shots || await page.evaluate(() => G.player.reload > 0 || G.player.shots === RULES.SHOTS), 'a shot went off');
  // Stick to the right while still held: the boat turns right.
  const yaw0 = await page.evaluate(() => G.player.yaw); await T.move(1, [170 + 70, H - 170]); await run(page, 0.5);
  assert.ok(await page.evaluate(y => G.player.yaw < y - 0.3, yaw0), 'stick right turns right');
  await T.up(1); assert.deepEqual(await page.evaluate(() => G.stick), { f: 0, t: 0 }, 'released stick stops');

  // A finger dragging on the right half looks around (left drag = turn left).
  const yaw1 = await page.evaluate(() => G.player.yaw);
  await T.down(3, [W * 0.62, H * 0.4]); await T.move(3, [W * 0.62 - 150, H * 0.4 + 40]); await T.up(3);
  assert.ok(await page.evaluate(y => Math.abs(G.player.yaw - y - 0.9) < 0.05, yaw1), 'drag turns the view');

  // On land: jump is held like the space bar, the hand button shows the action, and opens the workbench.
  await standBy(page, 'bench');
  await T.down(4, await center('#t-jump')); assert.ok(await page.evaluate(() => G.keys.has('Space'))); await T.up(4); assert.ok(!(await page.evaluate(() => G.keys.has('Space'))));
  await page.waitForTimeout(100); await shot('3-a-terre');
  assert.ok(await page.evaluate(() => HUD.$('t-hand').classList.contains('ready')), 'the hand button lights up near the bench');
  // The left thumb stays on the stick while the hand opens the bench, and lifts while the bench is open.
  await T.down(1, [170, H - 170]); await T.tap('#t-hand'); assert.equal(await page.evaluate(() => G.mode), 'bench'); await T.up(1);
  await page.waitForTimeout(200); await shot('4-etabli');
  const n = await page.locator('#cards .card').count(), sel = await page.evaluate(() => [...document.querySelectorAll('#cards .card')].findIndex(c => c.classList.contains('sel')));
  // Even the card highlighted on opening needs two taps.
  const items = await page.evaluate(() => JSON.stringify(G.state.items));
  for (const card of [`#cards .card:nth-child(${sel + 1})`, ...(n > 1 ? [`#cards .card:nth-child(${sel === 0 ? 2 : 1})`] : [])]) {
    await T.tap(card); assert.equal(await page.evaluate(() => G.mode), 'bench'); assert.equal(await page.evaluate(() => JSON.stringify(G.state.items)), items, 'one tap spends nothing');
    assert.ok(await page.locator(card).evaluate(c => c.classList.contains('sel')));
  }
  await T.tap('#leave'); assert.equal(await page.evaluate(() => G.mode), 'play');
  // After that, the stick still answers the next touch (and the same through a pause).
  for (const open of [null, '#t-pause']) {
    if (open) { await T.down(1, [170, H - 170]); await T.tap(open); await T.up(1); await T.tap('#resume'); }
    await T.down(1, [170, H - 170]); await T.move(1, [170, H - 240]);
    assert.ok(await page.evaluate(() => G.stick.f > 0.9), `stick alive after ${open || 'the bench'}`); await T.up(1);
  }

  // Pause button, then the big JOUER button.
  await T.tap('#t-pause'); assert.equal(await page.evaluate(() => G.mode), 'pause');
  await page.waitForTimeout(200); await shot('5-pause');
  // While paused the picture is drawn once, not 60 times a second.
  const f0 = await page.evaluate(() => G.renderer.info.render.frame); await page.waitForTimeout(400);
  assert.ok(await page.evaluate(f => G.renderer.info.render.frame - f <= 1, f0), 'no redraw while paused');
  await T.tap('#resume'); assert.equal(await page.evaluate(() => G.mode), 'play');

  // Pinching or dragging never zooms or scrolls the page.
  await ctx.newCDPSession(page).then(c => c.send('Input.synthesizePinchGesture', { x: W / 2, y: H / 2, scaleFactor: 2, gestureSourceType: 'touch' }));
  await T.down(5, [W / 2, 40]); await T.move(5, [W / 2, H - 40]); await T.up(5);
  assert.deepEqual(await page.evaluate(() => [visualViewport.scale, scrollX, scrollY]), [1, 0, 0], 'no zoom, no scroll');

  // Held upright: the game pauses under the "turn the tablet" picture.
  await page.setViewportSize({ width: H, height: W }); await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => G.mode), 'pause'); assert.ok(await page.isVisible('#turn'));
  await shot('6-debout');
  assert.deepEqual(errors, []); await ctx.close();
  console.log(`${name}: touch ok`);
}

// The workbench with its largest offer (11 cards) must fit a small screen, cards whole and on screen.
async function bigBench(browser, width, height) {
  const { ctx, page } = await open(browser, null, { viewport: { width, height }, hasTouch: true, isMobile: true });
  await page.click('#play');
  await page.evaluate(() => { const s = G.state; s.level = 5; s.boat = 2; s.up.port = 1; s.items = { bois: 99, tissu: 99, fer: 99, or: 99 }; G.populate(); });
  await standBy(page, 'bench');
  const n = await page.evaluate(() => { G.act(); return document.querySelectorAll('#cards .card').length; });
  assert.equal(n, 11);
  const out = await page.evaluate(() => [...document.querySelectorAll('#cards .card, #leave')].filter(c => { const r = c.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight || c.scrollWidth > c.clientWidth + 1; }).length);
  await page.screenshot({ path: path.join(SHOTS, `etabli-11-cartes-${width}x${height}.png`) });
  assert.equal(out, 0, `all 11 cards and FERMER fit in ${width}x${height}`);
  await ctx.close(); console.log(`bench ${width}x${height} ok`);
}

// An unfolded Android foldable has none of the stack's fonts: the fallback must still come out heavy, or the hard
// text-shadow copies (outline corners, drop) separate from thin strokes and the menu words look doubled.
async function foldTitle(browser) {
  const ua = 'Mozilla/5.0 (Linux; Android 14; SM-F956B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36';
  for (const viewport of [{ width: 1490, height: 1200 }, { width: 566, height: 470 }]) {
    const { ctx, page, errors } = await open(browser, SAVE, { viewport, deviceScaleFactor: 2.75, isMobile: true, hasTouch: true, userAgent: ua });
    await page.addStyleTag({ content: 'html, body { font-family: sans-serif !important; }' });
    const r = await page.evaluate(() => [...document.querySelectorAll('h1 span, #play, #fresh, #title .link')].map(el => {
      const s = getComputedStyle(el), c = document.createElement('canvas'), g = c.getContext('2d');
      // Stem of an "I" drawn 100px high in the element's resolved font: ~8px for a regular weight, 14px+ for bold.
      c.width = c.height = 200; g.font = `${s.fontWeight} 100px ${s.fontFamily}`; g.fillText('I', 50, 150);
      const row = g.getImageData(0, 110, 200, 1).data; let stem = 0; for (let i = 3; i < row.length; i += 4) if (row[i] > 128) stem++;
      return { what: el.id || el.textContent.trim(), weight: s.fontWeight, synth: s.fontSynthesisWeight, stem };
    }));
    await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `pliable-titre-${viewport.width}.png`) });
    for (const t of r) assert.ok(t.weight === '900' && t.synth === 'none' && t.stem >= 12, `heavy fallback font for ${JSON.stringify(t)}`);
    assert.deepEqual(errors, []); await ctx.close();
    console.log(`foldable ${viewport.width}: title fallback font heavy (stems ${r.map(t => t.stem).join(', ')})`);
  }
}

// Keyboard and mouse: nothing touch shows; the long captain name fits its tag; slow frames drop the character shadows.
async function desktop(browser) {
  const { ctx, page } = await open(browser, SAVE);
  assert.ok(await page.isVisible('.keys .kb') && await page.isHidden('.keys .tc'));
  await page.screenshot({ path: path.join(SHOTS, 'ordinateur-titre.png') });
  await page.click('#play'); assert.ok(!(await page.evaluate(() => G.touch)) && await page.isHidden('#touch'));
  const r = await page.evaluate(() => {
    const s = Models.label('Capitaine Bigorneau'), c = s.material.map.image, g = c.getContext('2d');
    const R = G.renderer; let sc = G.camera; while (sc.parent) sc = sc.parent;
    const calls = () => { for (let i = 0; i < 4; i++) G.step(0.05); R.render(sc, G.camera); return R.info.render.calls; };
    return { fits: g.measureText('Capitaine Bigorneau').width <= 236, high: calls(), low: (G.lowQuality(), calls()) };
  });
  assert.ok(r.fits, 'captain name fits'); assert.ok(r.low < r.high * 0.5, `draw calls ${r.high} -> ${r.low}`);
  await ctx.close(); console.log(`desktop ok (draw calls ${r.high} -> ${r.low} in low quality)`);
}

(async () => {
  const browser = await playwright().chromium.launch({ executablePath: CHROME, headless: true });
  try {
    await play(browser, 'ipad'); await play(browser, 'android');
    await bigBench(browser, 1024, 768); await bigBench(browser, 960, 540);
    await foldTitle(browser); await desktop(browser);
  } finally { await browser.close(); }
  console.log('touch ok, screenshots in ' + SHOTS);
})().catch(e => { console.error(e); process.exit(1); });
