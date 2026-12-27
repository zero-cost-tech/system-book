import { expect,test } from 'vitest';
import { filesystems } from '../../src/content/exercises/filesystems';
import { diskTrace,flashTrace } from '../../src/simulations/drives';

test('головка приходит на нужную дорожку и сектор для любой пары запросов',()=>{
  for(let sector=0;sector<8;sector++) for(let a=0;a<32;a++) for(let b=0;b<32;b++){
    const trace=diskTrace([a,b],sector);
    const last=trace.at(-1)!;
    const travel=2*((a>>3)+Math.abs((b>>3)-(a>>3)));
    if(last.read!==2 || last.seek!==travel || last.time!==travel+last.wait+2) throw new Error('Время');
    for(let i=1;i<trace.length;i++){
      const row=trace[i],before=trace[i-1];
      if(row.phase==='read' && before.track*8+before.sector!==row.target) throw new Error('Не тот блок');
      if(row.phase==='wait' && (row.time-before.time>7 || row.time<=before.time)) throw new Error('Поворот');
    }
  }
  for(const order of [[],[-1],[32],[0.2],Array(9).fill(1)]) expect(()=>diskTrace(order,0)).toThrow();
  expect(()=>diskTrace([0],8)).toThrow();
  expect(diskTrace([0,1,8,9],0).at(-1)).toMatchObject({seek:2,wait:4,read:4,time:10});
  expect(diskTrace([0,8,1,9],0).at(-1)).toMatchObject({seek:6,wait:16,read:4,time:26});
});
test('сохраняем ровно актуальные версии, не стираем при дефиците чистых страниц',()=>{
  for(let n=1;n<=4;n++) for(const repeat of [true,false]) for(const spare of [true,false]){
    const trace=flashTrace(n,repeat,spare);
    const last=trace.at(-1)!;
    const fail=!spare && repeat && n>1;
    expect(last.failed).toBe(fail);
    expect(last.erases).toBe(fail?0:1);
    expect(last.copies).toBe(fail?0:repeat?3:4-n);
    for(const row of trace){
      expect(row.pages.filter(Boolean)).toHaveLength(4+row.host+row.copies-row.erases*4);
      expect(new Set(row.map).size).toBe(4);
      row.map.forEach((at,id)=>expect(row.pages[at]).toEqual({id,version:1+(repeat?(id===0?row.host:0):Number(id<row.host))}));
    }
    expect(last.pages.slice(0,4).every(p=>p===null)).toBe(!fail);
  }
  for(const n of [0,1.5,5]) expect(()=>flashTrace(n,true,true)).toThrow();
});
test('ответы к задачам обоих устройств сверены с полными трассами',()=>{
  const questions=(id:string)=>filesystems.find(t=>t.id===id)!.variants;
  for(const p of questions('disk-location')){
    const block=Number(p.question.match(/блока (\d+)/)![1]);
    const before=diskTrace([block],0).at(-2)!;
    expect(p.answer).toBe([before.track,before.sector].join(' '));
  }
  for(const p of questions('disk-order')){
    const sector=Number(p.question.match(/и сектора (\d)/)![1]);
    expect(p.answer).toBe([[0,1,8,9],[0,8,1,9]].map(o=>diskTrace(o,sector).at(-1)?.time).join(' '));
  }
  for(const p of questions('flash-live')){
    const n=Number(p.question.match(/обновлений — (\d)/)![1]);
    expect(p.answer).toBe(String(flashTrace(n,p.question.includes('все для'),true).at(-1)!.copies));
  }
  for(const p of questions('flash-cost')){
    const [,slots,count]=p.question.match(/вне блока — (\d)\. Число новых записей — (\d)/)!.map(Number);
    const last=flashTrace(count,p.question.includes('тем же номером'),slots===8).at(-1)!;
    expect(p.answer).toBe([last.host+last.copies,last.erases].join(' '));
  }
});
