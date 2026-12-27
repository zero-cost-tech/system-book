import {runWasm} from '../../src/simulations/wasm-experiment';
import {virtualTasks} from '../../src/content/exercises/virtualization';
import {expect,test} from 'vitest';
import {visiblePid,quotaTrace,linearRead,guestTrace,nestedTrace} from '../../src/simulations/virtualization';

test('при выходе к KVM не обязательно возвращаться в процесс на хосте',()=>{
  for(const kind of ['compute','pid','device'] as const) for(const kernel of [false,true]){
    const t=guestTrace(kind,kernel);
    const device=kind==='device';
    const host=device&&!kernel;
    expect(t.at(-1)).toMatchObject({actor:'app',exits:Number(device),returns:Number(host),done:true});
    expect(t.filter(s=>s.done)).toHaveLength(1);
    expect(t.some(s=>s.actor==='guest')).toBe(kind!=='compute');
    expect(t.some(s=>s.actor==='kvm')).toBe(device);
    expect(t.filter(s=>s.actor==='monitor')).toHaveLength(Number(host));
    if(host) expect(t.slice(-4).map(s=>s.actor)).toEqual(['monitor','kvm','guest','app']);
  }
});

test('все адреса гостя, обе таблицы, отсутствие на каждом этапе, точность TLB',()=>{
  const physical={
    P:[1,0,4,null,3,null,5,null,null,null,null,null,null,6,null,null],
    Q:[null,7,6,null,null,null,null,null,0,null,3,4,null,null,null,null],
  };
  for(const space of ['P','Q'] as const) for(let address=0;address<256;address++){
    const expected=physical[space][Math.floor(address/16)];
    const slow=nestedTrace(space,address,false);
    const fast=nestedTrace(space,address,true);
    const hpa=expected===null?null:16*expected+address%16;
    expect(slow.at(-1)?.hpa).toBe(hpa);
    expect(fast.at(-1)?.hpa).toBe(hpa);
    if(expected===null){
      expect(fast).toEqual(slow);
      const second=space==='P'?address>=240:address<16;
      expect(slow.at(-1)?.stage).toBe(second?'host':'guest');
    }else{
      expect(slow[1].gpa!%16).toBe(address%16);
      expect(fast).toHaveLength(2);
      expect(fast[1].stage).toBe('hit');
    }
  }
  for(const n of [-1,0.5,NaN,256]) expect(()=>nestedTrace('P',n,true)).toThrow();
});
test('варианты пересечений границы и преобразования страницы согласованы с моделью',()=>{
  function items(id:string){return virtualTasks.find(t=>t.id===id)!.variants;}
  expect(items('guest-actor').map(p=>p.answer)).toEqual(['Приложение гостя','Ядро гостя','Ядро гостя','KVM','Модель устройства','KVM']);
  expect(items('vm-boundaries').map(p=>p.answer)).toEqual(['3 1 1','6 2 0','1 0 0','6 3 2','6 1 0','6 4 3']);
  for(const p of items('nested-frames')){
    const address=Number(p.question.match(/Адрес (\d+)/)![1]);
    const end=nestedTrace('P',address,false).at(-1)!;
    expect(p.answer).toBe(end.gpa+' '+end.hpa);
  }
  for(const p of items('nested-failure')){
    const [,space,address]=p.question.match(/([PQ]), (\d+)/)!;
    const end=nestedTrace(space==='P'?'P':'Q',Number(address),p.question.includes('действительный')).at(-1)!;
    expect(p.answer).toBe(end.stage==='hit'?'Попадание TLB':end.stage==='guest'?'Первый этап':end.hpa===null?'Второй этап':'Оба этапа успешны');
  }
});
test('у одного процесса разные PID, один PID двух соседних пространств означает разные процессы',()=>{
  const results=[0,1,2].map(view=>[0,1,2,3,4].map(target=>visiblePid(view,target)));
  expect(results.map(row=>row.map(s=>s.pid))).toEqual([[81,410,421,510,528],[null,1,7,null,null],[null,null,null,1,7]]);
  expect(results.map(row=>row[0].visible)).toEqual([5,2,2]);
  expect(()=>visiblePid(3,0)).toThrow();
  expect(()=>visiblePid(1,-1)).toThrow();
});

test('квота ограничивает сумму времени, в том числе в неполном последнем интервале',()=>{
  for(const n of [1,2,3]) for(let q=1;q<=12;q++){
    const t=quotaTrace(n,q);
    expect(t).toHaveLength(11);
    for(const s of t){
      expect(s.used).toBe(Math.min(n*s.elapsed,q));
      expect(s.used+s.remaining).toBe(q);
      expect(s.running).toBeLessThanOrEqual(n);
    }
    expect(t.reduce((sum,s)=>sum+s.running,0)).toBe(t.at(-1)?.used);
  }
  expect(()=>quotaTrace(4,4)).toThrow();
  expect(()=>quotaTrace(1,0)).toThrow();
});

test('сверка неизменяемого модуля Wasm с расчётом, отсутствием импорта и ловушкой за границей',()=>{
  for(let n=65528;n<=65536;n++) for(const linked of [true,false]){
    const model=linearRead(n,linked);
    expect(model.inObject).toBe(n===65528);
    expect(model.inMemory).toBe(n<=65532);
    expect(model.status).toBe(!linked?'link':n<=65532?'ok':'trap');
    const actual=runWasm(n,linked);
    expect(actual.status).toBe(model.status);
    expect(actual.value??null).toBe(model.value);
  }
  expect(linearRead(65528,true).value).toBe(0x04030201);
  expect(linearRead(65532,true).value).toBe(0x08070605);
  for(const bad of [65527,65537,NaN,65528.5]){
    expect(()=>linearRead(bad,true)).toThrow();
    expect(()=>runWasm(bad,true)).toThrow();
  }
});
test('варианты PID, расхода квоты, границ и связывания Wasm',()=>{
  function items(id:string){return virtualTasks.find(t=>t.id===id)!.variants;}
  expect(items('pid-alias').map(p=>p.answer)).toEqual(['421','7','нет','528','нет','7']);
  expect(items('pid-scope').map(p=>p.answer)).toEqual(['6 нет','3 нет','1 нет','2 нет','7 нет','3 нет']);
  expect(items('resource-control').map(p=>p.answer)).toEqual(['cpu.max','Пространство PID','memory.high','memory.max','cpu.max','memory.high']);
  for(const p of items('cpu-window')){
    const [,workers,quota]=p.question.match(/Потоков — (\d+).*Бюджет группы (\d+)/)!.map(Number);
    const t=quotaTrace(workers,quota);
    expect(p.answer).toBe(t.filter(s=>s.running).length+' '+t.at(-1)?.remaining);
  }
  expect(items('linear-span').map(p=>p.answer)).toEqual(['да да','нет да','нет нет','нет да','нет нет','нет нет']);
  for(const p of items('import-first')){
    const result=runWasm(Number(p.question.match(/с адреса (\d+)/)![1]),!p.question.includes('отсутствует'));
    expect(p.answer).toBe(result.status==='link'?'импорт 0':result.status==='trap'?'ловушка 0':'успех 1');
  }
});
