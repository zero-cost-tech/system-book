import {expect, test} from '@playwright/test';
import {course} from '../../src/content/curriculum/course';
import {tasks} from '../../src/content/exercises/tasks';
import {grade, problemFor} from '../../src/learning/grade';
import {emptyRecord, toJSON} from '../../src/storage/profile';

test('длинная история сохраняется, в карте видны последние восемь ответов',async ({page})=>{
  test.setTimeout(90_000);
  const rounds=25;
  const now=Date.now();
  const records=course.map(({id,concept})=>{
    const pair=tasks.filter(task=>task.concept===concept);
    const attempts=Array.from({length:rounds},(_,seed)=>pair.map(task=>({
      ...grade(task,seed,problemFor(task,seed).answer,0),at:now-rounds+seed,lessonVersion:1,
    }))).flat();
    return {...emptyRecord(id),attempts,visits:rounds,visited:now};
  });
  const count=records.reduce((sum,item)=>sum+item.attempts.length,0);
  const buffer=Buffer.from(toJSON(records));
  await page.goto('/progress/');
  await page.getByRole('link',{name:'Перенос данных'}).click();
  await expect(page.locator('#transfer')).toBeInViewport();
  await page.locator('input[type=file]').setInputFiles({name:'history.json',mimeType:'application/json',buffer});
  await expect(page.locator('.transfer')).toContainText('Попыток в новой копии — '+count);
  const start=await page.evaluate(()=>performance.now());
  await page.getByText('Подтвердить замену').click();
  await expect(page.locator('.transfer')).toContainText('Данные восстановлены.',{timeout:30_000});
  const restored=await page.evaluate(()=>performance.now());
  await page.reload();
  const rows=page.locator('.record');
  await expect(rows).toHaveCount(records.length,{timeout:30_000});
  await expect(rows.last()).toContainText('Самостоятельно верно — '+records.at(-1)?.attempts.length+' из ');
  const ready=await page.evaluate(()=>performance.now());
  await expect(rows.locator('details p')).toHaveCount(0);
  await rows.first().locator('summary').click();
  await expect(rows.first().locator('details p')).toHaveCount(8);
  await rows.first().locator('summary').click();
  await expect(rows.first().locator('details p')).toHaveCount(0);
  console.log({count,bytes:buffer.length,restoreMs:Math.round(restored-start),reloadMs:Math.round(ready)});
});

test('максимальная программа проекта воспроизводится до конца с клавиатуры и по таймеру',async ({page})=>{
  test.setTimeout(60_000);
  await page.goto('/lessons/m27/memory-project/');
  const lab=page.locator('.project');
  await lab.scrollIntoViewIfNeeded();
  await expect(lab).toBeEnabled();
  const input=lab.getByRole('textbox');
  await input.fill('0 1 2 3 4 5 0 1 2 3 4 5');
  await input.press('Enter');
  await lab.getByRole('slider',{name:/Выделено страниц/}).press('End');
  const step=lab.getByRole('slider',{name:'Шаг истории'});
  await expect(step).toHaveAttribute('max','12');
  const observer=await page.evaluateHandle(()=>{
    const events:PerformanceEventTiming[]=[];
    const timing=new PerformanceObserver(list=>{
      for (const entry of list.getEntries()) {
        if (entry instanceof PerformanceEventTiming && entry.interactionId) events.push(entry);
      }
    });
    const options={type:'event',durationThreshold:16};
    if (PerformanceObserver.supportedEntryTypes.includes(options.type)) timing.observe(options);
    return {events,timing};
  });
  for (let n=1;n<=12;n++){
    await step.press('ArrowRight');
    await expect(step).toHaveValue(String(n));
  }
  await expect(lab.locator('output')).toContainText('Сумма 84');
  const result=await lab.locator('output').innerText();
  await lab.getByRole('combobox').selectOption('600');
  await lab.getByRole('button',{name:'Повторить'}).click();
  await expect(step).toHaveValue('0');
  const frames=await page.evaluate(()=>new Promise<number[]>(resolve=>{
    const times:number[]=[];
    function frame(t:number){
      times.push(t);
      if (t-times[0]<6500) requestAnimationFrame(frame);
      else resolve(times);
    }
    requestAnimationFrame(frame);
  }));
  await expect(step).toHaveValue('12',{timeout:15_000});
  await expect(lab.locator('output')).toHaveText(result);
  const events=await observer.evaluate(({events,timing})=>{
    timing.disconnect();
    return events.sort((a,b)=>b.duration-a.duration).map(e=>({
      name:e.name,ms:e.duration,delayMs:Math.round(e.processingStart-e.startTime),
      handlerMs:Math.round(e.processingEnd-e.processingStart),
    }));
  });
  await observer.dispose();
  const gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
  expect(gaps.length).toBeGreaterThan(0);
  console.log({frames:frames.length,fps:1000*gaps.length/(frames[frames.length-1]-frames[0]),
    p95FrameMs:gaps[Math.floor(.95*gaps.length)],eventEntries:events.length,
    longest:events[0]??null});
});
