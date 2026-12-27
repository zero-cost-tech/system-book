import {test,expect,type Page} from '@playwright/test';

async function openLab(page:Page,slug:string){
  await page.setViewportSize({width:320,height:900});
  await page.goto('/lessons/m24/'+slug+'/');
  const lab=page.locator('.parallel');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).not.toHaveAttribute('disabled');
  const position=lab.getByRole('slider',{name:'Шаг истории'});
  await expect(position).toBeEnabled();
  return {lab,position};
}

test('повторяемое чередование даёт шаги без завершения одному потоку',async ({page},info)=>{
  const {lab,position}=await openLab(page,'progress');
  const counts=lab.locator('.slots b');
  await lab.getByRole('slider').first().press('End');
  await position.press('End');
  await expect(counts).toHaveText(['10','0','5']);
  await expect(lab.locator('[data-read]')).toHaveCount(15);
  await lab.screenshot({path:info.outputPath('five-rounds.png'),animations:'disabled'});
  await page.locator('article table').screenshot({path:info.outputPath('round-totals.png')});
  await lab.getByText('Один шаг',{exact:true}).click();
  await position.press('End');
  await expect(counts).toHaveText(['5','5','5']);
  await lab.getByText('Мьютекс занят',{exact:true}).click();
  await position.press('End');
  await expect(counts).toHaveText(['5','0','0']);
});

test('старая вершина возвращается с другой ссылкой, версия предотвращает повторную выдачу',async ({page},info)=>{
  const {lab,position}=await openLab(page,'stack-cas');
  const stack=lab.locator('.slots b');
  await position.fill('3');
  await expect(stack).toHaveText(['A','C','·']);
  await expect(lab.locator('.io-record').first()).toContainText('A → ставит B');
  await position.press('End');
  await expect(stack).toHaveText(['B','C','·']);
  await expect(lab.locator('output')).toContainText('Нарушение');
  await lab.screenshot({path:info.outputPath('resurrect.png'),animations:'disabled'});
  await lab.getByRole('checkbox').check();
  await position.fill('4');
  await expect(lab.locator('.io-record').last()).toContainText('отказ');
  await expect(stack).toHaveText(['A','C','·']);
  await position.press('End');
  await expect(stack).toHaveText(['C','·','·']);
  await lab.getByText('Сбросить').click();
  await expect(stack).toHaveText(['A','B','C']);
});
test('хвост отстаёт при уже доступном узле и продвигается с помощью другого потока',async ({page},info)=>{
  const {lab,position}=await openLab(page,'queue-cas');
  const tail=lab.locator('.slots [aria-current]');
  const fields=lab.locator('.io-record');
  await position.fill('1');
  await expect(tail).toContainText('Г Х');
  await expect(fields.first()).toHaveText('В очереди · A');
  await lab.screenshot({path:info.outputPath('tail-behind.png'),animations:'disabled'});
  await page.locator('article table').screenshot({path:info.outputPath('queue-states.png')});
  await position.press('End');
  await expect(fields).toHaveText(['В очереди · пусто','Получено · A']);
  await expect(tail).toContainText('Фиктивный');
  await lab.getByText('Второй отправитель',{exact:true}).click();
  await position.fill('3');
  await expect(tail.locator('b')).toHaveText('A');
  await expect(fields.first()).toHaveText('В очереди · A → B');
  await position.press('End');
  await expect(tail.locator('b')).toHaveText('B');
  await expect(fields).toHaveText(['В очереди · B','Получено · A']);
});
test('метка не оживляет узел при раннем исключении из списка',async ({page},info)=>{
  const {lab,position}=await openLab(page,'hazard-pointers');
  const status=lab.locator('.io-record');
  await position.press('End');
  await expect(status.last()).toContainText('нужен повтор');
  await lab.getByRole('checkbox').uncheck();
  await position.press('End');
  await expect(status).toHaveText(['Память A · возвращена','Поле A · опасное обращение']);
  await lab.screenshot({path:info.outputPath('late-guard.png'),animations:'disabled'});
  await lab.getByRole('checkbox').check();
  await lab.getByRole('button',{name:'После проверки'}).click();
  await position.fill('5');
  await expect(status).toHaveText(['Память A · отложена','Поле A · прочитано']);
  await position.press('End');
  await expect(status.first()).toContainText('возвращена');
});
test('три раунда задержки удерживают первую эпоху до четвёртого шага',async ({page},info)=>{
  const {lab,position}=await openLab(page,'epochs');
  await position.fill('3');
  await expect(lab.locator('.slots b')).toHaveText(['3','1','0']);
  await expect(lab.locator('[data-read]')).toHaveCount(0);
  await position.press('ArrowRight');
  await expect(lab.locator('[data-read]')).toHaveCount(1);
  await lab.screenshot({path:info.outputPath('epoch-release.png'),animations:'disabled'});
  await page.locator('article table').screenshot({path:info.outputPath('epoch-table.png')});
  await position.press('End');
  await expect(lab.locator('[data-read]')).toHaveCount(4);
  await lab.getByRole('slider').first().press('End');
  await position.press('End');
  await expect(lab.locator('.io-record')).toContainText('Отложено · 5');
});
test('RCU различает вход до публикации, до начала ожидания и после него',async ({page},info)=>{
  const {lab,position}=await openLab(page,'rcu');
  const values=lab.locator('.io-record');
  await position.fill('6');
  await expect(values).toHaveText(['Ждём · 2','Память A · сохранена']);
  await expect(lab.locator('td[aria-current]')).toHaveText(['—','B']);
  await lab.screenshot({path:info.outputPath('new-reader-wait.png'),animations:'disabled'});
  await lab.getByRole('button',{name:'Такт 5'}).click();
  await position.fill('6');
  await expect(values).toHaveText(['Ждём · завершено','Память A · возвращена']);
  await expect(lab.locator('td[aria-current]')).toHaveText(['—','B']);
  await lab.getByRole('button',{name:'Такт 1'}).click();
  await lab.getByRole('checkbox').check();
  await position.fill('6');
  await expect(lab.locator('td[aria-current]')).toHaveText(['—','A']);
  await expect(lab.locator('output')).toContainText('Опасно');
  await lab.getByText('Сбросить').click();
  await expect(lab.locator('td[aria-current]')).toHaveText(['A','—']);
});
