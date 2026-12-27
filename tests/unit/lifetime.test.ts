import { expect,test } from 'vitest';
import { allocation } from '../../src/content/exercises/allocation';
import { lifetimeTrace,rightsTrace,type Actor,type Command } from '../../src/simulations/lifetime';

test('объект занимает часть срока хранения, отдельный блок может пережить вызов',()=>{
  for (const early of [false,true]) {
    const trace=lifetimeTrace(early);
    const live=trace.flatMap((s,i)=>s.dynamic==='D'?[i]:[]);
    const allocated=trace.flatMap((s,i)=>s.storage?[i]:[]);
    expect(live).toEqual(early?[3]:[3,4]);
    expect(allocated).toEqual(early?[2,3,4]:[2,3,4,5]);
    expect(trace.slice(1,7).map(s=>s.local)).toEqual(early?['L1','L1','L1','L1','L1','—']:['L1','L1','L1','—','—','—']);
    expect(trace[7].local).toBe('L2');
    expect(trace.slice(0,-1).every(s=>s.global==='S')).toBe(true);
    expect(trace.at(-1)).toMatchObject({global:'—',local:'—',dynamic:'—',storage:false});
  }
});
test('проверяем все 40 переходов, включая потерю полномочий и повтор освобождения',()=>{
  const move:Command={actor:'A',op:'give'};
  const lend=(actor:Actor):Command=>({actor,op:'lend'});
  const release:Command={actor:'A',op:'release'};
  const paths=[[],[move],[lend('A')],[move,lend('B')],[release]];
  for(const path of paths) for(const actor of ['A','B'] as const) for(const op of ['give','release','lend','return'] as const){
    const trace=rightsTrace([...path,{actor,op}]);
    const before=trace.at(-2)!,after=trace.at(-1)!;
    const legal=op==='return'?actor===before.reader:actor===before.owner && !before.reader;
    expect(after.ok).toBe(legal);
    expect(after.owner).toBe(!legal?before.owner:op==='release'?null:op==='give'?(actor==='A'?'B':'A'):before.owner);
    expect(after.reader).toBe(!legal?before.reader:op==='lend'?(actor==='A'?'B':'A'):null);
    expect(trace[0].owner).toBe('A');
  }
  expect(()=>rightsTrace(Array(25).fill(move))).toThrow();
});
test('варианты сверены с историей объектов и правилами доступа',()=>{
  const answers=(id:string)=>allocation.find(t=>t.id===id)!.variants;
  expect(answers('storage-kind').map(p=>p.options?.indexOf(p.answer))).toEqual([1,0,2,1,2]);
  for(const p of answers('live-window')){
    const step=Number(p.question.match(/после шага (\d)/)![1]);
    const row=lifetimeTrace(p.question.includes('На 4 завершили'))[step];
    expect(p.answer).toBe([row.global==='S',row.local==='L1',row.storage,row.dynamic==='D'].map(Number).join(''));
  }
  const ops:Record<string,Command>={a:{actor:'A',op:'give'},b:{actor:'B',op:'give'},l:{actor:'A',op:'lend'},m:{actor:'B',op:'lend'},r:{actor:'B',op:'return'},x:{actor:'A',op:'release'},y:{actor:'B',op:'release'}};
  const replay=(s:string)=>rightsTrace([...s].map(code=>ops[code]));
  for(const [i,s] of ['l','a','lr','ab','am'].entries()){
    const last=replay(s).at(-1)!;
    expect(answers('buffer-owner')[i].answer).toBe(last.owner+(last.reader?' после конца чтения':' сейчас'));
  }
  for(const [i,s] of ['lar','aby','yay','lrx','ayy'].entries()){
    expect(answers('buffer-violation')[i].answer).toBe(String(Math.max(0,replay(s).findIndex(r=>!r.ok))));
  }
});
