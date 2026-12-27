import {split} from '../../src/simulations/paging';
import {securityTasks} from '../../src/content/exercises/security';
import {expect,test} from 'vitest';
import {grants,workRights,protectionTrial,packetTrace,objectAccess,importDecision} from '../../src/simulations/security';

test('независимость допуска отправителя и правдоподобности показания',()=>{
  for(const channel of [false,true]) for(const identity of ['unknown','reader','station'] as const){
    for(const n of [0,74,100,101,255]){
      const decision=importDecision(channel,identity,n);
      expect(decision.accepted).toBe(channel&&identity==='station'&&n<=100);
      expect(decision.steps.length).toBe(!channel?1:identity==='unknown'?2:identity==='reader'?3:4);
      expect(decision.steps.at(-1)?.ok).toBe(decision.accepted);
    }
  }
  for(const bad of [256,-1,1.5,NaN]) expect(()=>importDecision(true,'station',bad)).toThrow();
});

test('проверяем каждую длину и каждое значение байта счётчика до доступа к парам',()=>{
  for(let count=0;count<=255;count++){
    const buffer=Uint8Array.of(1,count,1,0,2,100,3,33,4,50,5,50);
    for(let n=0;n<=buffer.length;n++){
      const trace=packetTrace(buffer.subarray(0,n));
      const last=trace.at(-1)!;
      const valid=count>=1&&count<=4&&n===2+count*2;
      expect(last.published).toBe(valid?count:0);
      expect(last.ok).toBe(valid);
      expect(last.read).toBe(valid?n:n>=2?2:0);
      expect(trace.slice(0,-1).every(s=>s.published===0&&s.ok)).toBe(true);
    }
  }
});

test('каждый байт показания, версия, номер, повтор и отсутствие частичной публикации',()=>{
  for(let n=0;n<256;n++){
    expect(packetTrace(Uint8Array.of(1,1,2,n)).at(-1)?.ok).toBe(n<=100);
    expect(packetTrace(Uint8Array.of(1,1,n,0)).at(-1)?.ok).toBe(n>=1&&n<=4);
    expect(packetTrace(Uint8Array.of(n,1,1,100)).at(-1)?.ok).toBe(n===1);
  }
  for(const second of [[1,50],[2,150],[0,20]]){
    const trace=packetTrace(Uint8Array.of(1,2,1,20,...second));
    expect(trace.at(-1)).toMatchObject({stage:'Пара 2',ok:false,published:0});
    expect(trace.every(s=>!s.published)).toBe(true);
  }
});

test('границы живого массива и доступной страницы различаются',()=>{
  for(let i=0;i<=8;i++) for(const live of [true,false]){
    expect(objectAccess(i,live)).toEqual({mapped:i<8,inside:i<4,value:live?[28,47,63,91][i]:undefined});
  }
  for(const bad of [-1,0.5,9,Infinity]) expect(()=>objectAccess(bad,true)).toThrow();
});
test('все решения по полномочиям и приёмке, адресам и гарантиям интерфейсов',()=>{
  const answers=(i:number)=>securityTasks[i].variants.map(v=>v.answer);
  const boundary='При поступлении данных со станции';
  expect(answers(0)).toEqual(['Целостность','Доступность','Конфиденциальность',boundary,boundary,'Целостность']);
  expect(answers(1)).toEqual(['1','2','3','4','0','1']);
  expect(answers(2)).toEqual(['1 4','1 6','3 8','4 10','3 10','0 6']);
  for(const item of securityTasks[3].variants){
    const bytes=Uint8Array.from(item.question.split(' — ')[1].split('.')[0].split(' ').map(Number));
    const last=packetTrace(bytes).at(-1)!;
    expect(item.answer).toBe(last.ok?'Принять':last.stage.split(' ')[0]);
  }
  expect(answers(4)).toEqual(['да да','да нет','да нет','нет нет','да нет','да нет']);
  const undef='Стандарт C не определяет поведение',none='Возвращается отсутствие значения';
  const success='Получен элемент или ссылка на него';
  expect(answers(5)).toEqual([undef,none,success,success,undef,none]);
});
test('единственный минимальный набор для каждого способа доступа к пакету',()=>{
  for(const byName of [true,false]){
    let minima=0;
    for(let i=0;i<32;i++){
      const subset=grants.filter((_,k)=>i&(1<<k));
      const r=workRights(byName,subset);
      const required=byName?7:3;
      expect(r.possible).toBe((i&required)===required);
      expect(r.missing.length).toBe((byName?3:2)-subset.length+r.extra.length);
      expect(r.extra).toEqual(subset.filter(g=>g==='network'||g==='revise'||!byName&&g==='search'));
      if(r.possible&&!r.extra.length) minima++;
    }
    expect(minima).toBe(1);
  }
});

test('расположение, исполнение, ограничение прав и проверка показания независимы',()=>{
  for(const [run,address] of [35,99,67].entries()) for(const dep of [true,false]){
    for(const policy of ['initial','limited','strict'] as const) for(const n of [100,101]){
      const result=protectionTrial(run,dep,policy,n);
      expect(result.address).toBe(address);
      expect(split(result.address)).toMatchObject({page:result.dataPage,offset:3});
      expect(result.executable).toBe(!dep);
      expect(result.inputOk).toBe(n===100);
      expect(result.written).toBe(n===100&&policy!=='strict');
      expect(result.allowed.includes('network')).toBe(policy==='initial');
      expect(result.rights.missing).toEqual(policy==='strict'?['append']:[]);
    }
  }
  expect(()=>protectionTrial(3,true,'limited',0)).toThrow();
});
test('сверка разности множеств, минимальных полномочий, адресов и независимых слоёв',()=>{
  const answers=(i:number)=>securityTasks[i].variants.map(v=>v.answer);
  expect(answers(6)).toEqual(['0 1','0 0','0 0','2 1','1 2','0 2']);
  expect(answers(7)).toEqual(['RA','RS','RAS','R','A','RN']);
  expect(answers(8)).toEqual(['35 35','99 99','67 67','112 112','63 63','87 87']);
  expect(answers(9)).toEqual(['нет да да','нет да нет','да нет нет','да да нет','нет нет нет','да да да']);
});
