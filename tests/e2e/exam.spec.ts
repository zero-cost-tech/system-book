import { test,expect } from '@playwright/test';
import { tasks } from '../../src/content/exercises/tasks';
import { integration, exams } from '../../src/content/exercises/exam';
import { problemFor } from '../../src/learning/grade';
import { modules } from '../../src/content/curriculum/course';

test('от лаборатории к полному экзамену, разбор, повтор и перезагрузка',async ({page},info) => {
  const report = page.getByRole('region',{name:'Экзамен · Информация и данные'});
  const errors:string[] = [];
  page.on('pageerror',err => errors.push(err.message));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/lessons/m01/formats/');
  await page.getByRole('link',{name:/Экзамен по модулю/}).click();
  await expect(page).toHaveURL('/exams/m01/');
  const units = new Set(modules[0].units.map(unit => unit[0]));
  const questions = [...tasks.filter(task => units.has(task.concept) && task.kind==='assessment'),...integration];
  await expect(page.locator('.exercise')).toHaveCount(17);
  for (const task of questions) {
    const {options,answer} = problemFor(task,1);
    const input = page.locator(`input[name="${task.id}"]`);
    if (options) await input.and(page.getByRole('radio',{name:answer,exact:true})).check();
    else await input.fill(task.id === 'repair-header' ? '0000':answer);
  }
  await page.getByText('Проверить экзамен').click();
  await expect(page.getByText('Верно — 16 из 17')).toBeVisible();
  await expect(page.locator('.mistake')).toHaveCount(1);
  await page.screenshot({path:info.outputPath('exam.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(390);
  await page.getByText('Новый вариант').click();
  await expect(page.getByText('Вариант 2')).toBeVisible();
  await page.getByRole('navigation',{name:'Основное меню'}).getByText('Прогресс').click();
  await page.reload();
  await expect(page.getByText(/Вариант 1 · Верно — 16 из 17/)).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByText('Скачать данные').click();
  const file = await (await download).path();
  await page.getByText('Сбросить прогресс').click();
  await page.getByText('Подтвердить удаление').click();
  await expect(report.getByText('Завершённых попыток пока нет.')).toBeVisible();
  await page.locator('input[type=file]').setInputFiles(file);
  await page.getByText('Подтвердить замену').click();
  await expect(page.getByText(/Вариант 1 · Верно — 16 из 17/)).toBeVisible();
  await report.getByText('Перейти к экзамену →').click();
  await expect(page.getByText('Вариант 2')).toBeVisible();
  expect(errors).toEqual([]);
});

for (const {index,last,total,review,link} of [
  {index:1,last:'state',total:11,review:['binary','masks','overflow'],link:'m01/masks'},
  {index:2,last:'cores',total:18,review:['bytes','signed','overflow','mux','state'],link:'m02/state'},
  {index:3,last:'prefetch',total:13,review:['units','masks','bus','pipeline'],link:'m03/bus'},
  {index:4,last:'variants',total:11,review:['bytes','formats','lines'],link:'m04/lines'},
  {index:5,last:'sorting',total:17,review:['overflow','locality','pointers','arrays','struct'],link:'m05/struct'},
  {index:6,last:'recursion',total:15,review:['cycle','lines','pointers','amortized'],link:'m05/pointers'},
  {index:7,last:'driver',total:8,review:['interrupt-preview','abi'],link:'m07/abi'},
  {index:8,last:'signals',total:11,review:['frames','handles','driver'],link:'m08/driver'},
  {index:9,last:'huge',total:13,review:['lines','replacement','alignment','process'],link:'m09/process'},
  {index:10,last:'gc',total:11,review:['alignment','frames','mapping'],link:'m10/mapping'},
  {index:11,last:'durability',total:11,review:['handles','mapping','fragmentation'],link:'m11/fragmentation'},
  {index:12,last:'flush',total:11,review:['syscall','inode','durability'],link:'m12/inode'},
  {index:13,last:'contention',total:8,review:['accounting','fd'],link:'m13/fd'},
  {index:14,last:'inversion',total:13,review:['scheduler','races','contention','ring'],link:'m14/contention'},
  {index:15,last:'coherence',total:13,review:['struct','interleaving','mutex','condition'],link:'m15/condition'},
  {index:16,last:'ipc-cost',total:8,review:['read','condition'],link:'m15/condition'},
  {index:17,last:'packet-path',total:20,review:['formats','latency','endian','dma','messages','sockets'],link:'m17/sockets'},
  {index:18,last:'backpressure',total:13,review:['read','dma','sockets','windows'],link:'m18/windows'},
  {index:19,last:'numa',total:11,review:['locality','accounting','backpressure'],link:'m19/backpressure'},
  {index:20,last:'profile',total:11,review:['frames','syscall','bottleneck'],link:'m20/bottleneck'},
  {index:21,last:'mitigations',total:8,review:['handles','faults'],link:'m10/faults'},
  {index:22,last:'injection',total:10,review:['write','packet-path','durability'],link:'m12/durability'},
  {index:23,last:'rcu',total:10,review:['cas','aba','publication'],link:'m16/publication'},
  {index:24,last:'wasm',total:8,review:['accounting','safety'],link:'m22/safety'},
  {index:25,last:'redesign',total:10,review:['backpressure','injection','wasm'],link:'m25/wasm'},
  {index:26,last:'defense',total:7,review:['queue-cas','requirements'],link:'m26/requirements'},
]) {
  const subject = modules[index];
  const result = `Верно — ${total} из ${total}`;
  test(`${subject.id} сохраняет накопительный экзамен отдельно от M01 и восстанавливает его из файла`,async ({page},info)=>{
    await page.setViewportSize({width:320,height:820});
    await page.goto(`/lessons/${subject.id}/${last}/`);
    await page.getByRole('link',{name:/Экзамен по модулю/}).click();
    await expect(page).toHaveURL(`/exams/${subject.id}/`);
    const questions = tasks.filter(task=>task.kind==='assessment' && (
      subject.units.some(([id])=>task.concept===id) || review.includes(task.concept)
    ));
    await expect(page.locator('.exercise')).toHaveCount(total);
    for (const task of [...questions,...exams[index].integration]) {
      const {options,answer} = problemFor(task,1);
      const input = page.locator(`input[name="${task.id}"]`);
      if (options) await input.and(page.getByRole('radio',{name:answer,exact:true})).check();
      else await input.fill(answer);
    }
    await page.getByText('Проверить экзамен').click();
    await expect(page.getByText(result)).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBe(320);
    await expect(page.locator(`a[href="/lessons/${link}/"]`)).toBeVisible();
    await page.screenshot({path:info.outputPath(`exam-${subject.id}.png`)});
    await page.goto('/progress/');
    await page.reload();
    const report = page.getByRole('region',{name:`Экзамен · ${subject.title}`});
    await expect(report).toContainText(result);
    await expect(page.getByRole('region',{name:'Экзамен · Информация и данные'})).toContainText('Завершённых попыток пока нет.');
    const download = page.waitForEvent('download');
    await page.getByText('Скачать данные').click();
    const file = await (await download).path();
    await page.getByText('Сбросить прогресс').click();
    await page.getByText('Подтвердить удаление').click();
    await expect(report).toContainText('Завершённых попыток пока нет.');
    await page.locator('input[type=file]').setInputFiles(file);
    await page.getByText('Подтвердить замену').click();
    await expect(report).toContainText(result);
    await report.getByText('Перейти к экзамену →').click();
    await expect(page.getByText('Вариант 2')).toBeVisible();
  });
}
