import {diagnostics} from '../../src/content/exercises/diagnostics';
import {expect,test} from 'vitest';
import {sampleStacks,callEvents,diagnosticTrace,checkers,requestSignals,requestIds,failureDump,listProgram,listTrace,reproduce} from '../../src/simulations/diagnostics';

test('проверяем все 64 подмножества операций с дефектом и без него',()=>{
  for(let mask=0;mask<64;mask++){
    const keep=listProgram.map((_,i)=>Boolean(mask&(1<<i)));
    const [a,early,b,clear,c,check]=keep;
    const stale=Number(a)*2+Number(b)*3;
    const fails=check&&clear&&stale>0;
    const sum=(clear?0:stale)+Number(c)*4;
    for(const fixed of [false,true]){
      const test=reproduce(keep,fixed);
      expect(test.tested).toBe(check);
      expect(test.frame.failed).toBe(!fixed&&fails);
      expect(test.minimal).toBe(!fixed&&fails&&!early&&!c&&a!==b);
      expect(test.frame.sum).toBe(sum);
      expect(test.frame.saved).toBe(fixed?sum:stale+Number(c)*4);
    }
  }
  expect(()=>reproduce([],false)).toThrow();
});

test('первая порча перед четвёртой командой ещё не видна, отказ останавливает интерпретатор',()=>{
  const trace=listTrace(listProgram);
  expect(trace.map(f=>[f.saved,f.sum])).toEqual([[0,0],[2,2],[2,2],[5,5],[5,0],[9,4],[9,4]]);
  expect(trace.findIndex(f=>f.failed)).toBe(6);
  expect(trace[3].items).toEqual([2,3]);
  expect(listTrace([...listProgram,9])).toEqual(trace);
  expect(listTrace([0,'clear','check']).at(-1)?.failed).toBe(false);
  for(const invalid of [[-1],[0.2],[10],Array(13).fill(0)]) expect(()=>listTrace(invalid)).toThrow();
});

test('в снимке адрес места вызова отличается от адреса продолжения, лишних кадров нет',()=>{
  for(const partial of [false,true]) for(const file of ['A','B',null] as const){
    const dump=failureDump(file,partial);
    expect(dump).toMatchObject({build:'A',items:[4],saved:9,sum:4});
    const rows=dump.frames.map(f=>[f.word,f.address,f.name]);
    expect(rows).toEqual([[208,208,'check'],[124,120,'apply'],[44,40,'run']]
      .slice(0,partial?2:3).map(([v,a,name])=>[v,a,file==='A'?name:undefined]));
  }
});
test('все варианты сокращения, останова и стека сверены с переходами и известными вызовами',()=>{
  const answers=(i:number)=>diagnostics[i].variants.map(v=>v.answer);
  const sets=['346','246','1346','35','456','1456'];
  expect(answers(0)).toEqual(sets.map(ids=>{
    const run=reproduce(listProgram.map((_,i)=>ids.includes(String(i+1))),false);
    return !run.tested?'Нет результата':run.frame.failed?'Сбой':'Совпадение';
  }));
  for(const [i,n] of [2,7,5,9,1,6].entries()){
    const item=diagnostics[1].variants[i];
    const minimal=item.options!.filter(option=>{
      const ops=option.split(' ').map(s=>s==='П'?'check':s==='С'?'clear':Number(s));
      return listTrace(ops).at(-1)?.failed && ops.every((_,j)=>!listTrace(ops.filter((_,k)=>k!==j)).at(-1)?.failed);
    });
    expect(minimal).toEqual(['+'+n+' С П']);
    expect(item.answer).toBe(minimal[0]);
  }
  expect(answers(2)).toEqual(['2 3','2 7','2 5','2 0','2 8','2 9']);
  expect(answers(3)).toEqual([[2,0],[0,3],[0,0,4],[1,1,2],[0,2,7],[0,0,0,6]].map(values=>{
    const trace=listTrace([...values.flatMap(n=>[n,'clear'] as const),'check']);
    return trace.findIndex(s=>s.saved!==s.sum)+' '+trace.findIndex(s=>s.failed);
  }));
  expect(answers(4)).toEqual(['208 120','120 40','96 64','80 160','64 124','52 32']);
  expect(answers(5)).toEqual(['Нужен файл этой сборки','apply','Данных недостаточно','run','Данных недостаточно','Нужен файл этой сборки']);
});
test('четыре вида событий и три проверки, нарушение протокола не является гонкой данных',()=>{
  const flags={memory:'ASan',race:'TSan',overflow:'UBSan',tickets:'protocol'};
  for(const kind of ['memory','race','overflow','tickets'] as const){
    for(const checker of checkers) for(const fixed of [true,false]){
      const trace=diagnosticTrace(kind,checker,fixed);
      expect(trace.filter(f=>f.violation)).toHaveLength(fixed?0:1);
      expect(trace.at(-1)?.violation).toBe(fixed?null:flags[kind]);
      expect(trace.filter(f=>f.report)).toHaveLength(!fixed&&flags[kind]===checker?1:0);
    }
  }
  expect(diagnosticTrace('memory','ASan',false).map(s=>s.action)).toEqual([
    'Начало','Выделить A','Скопировать p','Освободить A','Прочитать по q']);
  expect(diagnosticTrace('race','TSan',false)[3].action).toBe('B берёт X');
  expect(diagnosticTrace('race','TSan',true)[3].action).toBe('B берёт M');
  expect(diagnosticTrace('tickets','TSan',false).at(-1)?.detail).toContain('второе разрешение');
});

test('пропуск интервала не изменяет метрические данные и журнал, перекрытия считаются единожды',()=>{
  for(const [i,id] of requestIds.entries()){
    const full=requestSignals(id,false);
    const lost=requestSignals(id,true);
    for(const result of [full,lost]){
      expect(result).toMatchObject({count:3,errors:1,p50:8});
      const [a,b]=result.logs.filter(row=>row.id===id);
      expect(b.time-a.time).toBe(result.duration);
      expect(b.message).toBe(id==='C'?'Отказ':'Готово');
      expect(result.logs.map(l=>l.time)).toEqual([0,2,4,6,10,12]);
    }
    expect(full.overlap).toBe([2,0,3][i]);
    expect(full.covered).toBe([7,3,5][i]);
    const covered=new Set(full.spans.slice(1).flatMap(s=>Array.from({length:s.end-s.start},(_,n)=>n+s.start)));
    expect(full.covered).toBe(covered.size);
    expect(lost.spans).toEqual(full.spans.slice(0,2));
    expect(lost).toMatchObject({covered:null,overlap:null,logs:full.logs});
  }
});
test('границы наблюдения, место диагностики и покрытие временной шкалы во всех заданиях',()=>{
  const answers=(i:number)=>diagnostics[i].variants.map(v=>v.answer);
  expect(answers(6)).toEqual(['ASan','TSan','UBSan','Прикладная проверка','TSan','Прикладная проверка']);
  expect(answers(7)).toEqual(['4 5','3 6','5 7','3 4','6 9','4 8']);
  const scans=[[1,6,4,8],[2,4,4,5],[5,9,6,10],[0,3,7,9],[3,9,5,6],[1,7,1,7]];
  expect(answers(8)).toEqual(scans.map(([a,b,c,d])=>{
    let both=0,either=0;
    for(let i=0;i<10;i++){
      const left=i>=a&&i<b,right=i>=c&&i<d;
      if(left&&right) both++;
      if(left||right) either++;
    }
    return both+' '+either;
  }));
  expect(answers(9)).toEqual(['Метрики','Журнал','Трасса','Данных недостаточно','Данных недостаточно','Трасса']);
});
test('события двух потоков, пустой конец и отсутствие связи с журналом',()=>{
  for(const limit of [1,2,3,4]) for(const empty of [true,false]){
    const withIds=callEvents(limit,empty,true);
    const bare=callEvents(limit,empty,false);
    const last=withIds.at(-1)!;
    expect(last).toMatchObject({result:'0',calls:2+(empty?0:Math.ceil(3/limit)),bytes:empty?0:3});
    expect(withIds[1]).toMatchObject({request:'A',tid:7,fd:3,result:'EAGAIN'});
    expect(withIds[2]).toMatchObject({request:'B',tid:8,fd:4,result:'1',bytes:0,calls:1});
    for(const [i,row] of withIds.entries()){
      expect(row.attributed).toBe(row.bytes);
      expect(bare[i]).toEqual({...row,request:null,attributed:null});
    }
  }
  expect(callEvents(2,false,true).map(f=>f.result)).toEqual(['—','EAGAIN','1','2','1','0']);
});

test('ширины по префиксам стеков, собственные отсчёты и смещение редкой выборки',()=>{
  for(const shorter of [false,true]) for(const period of [1,2,4]){
    for(let phase=0;phase<period;phase++){
      const p=sampleStacks(period,phase,shorter);
      const n=p.samples.length;
      expect(n).toBe(Math.ceil(((shorter?14:16)-phase)/period));
      expect(p.bars.reduce((sum,b)=>sum+b.self,0)).toBe(n);
      expect(p.elapsed).toBe(shorter?22:24);
      for(const b of p.bars){
        const children=p.bars.filter(c=>c.path.slice(0,-1)===b.path);
        expect(b.total).toBe(b.self+children.reduce((sum,c)=>sum+c.total,0));
        expect(b.offset+b.total).toBeLessThanOrEqual(n);
        for(const c of children){
          expect(c.offset).toBeGreaterThanOrEqual(b.offset);
          expect(c.offset+c.total).toBeLessThanOrEqual(b.offset+b.total);
        }
      }
    }
  }
  expect(sampleStacks(1,0,false).bars.map(b=>[b.total,b.self])).toEqual([[16,2],[8,4],[4,4],[6,4],[2,2]]);
  expect(sampleStacks(1,0,true).bars.map(b=>b.total)).toEqual([14,6,4,6,2]);
  expect([0,1].map(p=>sampleStacks(2,p,false).bars[1].total)).toEqual([8,0]);
  for(const [s,p] of [[0,0],[3,0],[2,2],[1,0.5],[4,-1]]) expect(()=>sampleStacks(s,p,false)).toThrow();
});
test('варианты с фильтрацией возвратов, ограничениями данных и ценой собственных выборок',()=>{
  const keys=(i:number)=>diagnostics[i].variants.map(v=>v.answer);
  expect(keys(10)).toEqual(['4 3','4 2','4 5','3 4','4 4','4 4']);
  expect(keys(11)).toEqual(['Поступил конец без данных','Неизвестна привязка к запросу','Конец ещё не подтверждён',
    'Конец ещё не подтверждён','Неизвестен порядок возвратов','Поступил конец без данных']);
  expect(keys(12)).toEqual(['8 4','6 2','2 0','3 3','6 4','2 1']);
  const full=sampleStacks(1,0,true);
  expect(keys(13)).toEqual([full.ticks.length+' '+full.elapsed,'10 16','7 12','16 16','16 20','14 17']);
});
