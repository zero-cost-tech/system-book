import {test, expect} from '@playwright/test';

test.use({viewport:{width:390,height:844},hasTouch:true,reducedMotion:'reduce'});

test('переход к содержанию переносит фокус, тема работает при запрете настроек',async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw new Error('denied');}}));
  await page.goto('/lessons/m01/bits/');
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
  const theme = page.getByRole('button',{name:'Тёмная тема'});
  await expect(theme).toHaveAttribute('aria-pressed','true');
  await theme.tap();
  await expect(theme).toHaveAttribute('aria-pressed','false');
  await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  await theme.tap();
  await expect(theme).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark');
  const durations = await theme.evaluate(node=>getComputedStyle(node).transitionDuration.split(','));
  for (const duration of durations) expect(parseFloat(duration)).toBe(0);
});

test('касание и масштаб текста 200% на узком экране',async ({page},info)=>{
  for (const route of ['/','/lessons/m01/bits/','/lessons/m27/memory-project/','/progress/','/glossary/','/exams/m27/']) {
    await page.goto(route);
    await page.addStyleTag({content:'html {font-size:200%}'});
    if (route.includes('/lessons/')) {
      const lab = page.locator('.lab').first();
      await lab.scrollIntoViewIfNeeded();
      await expect(lab).toBeEnabled();
      if (route.includes('/bits/')) {
        await lab.getByRole('button',{name:'Бит 1 слева, значение 0'}).tap();
        await expect(lab.getByRole('button',{name:'Бит 1 слева, значение 1'})).toHaveAttribute('aria-pressed','true');
        await expect(lab.locator('output')).toContainText('Код 11');
      }
      await page.screenshot({path:info.outputPath(route.split('/')[3]+'-large.png')});
      await page.locator('#practice').scrollIntoViewIfNeeded();
      await expect(page.locator('.exercise').first()).toBeVisible();
    }
    if (route === '/progress/') await expect(page.locator('.transfer')).toBeVisible();
    if (route === '/exams/m27/') await expect(page.locator('.exercise').first()).toBeVisible();
    const width = await page.evaluate(()=>document.documentElement.scrollWidth);
    expect.soft(width,route).toBe(390);
  }
});
test('навигация по прогрессу ведёт к экзаменам, карте и переносу',async({page},info)=>{
  await page.goto('/progress/');
  const nav=page.getByRole('navigation',{name:'Разделы прогресса'});
  await expect(nav.getByRole('link')).toHaveCount(3);
  await page.screenshot({path:info.outputPath('progress.png')});
  for (const id of ['exams','map','transfer']){
    const link=nav.locator('a[href="#'+id+'"]');
    await link.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#'+id)).toBeInViewport();
    await expect(page.locator('#'+id)).toHaveText(await link.innerText());
  }
});

test('номера на карте показывают завершение и ведут к выбранному модулю', async ({page}) => {
  await page.goto('/progress/');
  const index = page.getByRole('navigation',{name:'Модули на карте знаний'});
  await expect(index.getByRole('link')).toHaveCount(27);
  const last = index.getByRole('link',{name:/Модуль 27/});
  await expect(last).toHaveAccessibleName(/Завершено 0 из 4/);
  await last.focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('#m27')).toBeInViewport();
  await expect(page.locator('#m27')).toContainText('Итоговые проекты');
});
