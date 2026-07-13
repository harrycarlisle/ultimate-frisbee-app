import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync } from 'fs';
import { extname } from 'path';

const root = new URL('..', import.meta.url).pathname;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };

const server = createServer((req, res) => {
  const path = (req.url || '/').split('?')[0];
  const file = path === '/' ? '/index.html' : path;
  try {
    const body = readFileSync(root + file);
    res.writeHead(200, { 'Content-Type': mime[extname(file)] || 'text/plain' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('not found');
  }
});
await new Promise((r) => server.listen(0, r));
const port = server.address().port;
const base = `http://127.0.0.1:${port}`;

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok, detail });

await page.goto(base + '/');
await page.waitForSelector('#stepTitle');

// Landmarks
check('skip link', !!(await page.$('a.skip-link[href="#main-content"]')));
check('main landmark', !!(await page.$('main#main-content')));
check('settings nav', (await page.$eval('nav.topbar', (n) => n.getAttribute('aria-label'))) === 'Lesson settings');

// Labels
check('practice select labeled', await page.$eval('#practiceSelect', (s) => !!s.getAttribute('aria-labelledby')));
check('play button labeled', await page.$eval('#play', (b) => !!b.getAttribute('aria-label')));

// SR summary
const summary = await page.$eval('#lessonSrSummary', (el) => el.textContent);
check('lesson SR summary', summary.includes('Vertical Stack') && summary.includes('step 1 of'));
// Step 7 regression
await page.selectOption('#practiceSelect', 'pull');
for (let i = 0; i < 6; i++) await page.click('#next');
const step7 = await page.$eval('#stepTitle', (el) => el.textContent);
check('step 7 Antonio cuts', step7.includes('Antonio') && step7.toLowerCase().includes('cut'), step7);

// Modal keyboard
await page.click('#editNames');
await page.waitForSelector('#nameModal.open');
check('modal dialog role', await page.$eval('#nameModal', (m) => m.getAttribute('role') === 'dialog'));
const focusedInModal = await page.evaluate(() => document.activeElement?.id === 'editTeam');
check('modal initial focus', focusedInModal);
await page.keyboard.press('Escape');
await page.waitForFunction(() => !document.getElementById('nameModal').classList.contains('open'));
const focusBack = await page.evaluate(() => document.activeElement?.id === 'editNames');
check('modal focus return', focusBack);

// Progressbar
check('progressbar role', await page.$eval('#lessonProgress', (p) => p.getAttribute('role') === 'progressbar'));

// Routes hidden
check('routes aria-hidden', await page.$eval('#routes', (s) => s.getAttribute('aria-hidden') === 'true'));

// Reduced motion CSS present
const rmCss = await page.evaluate(() => {
  return [...document.styleSheets].some((ss) => {
    try {
      return [...ss.cssRules].some((r) => r.cssText?.includes('prefers-reduced-motion'));
    } catch { return false; }
  });
});
check('reduced motion CSS', rmCss);

check('no console errors', errors.length === 0, errors.join('; '));

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify(results, null, 2));
if (failed.length) {
  console.error('FAILED:', failed.map((f) => f.name).join(', '));
  process.exit(1);
}
console.log('All a11y smoke checks passed');
