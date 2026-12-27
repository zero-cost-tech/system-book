import { expect,test } from 'vitest';
import { paging } from '../../src/content/exercises/paging';
import { split,tlbTrace,walk,type Request } from '../../src/simulations/paging';

test('все адреса в двух картах, включая кадр ноль и два вида пропусков',()=>{
  const direct={
    P:[6,2,0,null,4,null,1,null,null,null,null,null,null,7,null,3],
    Q:[3,5,7,null,null,null,null,null,2,null,4,0,null,null,null,null],
  };
  for (const space of ['P','Q'] as const) {
    for(let address=0;address<256;address++) {
      const row=walk(space,address);
      expect(row.root*64+row.leaf*16+row.offset).toBe(address);
      const frame=direct[space][address>>4];
      expect(row.physical).toBe(frame===null?null:(frame<<4)+(address&15));
      expect(row.reads).toBe((space==='P'?row.root===2:row.root%2===1)?1:2);
    }
  }
  for(const value of [-1,0.5,NaN,256]) expect(()=>split(value)).toThrow(RangeError);
});
test('TLB учитывает пространство, сдвиг внутри страницы, очистку и отсутствие перевода',()=>{
  const requests:Request[]=[['P',31],['P',16],['Q',16],['P',16],['P',48],['P',128],['P',17]];
  const tagged=tlbTrace(requests,false),cleared=tlbTrace(requests,true);
  for (const trace of [tagged,cleared]) {
    expect(trace.map(e=>e.physical)).toEqual([47,32,80,32,null,null,33]);
    expect(trace[3].entries).toEqual(trace[6].entries);
    expect(trace[0].entries).toHaveLength(1);
  }
  expect(tagged.map(e=>e.cost)).toEqual([2,0,2,0,2,1,0]);
  expect(cleared.map(e=>e.cost)).toEqual([2,0,2,2,2,1,0]);
  expect(cleared.at(-1)).toMatchObject({hits:2,reads:9});
  expect(()=>tlbTrace([],true)).toThrow();
  expect(()=>tlbTrace(Array<Request>(33).fill(['P',0]),false)).toThrow();
});
test('LRU обновляется при попадании, запроса с отсутствующим переводом в TLB нет',()=>{
  const trace=tlbTrace([0,16,1,32,48,48,32].map(a=>['P',a]),false);
  expect(trace[3].evicted?.page).toBe(1);
  expect(trace.map(e=>e.hit)).toEqual([false,false,true,false,false,false,true]);
  expect(trace.at(-1)?.physical).toBe(0);
  expect(trace[1].entries.map(e=>e.page)).toEqual([1,0]);
});

test('ключи разбиения и переводов сверены с двумя моделями',()=>{
  const answers=(id:string)=>paging.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('split-address')).toEqual(['1 15','2 0','1 7','0 0','7 31','1 1']);
  expect(answers('cross-page')).toEqual(['95 0','44 45','23 8','127 384','0 1']);
  for (const id of ['walk-indices','walk-result','tlb-lookup']) {
    for(const problem of paging.find(t=>t.id===id)!.variants){
      const address=Number(problem.question.match(/адрес(?:у)? (\d+)/i)![1]);
      const row=walk('P',address);
      if(id==='walk-indices') expect(problem.answer).toBe([row.root,row.leaf,row.offset].join(' '));
      if(id==='walk-result') expect(problem.answer).toBe([row.reads,row.physical??'нет'].join(' '));
      if(id==='tlb-lookup'){
        const event=tlbTrace([['P',16],['P',address]],false)[1];
        expect(problem.answer).toBe(event.hit?'Попадание':event.physical===null?'Промах, перевода нет':'Промах, перевод найден');
      }
    }
  }
  for(const problem of paging.find(t=>t.id==='tlb-read-count')!.variants) {
    const requests:Request[]=Array.from(problem.question.matchAll(/([PQ])(\d)/g),m=>[m[1]==='P'?'P':'Q',16*Number(m[2])]);
    const last=tlbTrace(requests,false).at(-1)!;
    expect(problem.answer).toBe([requests.length-last.hits,last.reads].join(' '));
  }
});
