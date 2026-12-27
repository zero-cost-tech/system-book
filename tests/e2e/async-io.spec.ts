import {test,expect,type Page} from '@playwright/test';

async function openLab(page:Page,slug:string){
  await page.setViewportSize({width:320,height:900});
  await page.goto('/lessons/m19/'+slug+'/');
  const lab=page.locator('.async-io');
  await lab.scrollIntoViewIfNeeded();
  const pos=lab.getByRole('slider',{name:'Шаг истории'});
  await expect(pos).toBeEnabled();
  return {lab,pos};
}

test('конец передачи после короткого чтения и ожидание без данных',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'nonblocking');
  await pos.fill('1');
  await expect(lab).toContainText('Сейчас · EAGAIN');
  await pos.fill('3');
  await expect(lab.locator('.slots code')).toHaveText(['C','AB']);
  await lab.screenshot({path:info.outputPath('read-tail.png')});
  await pos.press('End');
  await expect(lab).toContainText('Вызовов · 4');
  await expect(lab).toContainText('Сейчас · 0');
  await lab.getByText('С ожиданием',{exact:true}).click();
  await lab.getByRole('checkbox').check();
  await pos.fill('1');
  await expect(lab).toContainText('Сейчас · ждёт');
  await pos.press('End');
  await expect(lab).toContainText('Вызовов · 1');
  await expect(lab).toContainText('Сейчас · 0');
});
test('готовность устарела, завершённый приём сохранил результат',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'readiness');
  await pos.fill('2');
  await expect(lab.locator('.slots [aria-current]')).toContainText('Сокет');
  await pos.press('End');
  await expect(lab.locator('.slots [aria-current]')).toContainText('Другой');
  await expect(lab.locator('output')).toContainText('EAGAIN');
  await lab.getByText('Завершение',{exact:true}).click();
  await pos.fill('2');
  await expect(lab.locator('.slots [aria-current]')).toContainText('Наш');
  await pos.press('End');
  await expect(lab.locator('output')).toContainText('Повторного чтения нет');
  await lab.screenshot({path:info.outputPath('done-read.png')});
  await lab.getByRole('checkbox').uncheck();
  await lab.getByText('Готовность',{exact:true}).click();
  await pos.press('End');
  await expect(lab).toContainText('recv → 2');
});
test('автоматы реактора сохраняют разные тела и различают обрыв и EOF',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'event-loop');
  const rows=lab.locator('.io-record');
  await pos.fill('2');
  await expect(rows).toContainText(['X··','K·']);
  await pos.press('End');
  await expect(rows).toContainText(['XYZ','KL']);
  await lab.getByRole('slider').first().fill('3');
  await lab.getByRole('checkbox').check();
  await pos.fill('3');
  await expect(rows).toContainText(['A · обрыв','B · готово']);
  await lab.screenshot({path:info.outputPath('reactor-eof.png')});
  await lab.getByText('Назад',{exact:true}).click();
  await expect(rows).toContainText(['A · тело','B · готово']);
  await lab.getByText('Сбросить').click();
  await expect(rows).toContainText(['3XYZ','2KL']);
});
test('повтор уровня и локальное продолжение до EAGAIN',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'pollers');
  for(const [label,events] of [['epoll LT',3],['kqueue',3],['epoll ET',1],['kqueue с EV_CLEAR',1]] as const){
    await lab.getByRole('button',{name:label,exact:true}).click();
    await pos.press('End');
    await expect(lab).toContainText('Событий ядра · '+events);
    await expect(lab).toContainText('В сокете · '+(events===3?0:3)+' Б');
  }
  await lab.screenshot({path:info.outputPath('edge-wait.png')});
  await lab.getByRole('checkbox').check();
  await pos.press('End');
  await expect(lab.locator('output')).toContainText('EAGAIN');
  await expect(lab).toContainText('В сокете · 0 Б');
  await expect(lab).toContainText('Событий ядра · 1');
});
test('порядок CQE отличается от порядка запросов',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'proactor');
  await pos.fill('3');
  await expect(lab.locator('.slots code')).toHaveText(['42 / 2','17 / 4']);
  await lab.screenshot({path:info.outputPath('reversed-cq.png')});
  await pos.fill('4');
  await expect(lab.locator('.io-record')).toContainText(['ожидает','результат 2']);
  await pos.press('End');
  await expect(lab.locator('.io-record')).toContainText(['результат 4','результат 2']);
  await lab.getByRole('checkbox').uncheck();
  for(const [label,result] of [['Ошибка','−EIO'],['Конец файла','0']]){
    await lab.getByText(label,{exact:true}).click();
    await pos.fill('3');
    await expect(lab.locator('.slots code')).toHaveText(['17 / 4','42 / '+result]);
    await pos.press('End');
    await expect(lab.locator('.io-record')).toContainText(['результат 4','результат '+result]);
  }
});
test('продолжение корутины в очереди и обход сложения',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'futures');
  await pos.fill('3');
  await expect(lab).toContainText('Задача · в очереди');
  await expect(lab).toContainText('Сумма · 5');
  await lab.screenshot({path:info.outputPath('resume-later.png')});
  await pos.press('End');
  await expect(lab).toContainText('Сумма · 8');
  await lab.getByText('Уже готово',{exact:true}).click();
  await expect(pos).toHaveAttribute('max','2');
  await lab.getByRole('slider').first().fill('8');
  await pos.press('End');
  await expect(lab).toContainText('Сумма · 11');
  await lab.getByText('Ошибка',{exact:true}).click();
  await pos.press('End');
  await expect(lab.locator('[aria-current]')).toContainText('Обработать ошибку');
  await expect(lab).toContainText('Сумма · 8');
});
test('ответ на отмену и право вернуть буфер',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'cancel');
  const results=lab.locator('.io-record code');
  await pos.fill('3');
  await expect(results).toHaveText(['в работе','−EALREADY']);
  await expect(lab.locator('.slots b')).toHaveText(['истёк','занят']);
  await lab.screenshot({path:info.outputPath('cancel-pending.png')});
  await pos.press('End');
  await expect(lab.locator('.slots b')).toHaveText(['истёк','свободен']);
  await lab.getByText('Уже завершено',{exact:true}).click();
  await pos.press('End');
  await expect(results).toHaveText(['2 Б','−ENOENT']);
  await lab.getByText('Отменено',{exact:true}).click();
  await lab.getByRole('checkbox').check();
  await pos.fill('4');
  await expect(results).toHaveText(['−ECANCELED','подана']);
  await expect(lab.locator('.slots b')).toHaveText(['истёк','свободен']);
  await pos.press('End');
  await expect(results).toHaveText(['−ECANCELED','0']);
  await expect(lab.locator('output')).toContainText('второй раз');
});
test('резерв очереди до чтения, паузы и обрыв внутри пары',async ({page},info)=>{
  const {lab,pos}=await openLab(page,'backpressure');
  const cells=lab.locator('.pressure-line code');
  await pos.fill('4');
  await expect(cells).toHaveText(['C','+','+','+']);
  await lab.screenshot({path:info.outputPath('held-space.png')});
  await pos.fill('6');
  await expect(cells).toHaveText(['C','D','E','F']);
  await expect(lab.locator('output')).toContainText('Такт 3 · пауза');
  await pos.press('End');
  await expect(lab).toContainText('Пауз приёма · 4');
  await lab.getByRole('slider',{name:'Ёмкость'}).fill('8');
  await pos.press('End');
  await expect(lab).toContainText('Пауз приёма · 1');
  await expect(lab).toContainText('Обработано · ABCDEFGHIJKL');
  await lab.getByRole('slider',{name:'Ёмкость'}).fill('3');
  await lab.getByRole('slider',{name:'За приём'}).fill('4');
  await lab.getByRole('slider',{name:'Период'}).fill('3');
  await lab.getByRole('checkbox').check();
  await pos.press('End');
  await expect(lab).toContainText('Пауз приёма · 9');
  await expect(lab.locator('output')).toContainText('Такт 15 · обрыв');
  await expect(cells).toHaveText(['K','·','·']);
  await lab.screenshot({path:info.outputPath('pressure-cut.png')});
  await lab.getByText('Сбросить').click();
  await expect(cells).toHaveText(['·','·','·','·']);
});
