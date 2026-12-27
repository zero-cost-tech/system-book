import { sync } from '../../src/content/exercises/sync';
import { expect,test } from 'vitest';
import { mutexTrace,rwTrace,semaphoreTrace,conditionTrace,barrierTrace,lockTrace,progressTrace,inversionTrace } from '../../src/simulations/sync';

test('перенос виден целиком только при защите составной операции',()=>{
  for(let n=1;n<=6;n++) for(const split of [true,false]){
    const t=mutexTrace(n,split);
    expect(t.at(-1)).toMatchObject({free:6-n,used:2+n,owner:null,observed:split?8-n:8});
    expect(t.some(s=>s.waiting)).toBe(!split);
    if(!split) for(const s of t) if(s.owner!=='A')expect(s.free+s.used).toBe(8);
    expect(t.find(s=>s.observed!==null)?.owner).toBe('B');
  }
  expect(()=>mutexTrace(7,true)).toThrow();
});
test('потеря или повтор разрешения меняют допуск ровно на один, очередь сохраняет порядок',()=>{
  for(let n=1;n<=3;n++) for(const mode of ['once','lost','twice'] as const){
    const t=semaphoreTrace(n,mode);
    const active=n+(mode==='once'?0:mode==='lost'?-1:1);
    expect(t[4].inside.join('')).toBe('ABCD'.slice(0,n));
    expect(t.at(-1)!.inside.join('')).toBe('BCDE'.slice(0,active));
    expect(t.at(-1)!.waiting.join('')).toBe('BCDE'.slice(active));
    for(const s of t){
      expect(s.free).toBeGreaterThanOrEqual(0);
      if(mode==='once') expect(s.free+s.inside.length).toBe(n);
      expect(s.waiting.length*s.free).toBe(0);
    }
  }
  expect(()=>semaphoreTrace(0,'once')).toThrow();
});
test('поздние читатели не совместимы с активным писателем, обгон задерживает захват',()=>{
  for(let n=1;n<=3;n++) for(const bypass of [true,false]){
    const t=rwTrace(n,bypass);
    for(const s of t) if(s.writer)expect(s.readers).toHaveLength(0);
    expect(t[2+n].queue.join('')).toBe(bypass?'W':'WBCD'.slice(0,n+1));
    expect(t.findIndex(s=>s.writer)).toBe(4+n+(bypass?n:0));
    expect(t.at(-1)).toMatchObject({readers:[],queue:[],writer:false});
    expect(t.filter(s=>s.writer)).toHaveLength(1);
  }
  expect(()=>rwTrace(4,true)).toThrow();
});
test('ключи трёх схем защиты и допуска',()=>{
  const answers=(id:string)=>sync.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('mutex-gap')).toEqual([2,1,6,3,4,5].map(amount=>{
    const s=mutexTrace(amount,true).at(-1)!;
    return [s.observed,s.free+s.used].join(' ');
  }));
  const cases=[[2,'new','new'],[2,'old','new'],[3,'new','old'],[4,'new','old'],[6,'old','new'],[1,'new','new']] as const;
  expect(answers('mutex-snapshot')).toEqual(cases.map(([n,x,y])=>{
    const t=mutexTrace(n,false);
    const total=t[x==='old'?0:t.length-1].free+t[y==='old'?0:t.length-1].used;
    return [total,total===8?'да':'нет'].join(' ');
  }));
  expect(answers('sem-count')).toEqual([[2,4],[1,3],[3,2],[3,3],[1,4],[2,1]].map(([slots,n])=>{
    const s=semaphoreTrace(slots,'once')[n];
    return [s.free,s.waiting.length].join(' ');
  }));
  const modes=['lost','once','twice'] as const;
  expect(answers('sem-leak')).toEqual([[2,0],[1,2],[3,1],[3,2],[1,0],[2,1]].map(([slots,posts])=>{
    const s=semaphoreTrace(slots,modes[posts]).at(-1)!;
    return [s.inside.length,s.waiting.length].join(' ');
  }));
  expect(answers('rw-set')).toEqual(['Да','Нет','Нет','Да','Да','Нет']);
  expect(answers('rw-admission')).toEqual([[2,0],[2,1],[3,1],[1,0],[1,1],[3,0]].map(([n,bypass])=>{
    const t=rwTrace(n,!!bypass);
    return [t[3+n].readers.length,t[4+n].writer?'да':'нет'].join(' ');
  }));
});
test('проверка после возврата нужна при опережении и ложном пробуждении, ранняя публикация не теряет данные',()=>{
  for(const mode of ['early','normal','spurious','overtake'] as const) for(const loop of [true,false]){
    const t=conditionTrace(mode,loop);
    const success=mode==='early'||mode==='normal';
    expect(t.at(-1)).toMatchObject({
      consumer:success?'done':loop?'waiting':'invalid',
      checks:loop && mode!=='early'?2:1,items:0,
      received:success?'A':mode==='spurious'?null:'B',
    });
    for(const s of t){
      if(s.consumer==='waiting') expect(s.owner).not.toBe('A');
      if(s.consumer==='inside'||s.consumer==='invalid') expect(s.owner).toBe('A');
      if(s.received)expect(s.items).toBe(0);
    }
    if(mode==='normal'||mode==='overtake') expect(t.some(s=>s.owner==='P' && s.consumer==='awake')).toBe(true);
    if(mode==='early') expect(t.some(s=>s.consumer==='waiting')).toBe(false);
  }
});
test('два поколения барьера на одной границе, повторный счёт и недостающий участник',()=>{
  for(let n=1;n<=4;n++) for(const missing of [true,false]){
    const t=barrierTrace(n,missing);
    const boundary=Math.max(2,n);
    expect(t[boundary]).toMatchObject({time:boundary,arrived:3,passed:true,phase:1});
    expect(t[boundary+1]).toMatchObject({time:boundary,arrived:0,passed:false,phase:2});
    expect(t.at(-1)).toMatchObject({time:boundary+3,passed:!missing,stuck:missing,arrived:missing?2:3});
    for(const s of t) if(s.passed) expect(s.left).toEqual([0,0,0]);
  }
  expect(()=>barrierTrace(0,false)).toThrow();
});
test('ответы о пробуждениях, простое и смене фаз',()=>{
  const answers=(id:string)=>sync.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('condition-loop')).toEqual(['1 взять','0 ждать','1 взять','0 ждать','0 ждать','2 взять']);
  const runs=[['early',true],['overtake',false],['spurious',true],['normal',true],['overtake',true],['spurious',false]] as const;
  expect(answers('condition-wake')).toEqual(runs.map(([mode,loop])=>{
    const s=conditionTrace(mode,loop).at(-1)!;
    return s.checks+' '+(s.consumer==='invalid'?'Ошибка':s.consumer==='done'?'Взять':'Ждать');
  }));
  expect(answers('barrier-idle')).toEqual(['3 2','2 1','4 3','4 0','3 0','5 3']);
  expect(answers('barrier-phase')).toEqual([[4,0],[2,1],[1,0],[3,1],[3,0],[4,1]].map(([c,missing])=>{
    const t=barrierTrace(c,!!missing);
    return t.find(s=>s.passed)!.time+' '+(t.at(-1)!.passed?t.at(-1)!.time:'нет');
  }));
});
test('порядок захвата исключает обратное ребро при обоих первых участниках',()=>{
  for(const first of ['A','B'] as const){
    const cycle=lockTrace(false,first);
    expect(cycle.findIndex(s=>s.cycle)).toBe(4);
    expect(cycle[4]).toMatchObject({owners:{X:'A',Y:'B'},wants:{A:'Y',B:'X'},completed:0});
    const ordered=lockTrace(true,first);
    for(const s of ordered){
      expect(s.cycle).toBe(false);
      if(s.owners.Y) expect(s.owners.X).toBe(s.owners.Y);
    }
    expect(ordered[2].owners.X).toBe(first);
    expect(ordered[4]).toMatchObject({a:null,b:null,completed:1});
    expect(ordered.at(-1)).toMatchObject({completed:2,owners:{X:null,Y:null},wants:{A:null,B:null}});
  }
});
test('число действий, общий и индивидуальный прогресс различаются',()=>{
  for(let n=1;n<=6;n++){
    expect(progressTrace('blocked',n,false).at(-1)).toMatchObject({steps:0,target:0,others:0});
    expect(progressTrace('retry',n,false).at(-1)).toMatchObject({steps:6*n,target:0,others:0});
    expect(progressTrace('bypass',n,false).at(-1)).toMatchObject({steps:2*n,target:0,others:n});
    expect(progressTrace('retry',n,true).at(-1)).toMatchObject({steps:6*n-3,target:1,others:0});
    expect(progressTrace('bypass',n,true).at(-1)).toMatchObject({steps:2*n+1,target:1,others:n});
  }
  expect(()=>progressTrace('retry',0,false)).toThrow();
});
test('наследование сокращает ожидание H на работу M и заканчивается с освобождением',()=>{
  for(let l=1;l<=3;l++) for(let m=0;m<=5;m++) for(const pi of [false,true]){
    const t=inversionTrace(m,pi,l);
    const wait=l+(pi?0:m);
    expect(t).toHaveLength(l+m+2);
    expect(t.findIndex(s=>s.owner==='H')).toBe(wait);
    expect(t.findIndex(s=>s.ran==='H')).toBe(wait+1);
    expect(t.map(s=>s.ran).join('')).toBe(pi?'L'.repeat(l)+'H'+'M'.repeat(m):'M'.repeat(m)+'L'.repeat(l)+'H');
    for(const s of t) expect(s.boosted).toBe(pi&&s.owner==='L');
    expect(t.at(-1)).toMatchObject({l:0,m:0,h:0,wait,owner:null});
  }
  expect(()=>inversionTrace(6,false)).toThrow();
});
test('ответы к графам, прогрессу и задержкам',()=>{
  const answers=(id:string)=>sync.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('lock-cycle')).toEqual(['AB','нет','ABC','нет','AC','BC']);
  expect(answers('lock-rank')).toEqual(['XYZ','ZYX','XZY','YXZ','ZXY','YZX'].map(order=>
    '3 '+['Z','X','Y'].map(drop=>order.replace(drop,'')).join(' ')));
  expect(answers('round-count')).toEqual([[3,0],[4,1],[1,1],[5,0],[6,1],[2,0]].map(([n,b])=>{
    const t=progressTrace(b?'bypass':'retry',n,false).at(-1)!;
    return [t.steps,t.target+t.others].join(' ');
  }));
  expect(answers('progress-cause')).toEqual(['Активная блокировка','Взаимная блокировка','Голодание отдельного участника','Недостаточно данных','Голодание отдельного участника','Активная блокировка']);
  expect(answers('priority-wait')).toEqual([[2,3],[1,5],[3,0],[2,1],[3,4],[1,2]].map(([l,m])=>
    [false,true].map(pi=>inversionTrace(m,pi,l).at(-1)!.wait).join(' ')));
  expect(answers('priority-finish')).toEqual([[3,1,3],[4,0,4],[1,0,4],[5,1,2],[0,0,3],[2,1,5]].map(([m,pi,limit])=>{
    const t=inversionTrace(m,!!pi);
    const h=t.findIndex(s=>!s.h);
    return [h,t.length-1,h<=limit?'да':'нет'].join(' ');
  }));
});
