import {test,expect,type Page} from '@playwright/test';

async function openLab(page:Page,slug:string){
  await page.setViewportSize({width:320,height:900});
  await page.goto('/lessons/m20/'+slug+'/');
  const lab=page.locator('.performance');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toBeEnabled();
  await expect(lab).not.toHaveAttribute('disabled');
  return lab;
}
test('обход матрицы в настоящем Worker без заданного победителя',async ({page},info)=>{
  const lab=await openLab(page,'benchmark');
  const pairs=lab.locator('.bench-pair');
  await expect(pairs).toHaveCount(0);
  for(const size of [256,1024]){
    await lab.getByRole('button',{name:size+' × '+size}).click();
    await expect(pairs).toHaveCount(0);
    const started=page.waitForEvent('worker');
    await lab.getByText('Измерить',{exact:true}).click();
    expect((await started).url()).toContain('benchmark.worker');
    await expect(lab.locator('output')).toContainText('Суммы совпали');
    await expect(lab.locator('output')).toContainText(String(size*size*510));
    await expect(pairs).toHaveCount(6);
    await expect(pairs.locator('b')).toHaveText(['1 · АБ','2 · БА','3 · АБ','4 · БА','5 · АБ','6 · БА']);
    const values=await pairs.locator('code').allTextContents();
    expect(values).toHaveLength(12);
    expect(values.every(s=>/^\d+\.\d{3}$/.test(s))).toBe(true);
    if(size===1024) await lab.screenshot({animations:'disabled',path:info.outputPath('real-benchmark.png')});
    if(size===256) await lab.getByRole('checkbox').uncheck();
  }
  await lab.getByText('Очистить',{exact:true}).click();
  await expect(pairs).toHaveCount(0);
});
test('прерванная серия обходов не выдаёт неполные данные',async ({page})=>{
  await page.addInitScript(()=>{
    Object.defineProperty(window,'Worker',{value:class {
      postMessage(){}
      terminate(){document.body.dataset.stopped='yes';}
    }});
  });
  const lab=await openLab(page,'benchmark');
  await lab.getByText('Измерить',{exact:true}).click();
  await expect(lab.getByRole('checkbox')).toBeDisabled();
  await lab.getByText('Остановить',{exact:true}).click();
  await expect(page.locator('body')).toHaveAttribute('data-stopped','yes');
  await expect(lab.locator('output')).toContainText('Остановлено');
  await expect(lab.locator('.bench-pair')).toHaveCount(0);
});
test('отсутствие Worker оставляет учебный пример и практику',async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'Worker',{value:undefined}));
  const lab=await openLab(page,'benchmark');
  await expect(lab.getByText('Измерить',{exact:true})).toBeDisabled();
  await expect(lab.locator('output')).toContainText('Измерение недоступно');
  await expect(page.getByText('Критерии проверки',{exact:true})).toBeVisible();
  await page.locator('#practice').scrollIntoViewIfNeeded();
  const exercise=page.locator('.exercise').first();
  await expect(exercise).toBeVisible();
  await exercise.getByRole('textbox').fill('24 64');
  await exercise.getByRole('button',{name:'Проверить',exact:true}).click();
  await expect(exercise).toContainText('Верно, самостоятельно');
});
test('ранг задержки при повторах и выбросе',async ({page},info)=>{
  const lab=await openLab(page,'percentile');
  const rank=lab.getByRole('slider',{name:'Процентиль'});
  await rank.fill('70');
  await expect(lab.locator('output')).toContainText('Строго дольше · 2 из 10');
  await expect(lab.locator('[aria-current] b')).toHaveText('7');
  await rank.fill('90');
  await lab.getByRole('slider').first().fill('60');
  await expect(lab.locator('output')).toContainText('p90 = 9 мс');
  await lab.screenshot({animations:'disabled',path:info.outputPath('latency-tail.png')});
  await rank.fill('95');
  await expect(lab.locator('[aria-current] b')).toHaveText('60');
  await lab.getByText('Сбросить').click();
  await expect(rank).toHaveValue('90');
});
test('очередь перед устройством и смена узкого места',async ({page},info)=>{
  const lab=await openLab(page,'bottleneck');
  const pos=lab.getByRole('slider',{name:'Шаг истории'});
  await pos.fill('5');
  await expect(lab.locator('.resource-band [aria-current]')).toHaveText(['3','1']);
  await expect(lab.locator('output')).toContainText('Ждут устройство · 1');
  await lab.screenshot({animations:'disabled',path:info.outputPath('service-overlap.png')});
  await pos.press('End');
  await expect(lab.locator('output')).toContainText('выдано · 5');
  for(const [cpu,io,pace,end] of [[1,4,4,21],[2,2,2,12],[6,1,6,31],[1,6,6,31]]){
    await lab.getByRole('slider').nth(0).fill(String(cpu));
    await lab.getByRole('slider').nth(1).fill(String(io));
    await expect(lab).toContainText('Между выдачами · '+pace+' мс');
    await expect(lab).toContainText('Последняя выдача · '+end+' мс');
    await pos.press('End');
    await expect(lab.locator('output')).toContainText('выдано · 5');
  }
  await lab.screenshot({animations:'disabled',path:info.outputPath('service-limits.png')});
});
test('порядок полей меняет число строк, на краю нет предвыборки за пределом',async ({page},info)=>{
  const lab=await openLab(page,'layout-cost');
  const pos=lab.getByRole('slider',{name:'Шаг истории'}),plans=lab.locator('.two-layouts > div');
  await pos.fill('2');
  await expect(lab.locator('.storage-grid [aria-current]')).toHaveText(['X1','X1']);
  await expect(lab.locator('.storage-grid [data-line]')).toHaveText(['X1','Y1','Z1','T1','X0','X1','X2','X3']);
  await expect(plans).toContainText(['Адрес 4 · промах','Адрес 1 · попадание']);
  await pos.press('End');
  await expect(plans).toContainText(['Загружено · 32 Б','Загружено · 8 Б']);
  await lab.getByRole('checkbox').check();
  await pos.press('End');
  await expect(plans).toContainText(['Промахи · 4','Промахи · 1']);
  await lab.getByText('Одна запись',{exact:true}).click();
  await lab.getByRole('slider').first().fill('7');
  await pos.press('End');
  await expect(plans).toContainText(['Загружено · 4 Б','Загружено · 28 Б']);
  await lab.screenshot({animations:'disabled',path:info.outputPath('fields-edge.png')});
  await lab.getByText('Сбросить').click();
  await expect(lab.locator('[aria-current]')).toHaveCount(0);
  await expect(pos).toHaveAttribute('max','8');
});
test('ширина SIMD, хвост короче группы и предел памяти',async ({page},info)=>{
  const lab=await openLab(page,'simd');
  const pos=lab.getByRole('slider',{name:'Шаг истории'});
  const band=lab.getByRole('combobox',{name:'Обмен'});
  await expect(band).toHaveValue('16');
  await pos.fill('2');
  await expect(lab.locator('.vector-grid [aria-current] code')).toHaveText(['5','6','7','8']);
  await expect(lab).toContainText('С группами · минимум 5');
  await lab.screenshot({animations:'disabled',path:info.outputPath('vector-full.png')});
  await pos.fill('3');
  await expect(lab.locator('.vector-grid [aria-current] code')).toHaveText(['9']);
  await band.selectOption('8');
  await expect(lab).toContainText('С группами · минимум 10');
  await lab.getByRole('button',{name:'8',exact:true}).click();
  await lab.getByRole('slider').first().fill('7');
  await expect(pos).toHaveAttribute('max','7');
  await pos.press('End');
  await expect(lab.locator('.vector-grid code')).toHaveText(['1','2','3','4','5','6','7']);
  await lab.getByText('Сбросить').click();
  await expect(band).toHaveValue('16');
  await expect(pos).toHaveValue('0');
  await expect(pos).toHaveAttribute('max','4');
});
test('порядок исходов определяет число неверных предсказаний',async ({page},info)=>{
  const lab=await openLab(page,'branch-cost');
  const pos=lab.getByRole('slider',{name:'Шаг истории'});
  await pos.press('End');
  await expect(lab).toContainText('Затрачено тактов · 11');
  await lab.getByText('01010101',{exact:true}).click();
  await pos.press('End');
  await expect(lab.locator('[data-miss]')).toHaveCount(7);
  await expect(lab).toContainText('Затрачено тактов · 29');
  await lab.screenshot({path:info.outputPath('branch-alternating.png'),animations:'disabled'});
  await lab.getByRole('checkbox').uncheck();
  await pos.press('End');
  await expect(lab).toContainText('Ошибок · 4');
  await lab.getByRole('slider').first().fill('0');
  await pos.press('End');
  await expect(lab).toContainText('Затрачено тактов · 8');
});
test('NUMA отделяет размещение от передачи права и ожидания мьютекса',async ({page},info)=>{
  const lab=await openLab(page,'numa');
  const pos=lab.getByRole('slider',{name:'Шаг истории'});
  async function check(remote:number,shifts:number,wait:number){
    await pos.press('End');
    await expect(lab).toContainText('Удалённых чтений · '+remote+' из 8');
    await expect(lab).toContainText('Передач права · '+shifts);
    await expect(lab).toContainText('Такты ожидания мьютекса · '+wait);
    await expect(lab.locator('.node-pair > div')).toContainText(['Счётчик · 4','Счётчик · 4']);
  }
  await check(4,7,8);
  await lab.screenshot({path:info.outputPath('numa-together.png'),animations:'disabled'});
  await lab.getByText('У каждого своя рядом').click();
  await check(0,7,8);
  await lab.getByText('Сбросить').click();
  await lab.getByRole('checkbox').first().check();
  await check(4,0,8);
  await expect(lab.locator('.slots b')).toHaveText(['A','B']);
  await lab.getByText('Сбросить').click();
  await lab.getByRole('checkbox').last().uncheck();
  await check(4,7,0);
  await lab.getByText('На чужих узлах').click();
  await lab.getByRole('checkbox').first().check();
  await check(8,0,0);
  await lab.screenshot({path:info.outputPath('numa-remote.png'),animations:'disabled'});
});
