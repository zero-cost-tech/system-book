import { atomic } from '../../src/content/exercises/atomic';
import { expect,test } from 'vitest';
import { counterValues,happensBeforeTrace,observationTrace,relaxedPair,publication,storeTraces,casTrace,abaTrace,sharingTrace } from '../../src/simulations/atomic';

test('неделимость слова, независимая видимость флага и неизменность прочитанного',()=>{
  for(const flagFirst of [true,false]) for(const late of [true,false]){
    const t=observationTrace(flagFirst,late);
    expect(t).toHaveLength(8);
    expect(t[2]).toMatchObject({flag:1,data:65280,visibleFlag:0,visibleData:255});
    expect(t[4]).toMatchObject({readFlag:Number(flagFirst),readData:null});
    expect(t[7]).toMatchObject({visibleData:65280,visibleFlag:1,readFlag:Number(flagFirst),readData:flagFirst&&!late?255:65280});
    for(const s of t){
      expect([255,65280]).toContain(s.visibleData);
      expect([null,255,65280]).toContain(s.readData);
    }
  }
});
test('путь от записи требует обеих передач, локальные рёбра не исчезают при разрыве',()=>{
  for(const left of [false,true]) for(const right of [false,true]){
    const t=happensBeforeTrace(left,right);
    expect(t.map(s=>s.reached)).toEqual([true,true,left,left,left&&right,left&&right]);
    expect(t.filter(s=>s.linked)).toHaveLength(4+Number(left)+Number(right));
    expect(t[2].event.endsWith('M')).toBe(left);
    expect(t[4].event.endsWith('N')).toBe(right);
  }
});
test('все пары чтений при порядке изменений 0, 4, 1, 7 и дополнительной синхронизации',()=>{
  expect(counterValues).toEqual([0,4,1,7]);
  for(const linked of [true,false]){
    const matrix=counterValues.map((_,i)=>counterValues.map((_,j)=>Number(relaxedPair(i,j,linked).allowed)).join(''));
    expect(matrix).toEqual(linked?['0011','0011','0011','0001']:['1111','0111','0011','0001']);
  }
  expect(()=>relaxedPair(-1,0,false)).toThrow();
  expect(()=>relaxedPair(0,4,true)).toThrow();
});
test('ответы к целому слову, паре значений, передаче и пределу версий',()=>{
  const answers=(id:string)=>atomic.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('atomic-word')).toEqual(['Нет','Да','Нет','Да','Нет','Да']);
  expect(answers('atomic-pair')).toEqual(['1 00FF','0 FF00','1 5678','0 2222','1 9000','1 4321']);
  const edges=[[1,1],[0,1],[1,0],[0,0],[0,0],[1,0]];
  expect(answers('hb-path')).toEqual(edges.map(([l,r])=>String(happensBeforeTrace(!!l,!!r).filter(s=>s.reached).length)));
  const race='Есть гонка, гарантии нет',safe='Нет гонки, 42 гарантировано',weak='Нет гонки, гарантии нет';
  expect(answers('hb-conflict')).toEqual([race,safe,weak,race,safe,weak]);
  expect(answers('relaxed-order')).toEqual([[1,2],[2,1],[0,3],[3,2],[1,1],[2,0]].map(([i,j])=>relaxedPair(i,j,false).allowed?'Да':'Нет'));
  expect(answers('relaxed-bound')).toEqual(['2 2','3 1','2 2','3 1','2 2','1 3']);
});
test('для публикации важны конкретная запись и оба режима, при нуле чтения данных нет',()=>{
  for(const release of [false,true]) for(const acquire of [false,true]) for(const atomic of [false,true]){
    expect(publication('initial',release,acquire,atomic)).toMatchObject({synchronized:false,read:false,race:false});
    expect(publication('other',release,acquire,atomic)).toMatchObject({synchronized:false,read:true,race:!atomic});
    const p=publication('sender',release,acquire,atomic);
    expect(p.synchronized).toBe(release&&acquire);
    expect(p.result).toBe(release&&acquire?'D = 42':atomic?'D = 0 или 42':'Гонка данных');
  }
});
test('два MFENCE исключают 00, один допускает, все чтения берут чужую общую версию',()=>{
  for(const a of [false,true]) for(const b of [false,true]){
    const traces=storeTraces(a,b);
    expect([...traces.keys()].sort()).toEqual(a&&b?['01','10','11']:['00','01','10','11']);
    for(const [pair,t] of traces){
      expect(t).toHaveLength(7+Number(a)+Number(b));
      const last=t.at(-1)!;
      expect(''+last.A.read+last.B.read).toBe(pair);
      for(const actor of ['A','B'] as const){
        expect(last[actor]).toMatchObject({shared:1,pending:false});
        const fence=t.findIndex(s=>s.message.startsWith(actor+' завершил MFENCE'));
        const drain=t.findIndex(s=>s[actor].shared===1);
        const load=t.findIndex(s=>s[actor].read!==null);
        const issue=t.findIndex(s=>s[actor].pending);
        expect(issue).toBeGreaterThan(0);
        expect(issue).toBeLessThan(Math.min(load,drain));
        expect(t[load][actor].read).toBe(t[load][actor==='A'?'B':'A'].shared);
        if(actor==='A'?a:b) expect(drain<fence&&fence<load).toBe(true);
        else expect(fence).toBe(-1);
      }
    }
  }
});
test('источники флага, результаты публикации и порядок чтений в банке',()=>{
  const answers=(id:string)=>atomic.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('publish-link')).toEqual(['Да','Нет','Нет','Нет','Нет','Нет']);
  const runs=[['sender',true,false],['other',true,false],['sender',false,true],['other',true,true],['sender',false,false],['sender',true,true]] as const;
  expect(answers('publish-data')).toEqual(runs.map(([who,acquire,data])=>{
    const p=publication(who,true,acquire,data);
    return p.race?'Гонка данных':p.synchronized?'Только 42':'0 или 42';
  }));
  expect(answers('fence-trace')).toEqual(['00','01','10','11','10','01']);
  const has=(a:boolean,b:boolean)=>storeTraces(a,b).has('00')?'Да':'Нет';
  expect(answers('fence-layer')).toEqual(['Нет',has(true,false),'Да',has(true,true),has(false,false),has(false,true)]);
});
test('CAS обновляет ожидание после отказа, успешная запись старого кандидата теряет изменение B',()=>{
  for(let n=0;n<=4;n++) for(const recompute of [false,true]){
    const t=casTrace(n,recompute);
    expect(t.at(-1)).toMatchObject({attempts:n?2:1,success:true,expected:5+n,shared:7+(recompute?n:0)});
    if(n){
      expect(t[2]).toMatchObject({success:false,shared:n+5,expected:n+5,desired:7});
      expect(t[3].shared).toBe(n+5);
    }
  }
  expect(()=>casTrace(-1,true)).toThrow();
});
test('метка обнаруживает замену только до повтора всей сравниваемой пары',()=>{
  for(const n of [0,2,4]) for(const bits of [0,1,2]){
    const t=abaTrace(n,bits);
    const accepted=n===0||bits<2||n===4;
    expect(t[n]).toMatchObject({instance:n,id:7,tag:accepted?0:2});
    expect(t.at(-1)).toMatchObject({accepted,id:accepted?0:7,instance:n});
    for(let i=1;i<=n;i++) expect(t[i].id).not.toBe(t[i-1].id);
  }
  expect(()=>abaTrace(1,0)).toThrow();
});
test('право на строку меняется только при смене её писателя, значения полей различаются при совпадении адресов',()=>{
  for(let offset=0;offset<=28;offset+=4) for(const alternate of [true,false]){
    const t=sharingTrace(offset,alternate);
    expect(t).toHaveLength(9);
    expect(t.at(-1)).toMatchObject({transfers:offset<16?(alternate?7:1):0,firsts:offset<16?1:2});
    expect(t.at(-1)!.cells[0]).toBe(offset?4:8);
    expect(t.at(-1)!.cells[offset/4]).toBe(offset?4:8);
    for(const [i,s] of t.entries()){
      expect(s.cells.reduce((a,b)=>a+b,0)).toBe(i);
      if(s.line!==null) expect(s.owners[s.line]).toBe(s.writer);
    }
  }
  expect(()=>sharingTrace(15,true)).toThrow();
});
test('ответы к повторам, смене экземпляров и четырёхбайтовым полям',()=>{
  const answers=(id:string)=>atomic.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('cas-compare')).toEqual(['да 7 5','нет 6 6','нет 8 8','да 1 0','да 9 9','нет 3 3']);
  expect(answers('cas-retry')).toEqual([[1,1],[3,0],[4,1],[2,0],[0,1],[3,1]].map(([n,update])=>{
    const s=casTrace(n,!!update).at(-1)!;
    return [s.attempts,s.shared,s.shared===7+n?'да':'нет'].join(' ');
  }));
  expect(answers('aba-tag')).toEqual(['7 0','7 2','7 0','7 0','7 2','7 4']);
  expect(answers('aba-identity')).toEqual([[2,0],[4,2],[2,2],[0,0],[0,1],[2,1]].map(([n,bits])=>{
    const s=abaTrace(n,bits).at(-1)!;
    return !s.accepted?'Отказ':s.instance?'Отмена чужой заявки':'Отмена исходной заявки';
  }));
  expect(answers('sharing-lines')).toEqual(['0 0 да','0 1 нет','0 0 да','1 1 да','0 1 нет','0 1 нет']);
  expect(answers('sharing-rights')).toEqual([[4,1],[16,1],[12,0],[0,1],[28,0],[8,1]].map(([offset,alt])=>{
    const s=sharingTrace(offset,!!alt).at(-1)!;
    return [s.transfers,s.cells[0]].join(' ');
  }));
});
