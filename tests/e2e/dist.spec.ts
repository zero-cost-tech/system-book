import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { tasks } from '../../src/content/exercises/tasks';

test.describe.configure({mode:'parallel'});

const files = readdirSync('dist',{recursive:true,encoding:'utf8'});
const routes = new Set(files.filter(file => file.endsWith('index.html')).map(file => '/'+file.slice(0,-10)));

test('все прямые адреса, якоря, локальные ресурсы и стоимость скриптов', async ({page}) => {
  test.setTimeout(15000 + routes.size * 1500);
  const issues:string[] = [];
  // Disable HTTP cache so every module response includes the original MIME type.
  await page.route("**/*",route => route.continue());
  const paths = new Set<string>();
  const anchors = new Map<string,string[]>();
  const links:URL[] = [];
  page.on('pageerror',err => issues.push(err.message));
  page.on('console',msg => { if (msg.type() === 'error') issues.push(msg.text()); });
  page.on('request',req => {
    const url = new URL(req.url());
    if (url.origin !== 'http://127.0.0.1:4329') issues.push(url.href);
    if (req.resourceType()==='script') paths.add(url.pathname);
  });
  page.on('response',resp => {
    if (!resp.ok() && resp.status() !== 304) issues.push(resp.status()+' '+resp.headers()['content-type']+' '+resp.url());
    if (resp.request().resourceType()==='script' && !resp.headers()['content-type']?.includes('javascript')) issues.push(resp.status()+' '+resp.headers()['content-type']+' '+resp.url());
  });
  for (const route of routes) {
    paths.clear();
    await page.goto(route,{waitUntil:"networkidle"});
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page).toHaveTitle(/ · System Book$/);
    await expect(page.locator('.brand')).toHaveText('System book');
    await expect(page.locator('footer a').first()).toHaveText('System Book');
    const ids = await page.locator('[id]').evaluateAll(nodes=>nodes.map(el=>el.id));
    expect(new Set(ids).size,route).toBe(ids.length);
    anchors.set(route,ids);
    const hrefs = await page.locator('a').evaluateAll(nodes=>nodes.map(el=>new URL(el.getAttribute('href') ?? '',document.baseURI).href));
    for (const href of hrefs) if (href.startsWith('http://127.0.0.1:4329/')) links.push(new URL(href));
    const inline = await page.locator('script:not([src])').allTextContents();
    const gzip = (data:Buffer|string) => gzipSync(data).length;
    const cost = [...paths].reduce((n,path)=> n+gzip(readFileSync('dist'+path)),gzip(inline.join('\n')));
    console.log(route, 'initial script gzip B',cost);
    expect(cost,route).toBeLessThanOrEqual((await page.locator('astro-island').count() ? 70 : 30)*1024);
  }
  for (const url of links) {
    expect(routes.has(url.pathname),url.href).toBe(true);
    if (url.hash) expect(anchors.get(url.pathname),url.href).toContain(decodeURIComponent(url.hash.slice(1)));
  }
  expect(issues).toEqual([]);
});

for (const route of routes) {
  if (!route.startsWith('/lessons/')) continue;
  const concept = route.split('/')[3];
  test(`урок ${concept} на телефоне и настольном экране`, async ({page},info) => {
    const errors:string[] = [];
    page.on('pageerror',err=>errors.push(err.message));
    await page.goto(route);
    for (const width of [320,1440]) {
      await page.setViewportSize({width,height:900});
      const theme = width===320?'light':'dark';
      await page.emulateMedia({colorScheme:theme, reducedMotion:'reduce'});
      await page.evaluate(value=>localStorage.setItem('book-theme', value),theme);
      await page.reload();
      await expect(page.locator('html')).toHaveCSS('color-scheme', theme);
      const visual = page.locator('article .lab, article figure, article table').first();
      await visual.scrollIntoViewIfNeeded();
      const lab = page.locator('article .lab').first();
      if (await lab.count()) {
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).not.toHaveAttribute('disabled');
        await lab.locator('button:enabled,input:enabled,select:enabled').first().focus();
        await expect(lab.locator('button:enabled,input:enabled,select:enabled').first()).toBeFocused();
        await visual.scrollIntoViewIfNeeded();
      }
      await page.screenshot({path:info.outputPath(`${concept}-${width}.png`)});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(width);
    }
    await page.locator('#practice').scrollIntoViewIfNeeded();
    const exercises = tasks.filter(task=>task.concept===concept);
    await expect(page.locator('.exercise')).toHaveCount(exercises.length);
    for (const [i,task] of exercises.entries()) {
      const area = page.locator('.exercise').nth(i);
      const {answer,options} = task.variants[0];
      if (options) await area.getByRole('radio',{name:answer,exact:true}).check();
      else await area.getByRole('textbox').fill(answer);
      await area.getByRole('button',{name:'Проверить',exact:true}).click();
      await expect(area).toContainText('Верно, самостоятельно');
    }
    await expect(page.getByText('Практика · Попыток — 2')).toBeVisible();
    await page.setViewportSize({width:320,height:900});
    await page.locator('.exercise').first().scrollIntoViewIfNeeded();
    await page.screenshot({path:info.outputPath(`${concept}-feedback.png`)});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    for (const [i,task] of exercises.entries()) {
      const area = page.locator('.exercise').nth(i);
      await area.getByText('Другой вариант').click();
      const problem = task.variants[1];
      for (const [j,hint] of problem.hints.entries()) {
        await area.getByText(`Подсказка ${j+1} из 3`).click();
        await expect(area).toContainText(hint);
      }
      await area.getByText('Показать решение').click();
      await expect(area).toContainText(problem.solution);
      if (problem.options) await area.getByRole('radio',{name:problem.answer,exact:true}).check();
      else await area.getByRole('textbox').fill(problem.answer);
      await area.getByRole('button',{name:'Проверить',exact:true}).click();
      await expect(area).toContainText('Верно с помощью');
    }
    await expect(page.getByText('Практика · Попыток — 4')).toBeVisible();
    expect(errors).toEqual([]);
  });
}
