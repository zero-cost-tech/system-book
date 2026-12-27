import {existsSync} from 'node:fs';
import {test,expect} from '@playwright/test';
import {course} from '../../src/content/curriculum/course';

test.use({javaScriptEnabled:false,viewport:{width:320,height:900}});

test('основа и возвраты без скриптов, переход к исходному уроку и назад',async({page},info)=>{
  await page.goto('/lessons/m26/budget/#practice');
  const nav=page.getByRole('navigation',{name:'Повторить материал'});
  await nav.locator('summary').first().focus();
  await page.keyboard.press('Enter');
  await expect(nav.locator('dd').first()).toBeVisible();
  await nav.locator('summary').last().click();
  await expect(nav.locator('dd')).toHaveCount(6);
  await expect(nav.locator('small[lang=en]')).toHaveCount(6);
  await nav.screenshot({path:info.outputPath('recall-index.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
  await nav.getByRole('link',{name:'Двухэтапное преобразование адреса'}).click();
  await expect(page).toHaveURL(/m25\/virtual-hardware\/$/);
  await page.goBack();
  await expect(nav).toBeVisible();
  await nav.getByText('К началу урока ↑').click();
  await expect(page.locator('h1')).toBeInViewport();
});

test('у каждого текста все объявленные связи присутствуют в статическом HTML',async({request})=>{
  for(const lesson of course){
    if(!existsSync('src/content/lessons/'+lesson.id+'.mdx')) continue;
    const response=await request.get('/lessons/'+lesson.id+'/');
    expect(response.ok(),lesson.id).toBe(true);
    const content=(await response.text()).split('<nav class="connections"')[1].split('</nav>')[0];
    const expected=course.filter(l=>[...lesson.requires,...lesson.reviews].includes(l.concept)).map(l=>l.id);
    const actual=Array.from(content.matchAll(/href="\/lessons\/([^"]+)\/"/g),m=>m[1]);
    expect(actual.sort(),lesson.id).toEqual(expected.sort());
  }
});
