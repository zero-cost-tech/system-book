import {chromium} from '@playwright/test';
import {readdirSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const routes = process.argv.includes('--all')
  ? readdirSync('dist',{recursive:true,encoding:'utf8'}).filter(f => f.endsWith('index.html')).map(f => '/'+f.slice(0,-10))
  : ['/','/lessons/m01/bits/','/lessons/m01/formats/','/lessons/m05/address/',
    '/lessons/m06/search/','/lessons/m09/scheduler/','/lessons/m27/memory-project/',
    '/lessons/m27/defense/','/exams/m27/','/glossary/','/progress/'];
routes.push('/missing-page/');
assert(process.env.AXE_PATH, 'Set AXE_PATH to the local axe.min.js');
const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
let failures = 0;
try {
  await Promise.all(['light','dark'].map(async colorScheme => {
    const page = await browser.newPage({baseURL:'http://127.0.0.1:4330',colorScheme});
    await page.addInitScript(theme => localStorage.setItem('book-theme', theme), colorScheme);
    for (const path of routes) {
      const response = await page.goto(path);
      assert.equal(await page.locator('html').getAttribute('data-theme'),colorScheme,path);
      assert.equal(response.status(),path === '/missing-page/' ? 404 : 200,path);
      for (const lab of await page.locator('.lab').all()) {
        await lab.scrollIntoViewIfNeeded();
        await lab.locator('button:enabled,input:enabled,select:enabled').first().waitFor();
      }
      if (path.startsWith('/lessons/')) {
        await page.locator('#practice').scrollIntoViewIfNeeded();
        await page.locator('.exercise').first().waitFor();
      }
      if (path === '/progress/') await page.locator('.transfer').waitFor();
      if (path.startsWith('/exams/')) await page.locator('.exercise').first().waitFor();
      await page.addScriptTag({path:process.env.AXE_PATH});
      const issues = await page.evaluate(async () => {
        const {violations} = await window.axe.run(document,{runOnly:{type:'tag',
          values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
        return violations.map(v => [v.id,v.nodes.length,v.nodes[0].target,v.nodes[0].failureSummary]);
      });
      if (issues.length) {
        failures++;
        console.log(colorScheme,path,JSON.stringify(issues));
      }
    }
    await page.close();
  }));
} finally {
  await browser.close();
}
console.log(routes.length,'routes × 2 themes, failed:',failures);
assert.equal(failures,0);
