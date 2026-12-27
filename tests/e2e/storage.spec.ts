import { test, expect } from '@playwright/test';
import { readFile } from 'node:fs/promises';

const lesson = '/lessons/m01/bits/';
const progress = '/progress/';

test('заметки, закладка и помощь переживают перезагрузку, JSON восстанавливает состояние', async ({page}) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(lesson);
  await page.getByText('В закладки',{exact:true}).click();
  await page.locator('.tools summary').click();
  await page.getByRole('textbox',{name:'Заметка к уроку'}).fill('Пять статусов <b>три бита</b>');
  await expect(page.locator('.tools')).toContainText('Сохранено в браузере');
  const practice = page.locator('.exercise').first();
  await page.locator('#practice').scrollIntoViewIfNeeded();
  await practice.getByText('Подсказка 1 из 3').click();
  await expect(practice).toContainText('Подсказка 2');
  await page.reload();
  await page.locator('#practice').scrollIntoViewIfNeeded();
  await expect(practice).toContainText('Подсказка 2');
  await practice.getByRole('textbox').fill('8');
  await practice.getByText('Проверить',{exact:true}).click();
  await expect(practice).toContainText('Верно с помощью');
  await page.goto(progress);
  const download = page.waitForEvent('download');
  await page.getByText('Скачать данные').click();
  const file = await (await download).path();
  const copy = JSON.parse(await readFile(file,'utf8'));
  expect(copy.lessons[0]).toMatchObject({visits:2, bookmark:true,attempts:[{hints:1,independent:false}]});
  const upload = page.locator('input[type=file]');
  await upload.setInputFiles({name:'bad.json',mimeType:'application/json',buffer:Buffer.from('bad')});
  await expect(page.locator('.transfer')).toContainText('корректным JSON');
  await page.getByText('Сбросить прогресс').click();
  await page.getByText('Отмена',{exact:true}).click();
  await page.getByText('Сбросить прогресс').click();
  await expect(page.locator('.transfer')).toContainText('сейчас — 1');
  await page.getByText('Подтвердить удаление').click();
  await expect(page.locator('.transfer')).toContainText('удалены');
  await upload.setInputFiles(file);
  await expect(page.locator('.transfer')).toContainText('сейчас — 0');
  await page.getByText('Подтвердить замену').click();
  await expect(page.locator('.transfer')).toContainText('восстановлены');
  await page.goto(lesson);
  await expect(page.getByText('Убрать закладку')).toBeVisible();
  await page.locator('.tools summary').click();
  await expect(page.locator('textarea')).toHaveValue('Пять статусов <b>три бита</b>');
  await page.locator('#practice').scrollIntoViewIfNeeded();
  await expect(practice).toContainText('— 5');
  expect(errors).toEqual([]);
});

test('без IndexedDB честное предупреждение и доступная практика', async ({page}) => {
  await page.addInitScript(() => Object.defineProperty(window,'indexedDB',{get(){throw new Error('denied');}}));
  await page.goto(lesson);
  await expect(page.getByRole('alert')).toContainText('Сохранение недоступно');
  await page.locator('#practice').scrollIntoViewIfNeeded();
  const practice = page.locator('.exercise').first();
  await practice.getByRole('textbox').fill('8');
  await practice.getByText('Проверить',{exact:true}).click();
  await expect(practice).toContainText('Верно, самостоятельно');
});

test('устаревшая вкладка не стирает чужую запись', async ({page,context}) => {
  await page.goto(lesson);
  await expect(page.getByText('В закладки')).toBeVisible();
  const other = await context.newPage();
  await other.goto(lesson);
  await other.locator('.tools summary').click();
  await other.locator('textarea').fill('Новая запись');
  await expect(other.locator('.tools')).toContainText('Сохранено в браузере');
  await page.getByText('В закладки').click();
  await expect(page.getByRole('alert')).toContainText('Сохранение недоступно');
  await page.reload();
  await page.locator('.tools summary').click();
  await expect(page.locator('textarea')).toHaveValue('Новая запись');
});

test('самостоятельная пара и повторение через сутки', async ({page}) => {
  const start = new Date('2026-12-01T22:00:00Z');
  await page.clock.setFixedTime(start);
  await page.goto(lesson+'#practice');
  const practice = page.locator('.exercise').first();
  const assessment = page.locator('.exercise').last();
  await practice.getByRole('textbox').fill('8');
  await practice.getByText('Проверить',{exact:true}).click();
  await assessment.getByRole('radio',{name:'4'}).check();
  await assessment.getByText('Проверить',{exact:true}).click();
  await expect(page.getByText(/Попыток — 2/)).toBeVisible();
  await page.goto(progress);
  await expect(page.locator('.record').first()).toContainText('Практика');
  await page.clock.setFixedTime(new Date('2026-12-02T22:00:01Z'));
  await page.reload();
  await page.getByRole('link',{name:/Повторить · Биты/}).click();
  await assessment.getByRole('radio',{name:'3'}).check();
  await assessment.getByText('Проверить',{exact:true}).click();
  await expect(page.getByText(/Освоено · Попыток — 3/)).toBeVisible();
  await page.goto(progress);
  await expect(page.locator('.record').first()).toContainText('Освоено');
  await expect(page.getByRole('progressbar',{name:'Завершено уроков'})).toHaveJSProperty('value',1);
  await expect(page.locator('.map-index a').first()).toHaveAccessibleName(/Завершено 1 из 15/);
});

test('серия изменений заметки сохраняется без потери последнего ввода',async ({page}) => {
  await page.goto(lesson);
  await page.locator('.tools summary').click();
  const note = page.locator('.tools textarea');
  await note.pressSequentially('1234567890 ABCDEFGHIJKLMN');
  await expect(page.locator('.tools')).toContainText('Сохранено в браузере');
  await page.reload();
  await page.locator('.tools summary').click();
  await expect(note).toHaveValue('1234567890 ABCDEFGHIJKLMN');
});

for (const {lessonId,title,first,recall} of [
  {lessonId:'m02/state',title:'Последовательностные схемы',first:['10','11 00 01 10'],recall:'01 01 10 11'},
  {lessonId:'m03/cores',title:'Ядра и общие ресурсы',first:['8','4 3'],recall:'5 4'},
  {lessonId:'m04/prefetch',title:'Предвыборка',first:['2 16','1 4'],recall:'0 12'},
  {lessonId:'m05/struct',title:'Структуры и заполнение',first:['0 4 8','12 16'],recall:'8 12'},
  {lessonId:'m06/amortized',title:'Расширение массива',first:['0 1','1 1'],recall:'7 10'},
  {lessonId:'m07/recursion',title:'Рекурсия',first:['4 64','64 5'],recall:'0 9'},
  {lessonId:'m08/driver',title:'Драйвер как посредник',first:['3 1 1','3 0 нет'],recall:'0 0 нет'},
  {lessonId:'m09/signals',title:'Сигналы',first:['4 2','4 1 0'],recall:'1 1 0'},
  {lessonId:'m10/huge',title:'Большие страницы',first:['64','2 2046 1'],recall:'0 0 1'},
  {lessonId:'m11/gc',title:'Сборка мусора',first:['3','2 2'],recall:'5 0'},
  {lessonId:'m12/durability',title:'Долговечность данных',first:['2 нет','2 1'],recall:'1 0'},
  {lessonId:'m13/flush',title:'Сброс буферов и синхронизация',first:['2','6 2 нет'],recall:'6 6 да'},
  {lessonId:'m14/contention',title:'Конкуренция за ресурс',first:['3','8 10'],recall:'8 8'},
  {lessonId:'m15/inversion',title:'Инверсия приоритетов',first:['5 2','3 6 да'],recall:'7 7 нет'},
  {lessonId:'m16/coherence',title:'Когерентность и ложное разделение',first:['0 0 да','7 4'],recall:'0 4'},
  {lessonId:'m17/ipc-cost',title:'Выбор механизма связи',first:['1536 768','256 да нет'],recall:'0 нет нет'},
  {lessonId:'m18/packet-path',title:'Путь запроса и тайм-ауты',first:['1454 1458 нет','да нет нет'],recall:'да да нет'},
  {lessonId:'m19/backpressure',title:'Обратное давление',first:['3 3','1 5'],recall:'3 2'},
  {lessonId:'m20/numa',title:'NUMA и конкуренция ядер',first:['8 4','7 8'],recall:'0 8'},
  {lessonId:'m21/profile',title:'Профилирование в perf и графики пламени',first:['8 4','14 22'],recall:'10 16'},
  {lessonId:'m22/mitigations',title:'ASLR, DEP и песочницы',first:['35 35','нет да да'],recall:'нет да нет'},
  {lessonId:'m23/injection',title:'Внедрение отказов',first:['2 4','4 1'],recall:'4 0'},
  {lessonId:'m24/rcu',title:'RCU и отложенное освобождение',first:['2 8','A 8'],recall:'B 8'},
  {lessonId:'m25/wasm',title:'WebAssembly и границы среды',first:['да да','успех 1'],recall:'ловушка 0'},
  {lessonId:'m26/redesign',title:'Переносимость и изменение архитектуры',first:['12 8','19 15 да'],recall:'7 11 нет'},
  {lessonId:'m27/defense',title:'Защита системного решения',first:['3','1'],recall:'0'},
]) {
  test('отложенный контроль через сутки · '+title,async ({page})=>{
    await page.clock.setFixedTime(new Date('2026-12-10T12:00Z'));
    await page.goto(`/lessons/${lessonId}/#practice`);
    const tasks = page.locator('.exercise');
    for (const [index,text] of first.entries()) {
      await tasks.nth(index).getByRole('textbox').fill(text);
      await tasks.nth(index).getByText('Проверить',{exact:true}).click();
      await expect(tasks.nth(index)).toContainText('Верно, самостоятельно');
    }
    await page.clock.setFixedTime(new Date('2026-12-11T12:01Z'));
    await page.goto(progress);
    await page.getByRole('link',{name:`Повторить · ${title}`}).click();
    await tasks.last().getByRole('textbox').fill(recall);
    await tasks.last().getByText('Проверить',{exact:true}).click();
    await expect(page.getByText('Освоено · Попыток — 3')).toBeVisible();
  });
}
test('прерванная замена сохраняет заметку, при отказе скачивания доступен текст', async ({page}) => {
  await page.goto(lesson);
  await page.locator('.tools summary').click();
  await page.locator('textarea').fill('Исходная заметка');
  await expect(page.locator('.tools')).toContainText('Сохранено в браузере');
  await page.goto(progress);
  await page.evaluate(() => {
    URL.createObjectURL = () => { throw new Error('denied'); };
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function(value) {
      const request = put.call(this, value);
      this.transaction.abort();
      return request;
    };
  });
  await page.getByText('Скачать данные').click();
  const copy = await page.getByRole('textbox',{name:'Резервная копия'}).inputValue();
  expect(copy).toContain('Исходная заметка');
  await page.locator('input[type=file]').setInputFiles({name:'new.json',mimeType:'application/json',
    buffer:Buffer.from(copy.replace('Исходная заметка','Замена'))});
  await page.getByText('Подтвердить замену').click();
  await expect(page.locator('.transfer')).toContainText('Замена отменена');
  await page.reload();
  await expect(page.locator('.note')).toHaveText('Исходная заметка');
});
