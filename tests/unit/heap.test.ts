import { expect,test } from 'vitest';
import { allocation } from '../../src/content/exercises/allocation';
import { batch,heapTrace,names,type Request } from '../../src/simulations/heap';

test('первый подходящий участок, слияние с двумя соседями, отказ не меняет блоки',()=>{
  const requests:Request[]=[...batch(8).slice(0,4),{id:'A'},{id:'C'},{id:'E',size:12},{id:'B'},{id:'E',size:12},{id:'E'},{id:'D'}];
  const trace=heapTrace(requests);
  expect(trace[6]).toMatchObject({free:16,largest:8});
  expect(trace[7].accepted).toBe(false);
  expect(trace[7].blocks).toEqual(trace[6].blocks);
  expect(trace[8]).toMatchObject({free:24,largest:24});
  expect(trace[9]).toMatchObject({base:0,free:12,largest:12});
  expect(trace.at(-1)?.blocks).toEqual(trace[0].blocks);
  expect(heapTrace([{id:'A',size:3},{id:'B',size:4},{id:'A'},{id:'C',size:7}]).at(-1)?.base).toBe(8);
  expect(heapTrace([{id:'A',size:4},{id:'A',size:4}]).at(-1)?.accepted).toBe(false);
  expect(heapTrace([{id:'A'}]).at(-1)?.accepted).toBe(false);
});
test('пул повторно использует адрес 8, арена удерживает память и может отказать',()=>{
  for(let size=1;size<=8;size++){
    const pool=heapTrace(batch(size),'pool').at(-1)!;
    expect(pool).toMatchObject({base:8,free:0,accepted:true,padding:4*(8-size)});
    const arena=heapTrace(batch(size),'arena').at(-1)!;
    expect(arena).toMatchObject(size<=4?{base:16,accepted:true,free:12,retired:4}:{base:null,accepted:false,free:0,retired:8});
  }
  expect(heapTrace([{id:'A',size:9}],'pool').at(-1)?.accepted).toBe(false);
});
test('метаданные вне управляемой памяти, каждый байт учтён ровно один раз',()=>{
  for(const policy of ['first','arena','pool'] as const){
    for(let n=0;n<64;n++){
      const ops=Array.from({length:24},(_,i)=>{
        const id=names[(n+5*i)%6];
        return ((i+n)%7<3)?{id}:{id,size:(i*11+n)%13+1};
      });
      for(const row of heapTrace(ops,policy)){
        let next=0,payload=0,lastFree=false;
        for(const b of row.blocks){
          if(b.base!==next || b.base%4 || b.length%4 || b.length<1 || b.used>b.length) throw new Error('Граница');
          if(policy==='first' && lastFree && b.label==='free') throw new Error('Не объединены');
          next+=b.length;
          payload+=b.used;
          lastFree=b.label==='free';
        }
        if(next!==32 || payload+row.free+row.padding+row.retired!==32) throw new Error('Баланс');
      }
    }
  }
  for(const size of [0,1.5,33]) expect(()=>heapTrace([{id:'A',size}])).toThrow();
  expect(()=>heapTrace(Array(25).fill({id:'B'}))).toThrow();
});
test('ответы к заданиям совпадают с выдачей участков и балансом модели',()=>{
  const questions=(id:string)=>allocation.find(t=>t.id===id)!.variants;
  for(const p of questions('first-block')){
    const [,a,b]=p.question.match(/A просит (\d+).*B просит (\d+)/)!.map(Number);
    const end=heapTrace([{id:'A',size:a},{id:'B',size:b}]).at(-1)!;
    expect(p.answer).toBe([end.base,end.free].join(' '));
  }
  for(const p of questions('return-neighbours')){
    const [,a,b,d]=p.question.match(/A \((\d+) Б\), B \((\d+) Б\).*D просит (\d+)/)!.map(Number);
    const end=heapTrace([{id:'A',size:a},{id:'B',size:b},{id:'C',size:4},{id:'A'},{id:'B'},{id:'D',size:d}]).at(-1)!;
    expect(p.answer).toBe([end.base,end.largest].join(' '));
  }
  for(const p of questions('hole-diagnosis')){
    const size=Number(p.question.match(/запросе (\d+)/)![1]);
    const end=heapTrace([...batch(8).slice(0,4),{id:'A'},{id:'C'},{id:'E',size}]).at(-1)!;
    expect(p.options?.indexOf(p.answer)).toBe(end.accepted?0:size>end.free?2:1);
  }
  for(const p of questions('free-balance')){
    const [,b,d]=p.question.match(/хранит (\d).*последний — (\d)/)!.map(Number);
    const end=heapTrace([{id:'A',size:8},{id:'B',size:b},{id:'C',size:8},{id:'D',size:d},{id:'A'},{id:'C'}]).at(-1)!;
    expect(p.answer).toBe([end.padding,end.free,end.largest].join(' '));
  }
  for(const id of ['arena-frontier','pool-reuse']) for(const p of questions(id)){
    const size=Number(p.question.match(/по (\d) Б/)![1]);
    const arena=heapTrace(batch(size),'arena');
    const before=arena[5],pool=heapTrace(batch(size),'pool').at(-1)!;
    expect(p.answer).toBe(id==='arena-frontier'?[32-before.free,before.retired].join(' '):[arena[6].base??'нет',pool.base,pool.padding].join(' '));
  }
});
