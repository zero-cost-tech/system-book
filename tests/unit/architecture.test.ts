import {packetTrace} from '../../src/simulations/security';
import {architectureTasks} from '../../src/content/exercises/architecture';
import {test,expect} from 'vitest';
import {workerSchedule,requestRecovery,redesignTrial,batchBudget,envelopeTrace,serviceWindow} from '../../src/simulations/architecture';

test('быстрый отказ и нарушение уникальности не превращаются в успех',()=>{
  for(let d=4;d<=16;d++) for(let slow=4;slow<=16;slow++) for(const mode of ['ok','reject','duplicate'] as const){
    const s=serviceWindow(d,slow,mode);
    const good=[4,6,8].filter(t=>t<=d).length*6+Number(slow<=d)+Number(mode==='ok'&&5<=d);
    expect(s.good).toBe(good);
    expect(s.met).toBe(good/20>=.95);
    expect(s.unique).toBe(mode!=='duplicate');
    expect(s.p95).toBe(8);
  }
  expect(()=>serviceWindow(NaN,8,'ok')).toThrow();
});

test('максимальная партия помещается, ещё один запрос выходит за пределы',()=>{
  for(let m=8;m<=48;m++) for(let c=0;c<=20;c++) for(let d=0;d<=20;d++){
    const s=batchBudget(m,c,d);
    const fits=(n:number)=>8+4*n<=m&&n*2<=c&&Math.ceil(n/2)*2<=d;
    if(!fits(s.count)||fits(s.count+1)) throw new Error([m,c,d].join(' '));
  }
  expect(batchBudget(32,11,7)).toMatchObject({count:5,bytes:28*1024,spent:10,end:6});
  expect(()=>batchBudget(7,0,20)).toThrow();
  expect(()=>batchBudget(9,0,1.5)).toThrow();
});

test('ни один обрыв оболочки или пакета не публикует префикс',()=>{
  const bytes=new Uint8Array([1,3,1,59,1,2,1,40,2,56]);
  for(let n=0;n<bytes.length;n++){
    const trace=envelopeTrace(bytes.slice(0,n),true);
    expect(trace.every(s=>s.end<=n&&!s.published)).toBe(true);
  }
  expect(envelopeTrace(bytes,true).at(-1)?.published).toBe(2);
  expect(envelopeTrace(bytes,false).at(-1)?.published).toBe(0);
  for(let tag=0;tag<256;tag++){
    bytes[1]=tag;
    for(const modern of [true,false]){
      const accepts=tag>0&&tag%2===0||tag===3&&modern;
      expect(envelopeTrace(bytes,modern).at(-1)?.published).toBe(accepts?2:0);
    }
  }
  for(const header of [[2,0,0],[1,3,1,60],[1,3,0],[1,2,5,0,0,0,0,0],[1,0,1,1]]){
    expect(envelopeTrace(new Uint8Array([...header,1,1,1,40]),true).at(-1)?.published).toBe(0);
  }
  expect(envelopeTrace(new Uint8Array([1,0,0,1,1,1,40]),false).at(-1)?.published).toBe(1);
});
function keys(id:string){
  return architectureTasks.find(t=>t.id===id)!.variants.map(x=>x.answer);
}
test('ключи трёх контрактов, включая крайние случаи и пропуск расширения',()=>{
  expect(keys('window-good')).toEqual(['95','85','85','85','100','95']);
  expect(keys('contract-check')).toEqual(['Только уникальность','Только цель','Ничего','Оба условия','Ничего','Оба условия']);
  expect(keys('resident-slots')).toEqual(['6','6','0','2','9','4']);
  expect(keys('batch-ceiling')).toEqual(['5','4','2','0','4','4']);
  expect(keys('skip-field')).toEqual(['4','5','7','3','6','5']);
  expect(keys('version-gate')).toEqual(['Обязательное поле','Приём','Значение минуты','Приём','Версия','Длина']);
});
test('очереди не теряют принятые работы и не исполняют одну работу дважды',()=>{
  for(const shared of [true,false]) for(let slots=1;slots<=4;slots++) for(let slow=1;slow<=4;slow++){
    const s=workerSchedule(shared,slots,slow);
    const accepted=shared?Math.min(6,slots*2):slots+Math.min(slots,2);
    expect(s.rejected).toHaveLength(6-accepted);
    expect(s.frames.at(-1)?.done).toBe(accepted);
    for(const f of s.frames){
      const ids=f.busy.filter(Boolean);
      expect(new Set(ids).size+f.waiting+f.done).toBe(accepted);
      if(shared&&f.waiting) expect(ids.length).toBe(2);
    }
    for(const j of s.jobs){
      expect(s.frames.filter(f=>f.busy.includes(j.id))).toHaveLength(j.lane<0?0:j.id===1?slow:1);
    }
  }
  expect(workerSchedule(false,3,3)).toMatchObject({end:5,rejected:[4]});
  expect(workerSchedule(true,3,3)).toMatchObject({end:4,rejected:[]});
  expect(()=>workerSchedule(true,0,1)).toThrow();
});

test('последний ответ одинаков при потере, дубле и нормальном восстановлении',()=>{
  for(const order of ['key','effect','together'] as const) for(const cut of ['before','between','after'] as const){
    const t=requestRecovery(order,cut);
    expect(t[3].held).toBe(false);
    const records=cut!=='between'||order==='together'?1:order==='key'?0:2;
    expect(t.at(-1)).toMatchObject({client:'Успех',held:false,key:true,records});
  }
});

test('оба поиска дубликата сверяются с получателем M22, цены с независимым подсчётом',()=>{
  for(const n of [2,3,4]) for(const bad of [false,true]){
    const s=redesignTrial(n,bad);
    const bytes=Uint8Array.from([1,n,...s.ids.flatMap(id=>[id,50])]);
    const received=packetTrace(bytes).at(-1)!;
    const cost=bad?(n-1)*(n-2)+2:n*(n-1);
    expect(s.pairs).toMatchObject({accepted:received.ok,total:n+3+cost});
    expect(s.table).toMatchObject({accepted:received.ok,total:7+2*n});
    expect(received.ok).toBe(!bad);
  }
  expect(()=>redesignTrial(5,false)).toThrow();
});
test('проверяем решения для очередей, стабильного состояния и профилей',()=>{
  expect(keys('queue-admission')).toEqual(['1 1','2 0','2 2','4 0','3 2','4 2']);
  const runs=[[3,3,0],[3,3,1],[4,4,0],[4,4,1],[2,2,1],[2,2,0]];
  expect(keys('worker-tail')).toEqual(runs.map(([first,slots,common])=>{
    const result=workerSchedule(Boolean(common),slots,first);
    return result.rejected.length+' '+result.end;
  }));
  expect(keys('replay-state')).toEqual(['1','2','0','1','4','2']);
  expect(keys('crash-contract')).toEqual(['Дубль','Потеря','Одно показание','Одно показание','Одно показание','Недостаточно данных']);
  expect(keys('profile-cost')).toEqual(['12 8','2 6','6 7','12 12','2 10','6 11']);
  expect(keys('profile-choice')).toEqual(['19 15 да','7 11 нет','26 26 нет','45 41 да','33 37 нет','71 67 да']);
});
