import { expect,test } from 'vitest';
import { allocation } from '../../src/content/exercises/allocation';
import { markTrace,referenceTrace } from '../../src/simulations/references';

test('границы всего чтения, последнее действительное состояние и отдельная причина ошибки',()=>{
  for(let offset=0;offset<=4;offset++) for(const width of [1,2]){
    const last=referenceTrace('range',offset,width).at(-1)!;
    expect(last.problem).toBe(offset+width>4?'range':null);
    expect(last.live).toBe(last.problem?'A':'—');
  }
  expect(referenceTrace('lost',0,1).at(-1)).toMatchObject({problem:'lost',live:'A',owner:'—',saved:'—'});
  expect(referenceTrace('twice',0,1).at(-1)).toMatchObject({problem:'twice',live:'—',saved:'A'});
  expect(referenceTrace('stale',0,1).at(-1)).toMatchObject({problem:'stale',live:'B',owner:'B',saved:'A'});
  expect(()=>referenceTrace('range',5,1)).toThrow();
  expect(()=>referenceTrace('range',0,3)).toThrow();
});
test('достижимость при всех сочетаниях корней и моста, ни один цикл не сканируется дважды',()=>{
  for(const a of [true,false]) for(const c of [true,false]) for(const link of [true,false]){
    const trace=markTrace(a,c,link);
    const last=trace.at(-1)!;
    const cycle=c||a&&link;
    const kept=[...a?['A','B','D']:[],...cycle?['C','E']:[]].sort();
    expect(last.marked.slice().sort()).toEqual(kept);
    expect(trace.flatMap(s=>s.active?[s.active]:[]).sort()).toEqual(kept);
    expect(last.removed).toHaveLength(5-kept.length);
    expect(last.edges).toBe((a?2+Number(link):0)+(cycle?2:0));
    expect(trace.slice(0,-1).every(row=>!row.removed.length)).toBe(true);
    expect(trace[0].marked).toEqual([]);
  }
});
test('ключи по памяти и обходу',()=>{
  const questions=(id:string)=>allocation.find(t=>t.id===id)!.variants;
  expect(questions('first-invalid').map(p=>p.answer)).toEqual(['3','1','2','0','3']);
  for(const [i,mode] of (['lost','stale','range','twice','stale'] as const).entries()){
    const p=questions('reference-kind')[i];
    const end=referenceTrace(mode,3,2).at(-1)!;
    expect(p.options?.indexOf(p.answer)).toBe(['lost','stale','range','twice'].indexOf(end.problem??''));
  }
  for(const id of ['reachable-count','scan-cost']) for(const p of questions(id)){
    const roots=p.question.match(/корней — ([^.]+)/)![1];
    const last=markTrace(roots.includes('A'),roots.includes('C'),p.question.includes('B → C')).at(-1)!;
    expect(p.answer).toBe(id==='reachable-count'?String(last.marked.length):[last.edges,last.removed.length].join(' '));
  }
});
