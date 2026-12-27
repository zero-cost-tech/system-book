import { chromium } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { strict as assert } from 'node:assert';

const routes = readdirSync('dist', { recursive: true, encoding: 'utf8' })
  .filter(name => name.endsWith('index.html')).map(name => '/' + name.slice(0, -10));
routes.push('/missing-page/');
const widths = [280, 300, 320, 390, 768, 801, 1024, 1141, 1440];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
let failures = 0;
try {
  const page = await browser.newPage({ baseURL: 'http://127.0.0.1:4330', reducedMotion: 'reduce' });
  page.on('pageerror', error => { failures++; console.error(page.url(), error); });
  for (const route of routes) {
    const response = await page.goto(route);
    assert.equal(response.status(), route === '/missing-page/' ? 404 : 200, route);
    for (const lab of await page.locator('.lab').all()) {
      await lab.scrollIntoViewIfNeeded();
      await lab.locator('button:enabled,input:enabled,select:enabled').first().waitFor();
    }
    if (route.startsWith('/lessons/')) await page.locator('#practice').scrollIntoViewIfNeeded();
    if (/^\/(lessons|exams)\//.test(route)) await page.locator('.exercise').first().waitFor();
    if (route === '/progress/') await page.locator('.transfer').waitFor();
    await page.evaluate(() => document.querySelectorAll('details').forEach(el => {el.open = true;}));
    for (const [i, width] of [...widths, 390].entries()) {
      await page.setViewportSize({ width, height: 900 });
      const issues = await page.evaluate(large => {
        if (large) document.documentElement.style.fontSize = '200%';
        const overflowing = Array.from(document.querySelectorAll('main *, header *, footer *')).filter(el =>
          el instanceof HTMLElement && el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !el.matches('input, textarea, select'));
        const split = Array.from(document.querySelectorAll('article > table thead tr')).some(row => {
          const columns = row.cells.length;
          if (columns !== 2 && columns !== 3) return false;
          const em = parseFloat(getComputedStyle(row.cells[0]).fontSize);
          const minimum = columns === 2 ? Math.min(row.clientWidth * .32, em * 4) : Math.min(row.clientWidth * .22, em * 3);
          return Array.from(row.cells).some(cell => cell.clientWidth < minimum);
        });
        return {
          split,
          page: document.documentElement.scrollWidth,
          elements: overflowing.slice(-5).map(el => [el.tagName, el.className, el.scrollWidth - el.clientWidth, el.textContent.trim().slice(0, 35)])
        };
      }, i === widths.length);
      if (issues.page > width || issues.elements.length || issues.split) {
        failures++;
        console.log(route, width, i === widths.length ? '200%' : '100%', JSON.stringify(issues));
      }
    }
  }
} finally {
  await browser.close();
}
console.log(routes.length, 'pages ×', widths.length, 'widths + 200% at 390px. Failures:', failures);
assert.equal(failures, 0);
