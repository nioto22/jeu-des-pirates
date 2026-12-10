// Shared by the browser tests: the real game in a headless Chrome with its own empty profile (a player's own save is never touched).
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');

function playwright() {
  const tries = [process.env.PLAYWRIGHT_CORE, 'playwright-core', ...fs.globSync(path.join(os.homedir(), '.npm/_npx/*/node_modules/playwright-core'))].filter(Boolean);
  for (const t of tries) try { return require(t); } catch { /* next */ }
  throw new Error('playwright-core not found: set PLAYWRIGHT_CORE to its folder');
}
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PAGE = 'file://' + path.resolve(__dirname, '../Jouer.html');
const KEY = 'pirates-dix-iles-1';
const fixture = n => fs.readFileSync(path.join(__dirname, 'fixtures', `save-niveau-${n}.json`), 'utf8');

async function open(browser, save, options = { viewport: { width: 1280, height: 800 } }) {
  const ctx = await browser.newContext(options);
  // Seed the save only into an empty storage: a second tab must not put the fixture back over the first tab's save.
  if (save) await ctx.addInitScript(([k, v]) => { if (localStorage.getItem(k) === null) localStorage.setItem(k, v); }, [KEY, save]);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(PAGE); await page.waitForFunction(() => typeof G !== 'undefined');
  return { ctx, page, errors };
}
// Simulated seconds, stepped by hand so the test does not depend on the frame rate.
const run = (page, sec) => page.evaluate(sec => { for (let t = 0; t < sec; t += 0.05) if (G.mode === 'play') G.step(0.05); }, sec);
// Stand on foot just beside something (the workbench, a chest), facing it.
const standBy = (page, what) => page.evaluate(what => {
  const P = G.player, o = what === 'bench' ? ISLANDS[0].bench : what; P.mode = 'foot'; P.x = o.x + 1.2; P.z = o.z + 1.2; P.y = World.ground(P.x, P.z); P.yaw = Math.atan2(o.x - P.x, o.z - P.z);
  for (let i = 0; i < 6; i++) G.step(0.05);
}, what);

module.exports = { playwright, CHROME, PAGE, KEY, fixture, open, run, standBy };
