import { expect,test } from 'vitest';
import { filesystems } from '../../src/content/exercises/filesystems';
import { durableTrace,journalTrace,recover } from '../../src/simulations/journal';

test('сбой на всех границах, повтор восстановления, отсутствие потерянного блока у журнала',()=>{
  const direct=journalTrace(false),logged=journalTrace(true);
  expect(direct.map(s=>s.after.busy===s.after.linked)).toEqual([true,false,true]);
  expect(logged.map(s=>s.after.busy)).toEqual([false,false,false,true,true,true,true]);
  for(const s of logged){
    expect(s.after.busy).toBe(s.after.linked);
    expect(recover(s.after)).toEqual(s.after);
  }
  expect(logged[3].disk).toEqual({busy:false,linked:false,log:'commit'});
  expect(recover({...logged[3].disk,busy:true})).toEqual(logged[3].after);
  expect(logged[4].disk.linked).toBe(false);
  expect(logged[4].after.linked).toBe(true);
});
test('до синхронизации каталога ответ преждевременен, ошибки не подтверждают результат',()=>{
  for(const failure of ['none','file','directory'] as const) for(const early of [false,true]){
    const trace=durableTrace(failure,early);
    const last=trace.at(-1)!;
    expect(last.failed).toBe(failure!=='none');
    expect(last.possible).toBe(failure==='file'?'A':failure==='directory'?'A или B':'B');
    expect(trace.some(s=>s.ack && !s.directory)).toBe(early && failure!=='file');
    expect(last.ack).toBe(failure==='none'||early && failure==='directory');
    for(const s of trace) {
      if(s.visible==='B') expect(s.file).toBe(true);
      if(s.directory) expect(s.possible).toBe('B');
      if(!early && s.ack) expect(s.directory).toBe(true);
    }
  }
});
test('ответы о прямой записи, подтверждении, видимости и времени ответа на всех вариантах',()=>{
  const answers=(id:string)=>filesystems.find(t=>t.id===id)!.variants.map(p=>p.answer);
  const direct=journalTrace(false),logged=journalTrace(true);
  expect(answers('log-apply')).toEqual([1,2,3,4,6].map(i=>{
    const d=logged[i].after;
    return [+d.busy,+d.linked].join(' ');
  }));
  expect(answers('log-cut')).toEqual([[1,2],[1,4],[0,3],[2,1],[2,5],[0,6]].map(([a,b])=>
    [direct[a],logged[b]].map(({after})=>+after.busy + +after.linked).join(' ')));
  const ok=durableTrace('none',false);
  expect(answers('name-visible')).toEqual([3,1,2,4,5].map(i=>[ok[i].visible==='A'?1:2,ok[i].possible==='B'?'да':'нет'].join(' ')));
  const cases=[['directory',true],['file',true],['directory',false],['none',false],['none',true],['file',false]] as const;
  expect(answers('save-ack')).toEqual(cases.map(([failure,early])=>{
    const trace=durableTrace(failure,early);
    return [trace.at(-1)!.possible.split(' или ').length,Number(trace.some(s=>s.ack && s.possible!=='B'))].join(' ');
  }));
});
