import {capstoneTasks} from '../../src/content/exercises/capstones';
import {test,expect} from 'vitest';
import {memoryRun,readProgram,storageRun,serviceRun,defend} from '../../src/simulations/capstones';

test('программа чтения ограничена номерами датчиков, длиной и памятью',()=>{
  expect(readProgram(' 0  5 1 ')).toEqual([0,5,1]);
  for(const code of ['','0,1','-1','6','01','0 '.repeat(13),'0'.padEnd(65),'0;run()'])
    expect(()=>readProgram(code)).toThrow();
  expect(()=>memoryRun('0',true,4)).toThrow();
});

test('все тройки и шесть раскладок с двумя видами кэша сохраняют префикс перед отказом',()=>{
  for(let i=0;i<216;i++) for(const packed of [true,false]) for(const associative of [true,false]) for(const pages of [1,2,3]){
    const ids=[i%6,Math.floor(i/6)%6,Math.floor(i/36)];
    const {trace}=memoryRun(ids.join(' '),packed,pages,associative);
    const final=trace.at(-1)!;
    const stop=packed?-1:ids.findIndex(n=>n>=2*pages);
    const valid=stop<0?ids:ids.slice(0,stop);
    const expected=valid.reduce((sum,n)=>sum+2*n+2,0);
    expect(final).toMatchObject({pc:valid.length,sum:expected,finished:stop<0,fault:stop>=0});
    expect(final.ticks).toBe(trace.length-1+final.walks*3+final.misses*4);
    if(stop>=0) expect(final.pa).toBeNull();
    expect(trace[0].lines).toEqual([null,null]);
  }
});

test('повтор одного входа показывает локальность и конфликт двух строк',()=>{
  const text='0 2 4 0 2 4';
  const base=memoryRun(text,false,3).trace;
  expect(base.slice(1).map(s=>s.pa)).toEqual([16,0,8,16,0,8]);
  expect(base.at(-1)).toMatchObject({sum:36,walks:6,misses:6,ticks:48});
  expect(memoryRun(text,true,1).trace.at(-1)).toMatchObject({sum:36,walks:1,misses:2,ticks:17});
  expect(memoryRun('0 2 0',false,2,true).trace.at(-1)?.misses).toBe(2);
  expect(memoryRun('0 2 0',false,2,false).trace.at(-1)?.misses).toBe(3);
  expect(memoryRun(text,false,3).trace).toEqual(base);
});
function questions(id:string){
  return capstoneTasks.find(t=>t.id===id)!.variants;
}
test('программы из условий независимо исполнены до отказа и в обоих размещениях',()=>{
  for(const item of questions('halt-prefix')){
    const [,program,n]=item.question.match(/«([^»]+)».*8 Б — (\d+)/)!;
    const final=memoryRun(program,false,Number(n)).trace.at(-1)!;
    expect(item.answer).toBe(final.pc+' '+final.sum);
  }
  for(const item of questions('compare-layouts')){
    const program=item.question.match(/«([^»]+)»/)![1];
    const runs=[false,true].map(p=>memoryRun(program,p,3).trace.at(-1)!);
    expect(item.answer).toBe(runs.map(s=>s.ticks).join(' '));
    expect(runs[0].sum).toBe(runs[1].sum);
  }
});
const orders=['AABB','ABAB','ABBA','BBAA','BABA','BAAB'];
test('все порядки двух производителей сохраняют порядок успешных CAS',()=>{
  for(const order of orders) for(const grouped of [true,false]) for(const early of [false,true]){
    const trace=storageRun(order,grouped,early);
    const expected=order.lastIndexOf('A')<order.lastIndexOf('B')?'AB':'BA';
    const conflict=order[0]!==order[1];
    const end=trace.at(-1)!;
    expect(end).toMatchObject({stable:expected,ack:expected,buffer:'',queue:'',flushes:grouped?1:2,
      ticks:6+Number(conflict)*2+(grouped?4:8)});
    expect(trace.filter(s=>s.event.includes('не прошёл'))).toHaveLength(Number(conflict));
    expect(trace.some(s=>s.lost)).toBe(early);
    for(const s of trace){
      expect(expected.startsWith(s.stable+s.buffer+s.queue)).toBe(true);
      expect(s.lost).toBe([...s.ack].filter(c=>!s.stable.includes(c)).join(''));
      if(!early) expect(s.stable.startsWith(s.ack)).toBe(true);
    }
    expect(storageRun(order,grouped,early)).toEqual(trace);
  }
  for(const order of ['AAAA','ABA','AAAB','ABBA\n','АВВА','AB B']) expect(()=>storageRun(order,true,true)).toThrow();
});
test('порядок публикации и худшая остановка в ключах проверяются на полном следе',()=>{
  for(const item of questions('publish-order')){
    const run=storageRun(item.question.match(/[AB]{4}/)![0],true,false);
    expect(item.answer).toBe(run.at(-1)?.stable+' '+run.filter(s=>s.event.includes('не прошёл')).length);
  }
  for(const item of questions('durable-cut')){
    const run=storageRun(item.question.match(/[AB]{4}/)![0],item.question.includes('Общая'),item.question.includes('сразу'));
    expect(item.answer).toBe(run.at(-1)?.ticks+' '+Math.max(...run.map(s=>s.lost.length)));
  }
});
test('на каждом такте отправки и возвраты разрешений, граница памяти, FIFO и цена пути согласованы',()=>{
  for(const credits of [true,false]) for(const remote of [true,false]) for(let limit=1;limit<=4;limit++){
    const s=serviceRun(limit,credits,remote);
    for(const f of s.trace){
      const outstanding=s.jobs.filter(j=>j.send<=f.time&&f.time<j.reply);
      if(credits) expect(outstanding.length).toBeLessThanOrEqual(limit);
      expect(f.used).toBeLessThanOrEqual(limit);
      expect(f.used).toBe(s.jobs.filter(j=>j.arrive<=f.time&&f.time<j.end).length);
      expect(f.phases.filter(p=>p==='Работа').length).toBe(Number(f.used>0));
    }
    const last=s.trace.at(-1)!;
    expect(last.done+last.rejected).toBe(6);
    if(credits) expect(last.done).toBe(6);
    let previousEnd=0;
    for(const j of s.jobs){
      expect(j.send).toBeGreaterThanOrEqual(j.created);
      if(j.accepted){
        expect(j.start).toBe(Math.max(previousEnd,j.arrive));
        previousEnd=j.end;
        expect(j.reply-j.send).toBe(2+(j.start-j.arrive)+(remote?4:2));
      }else expect(j.reply-j.send).toBe(2);
    }
  }
  expect(()=>serviceRun(0,false,false)).toThrow();
});

test('серия с двумя буферами, сравнение при одной нагрузке',()=>{
  const direct=serviceRun(2,false,false);
  expect(direct.jobs.filter(j=>!j.accepted).map(j=>j.created+1)).toEqual([4,6]);
  expect(direct).toMatchObject({peak:2,last:10,latency:6});
  const local=serviceRun(2,true,false);
  expect(local.jobs.map(j=>j.send)).toEqual([0,1,4,6,8,10]);
  expect(local).toMatchObject({peak:2,last:14,latency:9});
  expect(serviceRun(2,true,true)).toMatchObject({peak:2,last:26,latency:21});
  expect(serviceRun(1,true,false)).toMatchObject({peak:1,last:24,latency:19});
});
test('сетевая задача проверяет время от готовности, в том числе ожидание разрешения',()=>{
  for(const item of questions('network-admit')){
    const [,slots,service]=item.question.match(/буферов — (\d+).*тратит (\d+)/)!.map(Number);
    const s=serviceRun(slots,false,service===4).trace.at(-1)!;
    expect(item.answer).toBe(s.done+' '+s.rejected);
  }
  for(const item of questions('network-delay')){
    const [,limit,cost,n]=item.question.match(/Максимум (\d+).*тратит (\d+).*Для № (\d+)/)!.map(Number);
    const j=serviceRun(limit,true,cost===4).jobs[n-1];
    expect(item.answer).toBe(j.reply+' '+(j.reply-j.created));
  }
});
test('для защиты проверяем 27 комбинаций на каждом из 15 сроков, включая несовместимые цели',()=>{
  for(let m=0;m<3;m++)for(let j=0;j<3;j++)for(let n=0;n<3;n++)for(let d=8;d<=22;d++){
    const report=defend(m,j,n,d);
    const valid=[m===2,j===2,n===1&&d>=9||n===2&&d>=21];
    expect(report.results.map(r=>r.ok)).toEqual(valid);
    expect(report.passed).toBe(valid.every(Boolean));
  }
  expect(()=>defend(3,0,1,9)).toThrow();
  expect(()=>defend(1,1,2,7)).toThrow();
});
test('условия договора проверяются по отдельности и для всех сочетаний',()=>{
  expect(questions('reject-design').map(v=>v.answer)).toEqual(['3','2','2','2','2','0']);
  expect(questions('feasible-design').map(v=>v.answer)).toEqual(['1','0','2','0','2','4']);
});
