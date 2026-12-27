import {test,expect,type Page} from '@playwright/test';

async function openLab(page:Page,slug:string){
  await page.setViewportSize({width:320,height:900});
  await page.goto('/lessons/m25/'+slug+'/');
  const lab=page.locator('.isolation');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).not.toHaveAttribute('disabled');
  return lab;
}

test('выход из ВМ не всегда возвращает управление модели устройства',async ({page},info)=>{
  const lab=await openLab(page,'vm');
  const position=lab.getByRole('slider',{name:'Шаг истории'});
  const values=lab.locator('.slots b');
  await position.fill('4');
  await expect(lab.locator('[aria-current]')).toContainText('Модель устройства');
  await expect(values).toHaveText(['1','1']);
  await lab.screenshot({path:info.outputPath('guest-exit.png'),animations:'disabled'});
  await lab.getByRole('checkbox').check();
  await position.press('End');
  await expect(values).toHaveText(['1','0']);
  await lab.getByText('Номер процесса',{exact:true}).click();
  await expect(lab.getByRole('checkbox')).toBeDisabled();
  await position.fill('1');
  await expect(lab.locator('[aria-current]')).toContainText('Ядро гостя');
  await position.press('End');
  await expect(values).toHaveText(['0','0']);
  await lab.getByText('Сложение',{exact:true}).click();
  await position.press('End');
  await expect(lab.locator('output')).toContainText('Получили 7');
});
test('гостевой адрес проходит два этапа или останавливается на одном из них',async ({page},info)=>{
  const lab=await openLab(page,'virtual-hardware');
  const position=lab.getByRole('slider',{name:'Шаг истории'});
  const address=lab.getByRole('slider').first();
  const values=lab.locator('.slots b');
  await position.press('End');
  await expect(values).toHaveText(['17','33','1']);
  await expect(lab.locator('.packet-cells [aria-current]')).toHaveText('20');
  await lab.screenshot({path:info.outputPath('two-stages.png'),animations:'disabled'});
  await lab.getByRole('checkbox').check();
  await position.press('End');
  await expect(values).toHaveText(['17','—','1']);
  await expect(lab.locator('output')).toContainText('TLB');
  await address.fill('48');
  await position.press('End');
  await expect(lab.locator('output')).toContainText('Нет записи в таблице гостя');
  await lab.getByText('Процесс Q',{exact:true}).click();
  await address.press('Home');
  await position.press('End');
  await expect(values).toHaveText(['0','48','—']);
  await expect(lab.locator('output')).toContainText('нет отображения у гипервизора');
  await lab.getByText('Сбросить').click();
  await expect(values).toHaveText(['17','—','—']);
});
test('совпадающие PID двух пространств обозначают разные задачи',async ({page},info)=>{
  const lab=await openLab(page,'namespaces');
  const status=lab.locator('output');
  await expect(status).toContainText('PID 421');
  await lab.getByText('Группа A',{exact:true}).click();
  await expect(status).toContainText('PID 7');
  await lab.getByText('Группа B',{exact:true}).click();
  await expect(status).toContainText('нет PID');
  await lab.getByRole('button',{name:/Задача B/}).press('Enter');
  await expect(status).toContainText('PID 7');
  await lab.screenshot({path:info.outputPath('pid-seven.png'),animations:'disabled'});
  await lab.getByText('Хост',{exact:true}).click();
  await expect(status).toContainText('PID 528');
});

test('неполный интервал расходует последний остаток общей квоты группы',async ({page},info)=>{
  const lab=await openLab(page,'cgroups');
  const position=lab.getByRole('slider',{name:'Шаг истории'});
  await position.fill('3');
  await expect(lab.locator('td[aria-current]')).toHaveText(['✓','×','—']);
  await expect(lab.locator('.slots b')).toHaveText(['3 мс','5 мс','0 мс']);
  await position.press('End');
  await expect(lab.locator('output')).toContainText('Бюджет исчерпан');
  await lab.screenshot({path:info.outputPath('group-budget.png'),animations:'disabled'});
  await lab.getByRole('slider').first().press('Home');
  await lab.getByRole('slider').nth(1).press('End');
  await position.press('End');
  await expect(lab.locator('.slots b')).toHaveText(['10 мс','10 мс','2 мс']);
});

test('исполнение Wasm проверяет линейную память, граница объекта остаётся приложению',async ({page},info)=>{
  const lab=await openLab(page,'wasm');
  const run=lab.getByText('Запустить в браузере',{exact:true});
  const result=lab.locator('output').last();
  const address=lab.getByRole('slider');
  await run.click();
  await expect(result).toHaveText('Прочитано · 67305985');
  await address.fill('65532');
  await expect(result).toContainText('ещё не запускали');
  await expect(lab.locator('.slots b')).toHaveText(['Нет','Да']);
  await run.press('Enter');
  await expect(result).toHaveText('Прочитано · 134678021');
  await lab.screenshot({path:info.outputPath('wasm-boundary.png'),animations:'disabled'});
  await address.press('ArrowRight');
  await run.click();
  await expect(result).toContainText('Ловушка');
  await lab.getByRole('checkbox').uncheck();
  await run.click();
  await expect(result).toContainText('Нет импорта echo');
  await lab.getByText('Сбросить').click();
  await expect(result).toContainText('ещё не запускали');
});
test('недоступность Wasm не мешает разобрать границу по симуляции',async ({page})=>{
  await page.addInitScript(()=>Object.defineProperty(window,'WebAssembly',{value:undefined}));
  const lab=await openLab(page,'wasm');
  await lab.getByText('Запустить в браузере',{exact:true}).click();
  await expect(lab.locator('output').last()).toContainText('WebAssembly недоступен');
  await lab.getByRole('slider').press('End');
  await expect(lab.locator('output').first()).toContainText('Ловушка');
});
