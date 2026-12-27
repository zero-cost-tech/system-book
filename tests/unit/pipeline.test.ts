import { processor } from '../../src/content/exercises/processor';
import { expect,test } from 'vitest';
import { pipeline,predict,schedule } from '../../src/simulations/pipeline';

test('конвейер сохраняет порядок и не теряет зависимые прибавления',()=>{
  for (let size=1;size<=6;size++) for (const policy of ['independent','stall','forward'] as const) {
    const ticks = pipeline(size,policy);
    expect(ticks.length).toBe(size+3+(policy==='stall'?size-1:0));
    expect(ticks.at(-1)).toMatchObject({completed:size,first:policy==='independent'?1:size});
    expect(ticks.map(t=>t.stages[3]).filter(Boolean)).toEqual(Array.from({length:size},(_,i)=>i+1));
    expect(ticks.filter(t=>t.forwarded)).toHaveLength(policy==='forward'?size-1:0);
    for (const [i,tick] of ticks.entries()) if (tick.stall) {
      const [f,d,x] = tick.stages;
      expect(ticks[i+1].stages).toEqual([f,d,0,x]);
    }
  }
  expect(()=>pipeline(7,'stall')).toThrow();
});

test('ошибка прогноза теряет одну выборку, не меняет порядок записей',()=>{
  for (const z of [true,false]) for (const guess of [true,false]) {
    const ticks = predict(z,guess);
    expect(ticks).toHaveLength((z?5:6)+Number(z!==guess));
    expect(ticks.filter(t=>t.discard)).toHaveLength(Number(z!==guess));
    expect(ticks.filter(t=>t.store)).toHaveLength(Number(!z));
    expect(ticks.map(t=>t.stages[3]).filter(n=>n!==null)).toEqual(z?[2,4]:[2,3,4]);
    if (z!==guess) expect(ticks[2].stages[1]).toBeNull();
  }
});

test('у общей шины один владелец, каждое ядро заканчивает ровно одну задачу',()=>{
  for (let cores=1;cores<=4;cores++) for (let cost=1;cost<=3;cost++) for (const shared of [true,false]) {
    const ticks=schedule(cores,cost,shared);
    if (!shared) expect(ticks).toHaveLength(cost+2);
    expect(ticks.length).toBeLessThanOrEqual(cores*(cost+2));
    if (shared) for (const row of ticks) {
      expect(row.filter(s=>s==='чтение' || s==='запись').length).toBeLessThanOrEqual(1);
    }
    for (let i=0;i<cores;i++) {
      expect(ticks.map(row=>row[i]).filter(s=>!['готово','ждёт'].includes(s)))
        .toEqual(['чтение',...Array(cost).fill('счёт'),'запись']);
    }
  }
  expect(schedule(4,1,true)).toHaveLength(8);
  expect(()=>schedule(0,1,true)).toThrow();
  expect(()=>schedule(1,Infinity,false)).toThrow();
});
test('ответы к трассам выводятся из расписания событий',()=>{
  for (const task of processor) for (const {question,answer} of task.variants) {
    if (!['pipeline','hazards','speculation','cores'].includes(task.concept)) continue;
    const numbers = question.match(/\d+/g)!.map(Number);
    const n = numbers[0];
    if (task.id==='fill-pipe') expect(answer).toBe(String(pipeline(n,'independent').length));
    if (task.id==='latency-rate') expect(answer).toBe([n,numbers[1]].join(' '));
    if (task.id==='wait-register') expect(answer).toBe(String(pipeline(numbers[1],'stall').filter(t=>t.stall).length));
    if (task.id==='forward-ready') expect(answer).toBe([pipeline(n,'stall').length,pipeline(n,'forward').length].join(' '));
    if (task.id==='discard-fetch') {
      const wrong = predict(numbers[3]===1,numbers[2]===4).find(t=>t.discard);
      expect(answer).toBe(wrong?String(wrong.stages[0]):'нет');
    }
    if (task.id==='commit-path') {
      const frames = predict(question.includes('Z = 1'),question.includes('— переход'));
      expect(answer).toBe(frames.map(t=>t.stages[3]).join('')+' '+frames.filter(t=>t.discard).length);
    }
    if (task.id==='bus-limit') expect(answer).toBe(String(schedule(n,1,true).flat().filter(x=>x==='чтение'||x==='запись').length));
    if (task.id==='compare-links') expect(answer).toBe([schedule(2,n,true).length,schedule(2,n,false).length].join(' '));
  }
});
