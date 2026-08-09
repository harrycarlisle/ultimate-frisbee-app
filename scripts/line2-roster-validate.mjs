import { chromium } from 'playwright';
import { createServer } from 'http';
import { readFileSync } from 'fs';

const root = new URL('..', import.meta.url).pathname;
const server = createServer((req, res) => {
  const path = (req.url || '/').split('?')[0];
  const file = path === '/' ? '/index.html' : path;
  try { res.end(readFileSync(root + file)); } catch { res.end(''); }
});
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch();
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));

const results = [];
const check = (name, ok, detail = '') => results.push({ name, ok, detail });

await page.goto(base + '/');
await page.waitForSelector('#practiceSelect');

// Fresh defaults
const line2 = await page.evaluate(() => rosters.line2.players.map((p) => [p[0], p[1], p[2]]));
const expected = [
  ['Harry', 'HA', 'flex'], ['Amelia', 'AM', 'cutter'], ['Jevin', 'JE', 'cutter'],
  ['Melissa', 'ME', 'cutter'], ['Nerar', 'NE', 'cutter'], ['Jon', 'JO', 'flex'],
  ['Megan', 'MEG', 'cutter'], ['Kate', 'KA', 'cutter'],
];
check('line2 roster order', JSON.stringify(line2) === JSON.stringify(expected), JSON.stringify(line2));
check('no Michelle', !line2.some((p) => p[0] === 'Michelle'));
check('no Daniela', !line2.some((p) => p[0] === 'Daniela'));
check('no invalid abbr', !line2.some((p) => !p[1] || p[1] === 'P'));

await page.selectOption('#teamSelect', 'line2');
await page.evaluate(() => render());
const mapping = await page.evaluate(() => fieldAssignments('line2'));
check('field mapping', mapping.A === 'Harry' && mapping.B === 'Jon' && mapping.C === 'Amelia' && mapping.D === 'Jevin' && mapping.E === 'Melissa' && mapping.F === 'Nerar' && mapping.G === 'Megan', JSON.stringify(mapping));
check('Kate off field', mapping.A !== 'Kate' && mapping.B !== 'Kate' && !Object.values(mapping).includes('Kate'));

const options = await page.evaluate(() => [...document.getElementById('playerSelect').options].map((o) => o.textContent));
check('view dropdown', options[0] === 'Team view' && !options.includes('Michelle') && !options.includes('Daniela') && options.length === 8, options.join(','));

// v10 migration
const migrated = await page.evaluate(() => {
  const old = {
    line1: rosters.line1,
    line2: {
      label: 'Line 2', extras: [], extraTargets: ['G', 'E', 'F'],
      players: [
        ['Harry', 'HA', 'flex'], ['Amelia', 'AM', 'cutter'], ['Jevin', 'JE', 'cutter'],
        ['Melissa', 'ME', 'cutter'], ['Nerar', 'NE', 'cutter'], ['Jon', 'JO', 'flex'],
        ['Megan', 'MEG', 'cutter'], ['Daniela', 'DA', 'cutter'], ['Kate', 'KA', 'cutter'], ['Michelle', 'MI', 'handler'],
      ],
    },
    subs: [],
  };
  localStorage.setItem('ufc-rosters-v10', JSON.stringify(old));
  localStorage.removeItem('ufc-rosters-v11');
  location.reload();
  return true;
});
await page.waitForSelector('#practiceSelect');
const afterMigrate = await page.evaluate(() => rosters.line2.players.map((p) => p[0]));
check('v10 migration removes legacy', !afterMigrate.includes('Michelle') && !afterMigrate.includes('Daniela') && afterMigrate.length === 8, afterMigrate.join(','));

// Practices load
for (const seq of ['pull', 'cup', 'ho', 'dump']) {
  await page.selectOption('#practiceSelect', seq);
  await page.waitForTimeout(80);
  const title = await page.$eval('#stepTitle', (el) => el.textContent);
  check(`${seq} loads`, !!title, title);
}

await page.selectOption('#practiceSelect', 'pull');
await page.selectOption('#teamSelect', 'line1');
for (let i = 0; i < 6; i++) await page.click('#next');
const step7 = await page.$eval('#stepTitle', (el) => el.textContent);
check('step 7 Antonio', step7.includes('Antonio') && step7.toLowerCase().includes('cut'), step7);

check('no console errors', errors.length === 0, errors.join('; '));

await browser.close();
server.close();

const failed = results.filter((r) => !r.ok);
console.log(JSON.stringify(results, null, 2));
if (failed.length) { console.error('FAILED:', failed.map((f) => f.name).join(', ')); process.exit(1); }
console.log('Line 2 roster validation passed');
