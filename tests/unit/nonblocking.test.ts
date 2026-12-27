import {nonblockingTasks} from '../../src/content/exercises/nonblocking';
import {expect,test} from 'vitest';
import {hazardTrace,epochTrace,rcuTrace,progressTrace,stackTrace,queueTrace} from '../../src/simulations/nonblocking';

test('конечный след различает собственные шаги и завершённые операции',()=>{
  for(let n=1;n<=5;n++){
    const cas=progressTrace('cas',n);
    expect(cas.at(-1)).toMatchObject({a:0,b:n,steps:2*n,value:n});
    expect(cas.filter(s=>s.actor==='А'&&s.expected!==s.value)).toHaveLength(n);
    expect(progressTrace('fetch',n).at(-1)).toMatchObject({a:n,b:n,steps:n,value:n*2});
    expect(progressTrace('blocked',n).at(-1)).toMatchObject({a:0,b:0,steps:n,value:0});
  }
  for(const n of [0,6,NaN,2.1]) expect(()=>progressTrace('cas',n)).toThrow();
});

test('устаревшая ссылка возвращает выданный узел только при ABA без метки',()=>{
  for(const mode of ['none','pop','reuse'] as const) for(const tagged of [true,false]){
    const t=stackTrace(mode,tagged);
    for(const [i,s] of t.entries()){
      if(i) expect(s.version-t[i-1].version).toBe(Number(s.stack!==t[i-1].stack));
    }
    const last=t.at(-1)!;
    const broken=mode==='reuse'&&!tagged;
    expect(last.corrupt).toBe(broken);
    expect(last.stack).toBe(broken||mode==='none'?'BC':'C');
    expect(t.filter(s=>s.success===false)).toHaveLength(mode==='none'||broken?0:1);
    expect(last.success).toBe(true);
    if(tagged) expect(last.version).toBe(last.saved+1);
  }
});

test('хвост отстаёт не более чем на единицу, все извлечения соблюдают FIFO',()=>{
  for(const helper of ['owner','consumer','producer'] as const){
    const t=queueTrace(helper);
    expect(t[1]).toMatchObject({head:0,tail:0,items:'A'});
    for(const s of t){
      expect(s.head).toBeLessThanOrEqual(s.tail);
      expect([0,1]).toContain(s.nodes.length-1-s.tail);
      expect(s.removed+s.items).toBe(s.nodes.slice(1));
    }
    expect(t.at(-1)).toMatchObject({head:1,items:helper==='producer'?'B':'',removed:'A'});
    const stale=t.findIndex(s=>s.message.includes('CAS'));
    if(helper!=='owner'){
      expect(stale).toBeGreaterThan(1);
      expect(t[stale]).toMatchObject({items:t[stale-1].items,tail:t[stale-1].tail});
    }
  }
});
test('решения по расписанию, гарантиям, первому CAS и расположению хвоста',()=>{
  function answers(id:string){return nonblockingTasks.find(t=>t.id===id)!.variants.map(x=>x.answer);}
  expect(answers('progress-count')).toEqual(['4 0 2','3 3 3','8 0 4','5 5 5','10 0 5','2 0 1']);
  expect(answers('progress-proof')).toEqual(['Wait-free','Только lock-free','Нет lock-free','Данных недостаточно','Wait-free','Только lock-free']);
  expect(answers('stack-change')).toEqual(['3','3','2','4','5','5']);
  expect(answers('stale-successor')).toEqual(['да BC','нет BC','да BC','нет AC','нет BC','да BC']);
  expect(answers('queue-content')).toEqual(['0','1','2','3','4','5']);
  expect(answers('queue-help')).toEqual(['да A 0','нет A 1','нет A 2','нет A 0','нет A 1','нет A 3']);
});
test('поздняя защита не оживляет узел, повторное чтение обнаруживает смену источника',()=>{
  for(const time of ['before','during','after'] as const) for(const verify of [true,false]){
    const t=hazardTrace(time,verify);
    const last=t.at(-1)!;
    expect(last.invalid).toBe(!verify&&time==='before');
    expect(last.restart).toBe(verify&&time!=='after');
    expect(last.read).toBe(time==='after'||time==='during'&&!verify);
    expect(last.freed).toBe(true);
    const first=t.findIndex(s=>s.freed);
    expect(t[first].guard).toBe(false);
    if(time==='after') expect(t.find(s=>s.read)).toMatchObject({guard:true,freed:false,head:'B'});
  }
});

test('узлы возвращаются после двух продвижений, отставший читатель задерживает новые поколения',()=>{
  for(let n=0;n<=5;n++){
    const t=epochTrace(n);
    for(const s of t){
      expect(s.epoch).toBe(s.round===0?0:1+Math.max(0,s.round-Math.max(n,1)));
      expect(s.pending.length+s.freed).toBe(s.round);
      expect(s.pending.every(e=>e===s.epoch||e===s.epoch-1)).toBe(true);
      if(s.active) expect(s.freed).toBe(0);
    }
  }
  expect(epochTrace(3).map(s=>s.freed)).toEqual([0,0,0,0,1,4]);
  expect(epochTrace(5).at(-1)?.pending).toEqual([0,1,1,1,1]);
  expect(()=>epochTrace(6)).toThrow();
});

test('RCU ждёт ранее начатое чтение даже новой версии, но может закончить при позднем читателе',()=>{
  for(const arrival of [1,3,5] as const) for(let exit=5;exit<=9;exit++){
    const t=rcuTrace(exit,arrival,false);
    expect(t[4].wait).toEqual(arrival===5?[1]:[1,2]);
    expect(t[arrival].second).toBe(arrival===1?'A':'B');
    expect(t.find(s=>s.freed)?.time).toBe(arrival===5?exit:Math.max(exit,8));
    expect(t.some(s=>s.unsafe)).toBe(false);
    expect(rcuTrace(exit,arrival,true).filter(s=>s.unsafe).length).toBe(Math.max(exit,arrival===1?8:0)-2);
  }
  expect(rcuTrace(5,5,false)[5]).toMatchObject({first:'—',second:'B',wait:[],freed:true});
  expect(()=>rcuTrace(4,1,false)).toThrow();
});
test('сверка защиты, поколений и минимального ожидания с протоколами',()=>{
  function items(id:string){return nonblockingTasks.find(t=>t.id===id)!.variants;}
  expect(items('guard-scan').map(p=>p.answer)).toEqual(['B','A','нет','BD','A','CD']);
  expect(items('guard-recheck').map(p=>p.answer)).toEqual(['Начать заново','Можно прочитать поле A','Начать заново','Отложить освобождение','Отложить освобождение','Можно прочитать поле A']);
  expect(items('epoch-threshold').map(p=>p.answer)).toEqual(['2','3','9','12','21','101']);
  for(const p of items('epoch-backlog')){
    const [hold,n]=p.question.match(/— (\d+)/g)!.map(x=>Number(x.slice(2)));
    const s=epochTrace(hold)[n];
    expect(p.answer).toBe(s.epoch+' '+s.pending.length);
  }
  expect(items('rcu-grace').map(p=>p.answer)).toEqual(['2 8','1 6','2 8','1 9','1 5','2 9']);
  expect(items('rcu-lifetime').map(p=>p.answer)).toEqual(['A 8','B 8','B 5','A 9','B 7','B 8']);
});
