import {chromium,expect} from '@playwright/test';
import {strict as assert} from 'node:assert';

assert(process.env.VITALS_PATH,'Set VITALS_PATH to the local web-vitals.iife.js');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH});
try {
  for (const rate of [1,4]) {
    const page=await browser.newPage({baseURL:'http://127.0.0.1:4330',viewport:{width:390,height:844},hasTouch:true});
    const session=await page.context().newCDPSession(page);
    await session.send('Emulation.setCPUThrottlingRate',{rate});
    for (const path of ['/lessons/m01/bits/','/lessons/m27/memory-project/','/progress/']) {
      const response=await page.goto(path);
      assert(response.ok(),path);
      await page.addScriptTag({path:process.env.VITALS_PATH});
      await page.evaluate(()=>{
        window.webVitals.onINP(metric=>{ window.measuredInp=metric.value; },
          {durationThreshold:16,reportAllChanges:true});
      });
      if (path.endsWith('/bits/')) {
        const bit=page.getByRole('button',{name:/Бит 1 слева/});
        await bit.tap();
        await expect(page.locator('.lab output')).toContainText('Код 11');
        await page.locator('#practice').scrollIntoViewIfNeeded();
        const practice=page.locator('.exercise').first();
        await practice.getByRole('textbox').pressSequentially('8');
        await practice.getByRole('button',{name:'Проверить',exact:true}).tap();
        await expect(practice).toContainText('Верно, самостоятельно');
      } else if (path.endsWith('/memory-project/')) {
        const lab=page.locator('.project');
        await lab.scrollIntoViewIfNeeded();
        const pages=lab.getByRole('slider',{name:/Выделено страниц/});
        await expect(pages).toBeEnabled();
        await pages.focus();
        await expect(pages).toBeFocused();
        await pages.press('End');
        await expect(pages).toHaveValue('3');
        const step=lab.getByRole('slider',{name:'Шаг истории'});
        await expect(step).toHaveAttribute('max','6');
        for (let i=1;i<=6;i++) {
          await lab.getByRole('button',{name:'Шаг →'}).tap();
          await expect(step).toHaveValue(String(i));
        }
        await expect(lab.locator('output')).toContainText('Сумма 36 за 48');
      } else {
        await page.getByRole('link',{name:'Карта знаний'}).tap();
        const row=page.locator('.record').first();
        await row.locator('summary').tap();
        await expect(row.locator('details p').first()).toBeVisible();
        await page.getByRole('link',{name:'Перенос данных'}).tap();
        await expect(page.locator('#transfer')).toBeInViewport();
      }
      await page.waitForFunction(()=>Number.isFinite(window.measuredInp));
      // Include the last paint and idle delivery of the observer's final batch.
      await page.waitForTimeout(500);
      const ms=await page.evaluate(()=>window.measuredInp);
      assert(Number.isFinite(ms));
      console.log(path,'CPU ×'+rate,'INP ms',ms);
    }
    await page.close();
  }
} finally {
  await browser.close();
}
