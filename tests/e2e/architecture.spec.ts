import {test,expect,type Page} from '@playwright/test';

async function openLab(page:Page,slug:string){
  await page.setViewportSize({width:320,height:900});
  await page.goto('/lessons/m26/'+slug+'/');
  const lab=page.locator('.architecture');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).not.toHaveAttribute('disabled');
  return lab;
}

test('быстрый дубль нарушает инвариант при достигнутой цели',async({page},info)=>{
  const lab=await openLab(page,'requirements');
  const output=lab.locator('output');
  await expect(output).toContainText('19 из 20. Цель выполнена');
  await lab.getByText('Отказ',{exact:true}).click();
  await expect(output).toContainText('18 из 20. Цель не достигнута');
  await lab.getByRole('slider',{name:'Ответ № 19'}).fill('8');
  await lab.getByRole('button',{name:'Дубль'}).click();
  await expect(output).toContainText('Цель выполнена. Нарушена уникальность');
  await expect(lab.locator('[data-ok=no]')).toHaveCount(1);
  await lab.screenshot({path:info.outputPath('fast-duplicate.png'),animations:'disabled'});
  await lab.getByText('Сбросить').click();
  await expect(output).toContainText('Дублей нет');
});

test('три ограничения партии могут стать активными вместе',async({page},info)=>{
  const lab=await openLab(page,'budget');
  const output=lab.locator('output');
  await expect(output).toContainText('5. Занято 28 KiB');
  await lab.getByRole('slider',{name:'Бюджет CPU'}).fill('12');
  await expect(lab.locator('[data-tight=yes]')).toHaveCount(3);
  await lab.screenshot({path:info.outputPath('budget-tie.png'),animations:'disabled'});
  await lab.getByRole('slider',{name:'Срок'}).fill('1');
  await expect(output).toContainText('0. Занято 8 KiB');
  await lab.getByText('Сбросить').click();
  await expect(output).toContainText('Пройдёт 6 мс');
});

test('оболочка запрещает пропуск обязательного поля',async({page},info)=>{
  const lab=await openLab(page,'protocol');
  const output=lab.locator('output');
  const step=lab.getByRole('slider',{name:'Шаг истории'});
  await step.fill('2');
  await expect(output).toContainText('Неизвестное обязательное поле');
  await lab.getByRole('checkbox').check();
  await step.fill('2');
  await expect(output).toContainText('минута · 45');
  await lab.screenshot({path:info.outputPath('known-minute.png'),animations:'disabled'});
  await lab.getByText('Шаг →').click();
  await expect(output).toContainText('Записано показаний · 1');
  await lab.getByRole('checkbox').uncheck();
  const select=lab.getByRole('combobox',{name:'Оболочка'});
  await select.selectOption({label:'Метка'});
  await step.fill('3');
  await expect(output).toContainText('Пакет проверен');
  await select.selectOption({label:'Версия 2'});
  await expect(output).toContainText('Неподдерживаемая версия');
  await lab.getByText('Сбросить').click();
  await expect(select).toHaveValue('0');
});
test('общая очередь меняет отказ и время окончания',async({page},info)=>{
  const lab=await openLab(page,'workers');
  const step=lab.getByRole('slider',{name:'Шаг истории'});
  await step.fill('5');
  await expect(lab.locator('output')).toContainText('Завершено · 5. Отказ · 4');
  await lab.getByRole('checkbox').check();
  await step.fill('4');
  await expect(lab.locator('output')).toContainText('Завершено · 6. Отказ · нет');
  await lab.getByText('Назад').click();
  await expect(lab.locator('output')).toContainText('Время · 3 мс');
  await lab.screenshot({path:info.outputPath('six-jobs.png'),animations:'disabled'});
  await page.locator('article > table').screenshot({path:info.outputPath('worker-table.png')});
  await lab.getByRole('slider',{name:'Мест ·'}).fill('1');
  await expect(lab.locator('output')).toContainText('Отказ · 3, 4, 5, 6');
});

test('преждевременный ключ теряет показание несмотря на подтверждение',async({page},info)=>{
  const lab=await openLab(page,'failure-mode');
  const step=lab.getByRole('slider',{name:'Шаг истории'});
  await step.fill('6');
  await expect(lab.locator('output')).toContainText('Обнаружен дубль');
  await lab.getByRole('button',{name:'Ключ'}).click();
  await step.fill('6');
  await expect(lab.locator('output')).toContainText('Подтверждена отсутствующая запись');
  await lab.screenshot({path:info.outputPath('lost-reading.png'),animations:'disabled'});
  await lab.getByText('Вместе',{exact:true}).click();
  await expect(lab.getByText('После первой части')).toBeDisabled();
  await lab.getByText('После обеих частей').click();
  await step.fill('6');
  await expect(lab.locator('output')).toContainText('Одно показание подтверждено');
});

test('профиль четырёх датчиков меняет вывод при раннем обнаружении дубля',async({page},info)=>{
  const lab=await openLab(page,'redesign');
  await expect(lab.locator('output')).toContainText('Таблица дешевле. Разница в тактах · 4');
  await lab.getByRole('checkbox').check();
  await expect(lab.locator('output')).toContainText('Равная цена');
  await expect(lab.locator('.trial').filter({hasText:'Отказ'})).toHaveCount(2);
  await lab.getByRole('slider').fill('2');
  await expect(lab.locator('output')).toContainText('Попарный поиск дешевле');
  await lab.getByText('Сбросить').click();
  await expect(lab.locator('output')).toContainText('Таблица дешевле');
  await lab.screenshot({path:info.outputPath('reading-profile.png'),animations:'disabled'});
});
