import { processor } from '../../src/content/exercises/processor';
import { expect,test } from 'vitest';
import { alu,copies,transfer } from '../../src/simulations/machine';

test('при копировании читается текущее значение, снимки независимы',()=>{
  for (const a of [0,1,255]) for (const b of [0,77,255]) {
    expect(copies(a,b,false).map(f=>f.after)).toEqual([{A:b,B:b,T:0},{A:b,B:b,T:0}]);
    expect(copies(a,b,true).map(f=>f.after)).toEqual([{A:a,B:b,T:a},{A:b,B:b,T:a},{A:b,B:a,T:a}]);
  }
  expect(()=>copies(-1,0,true)).toThrow();
});

test('все пары байтов и три операции, проверка переполнения по знакам',()=>{
  let checked=0;
  for (let a=0;a<256;a++) for (let b=0;b<256;b++) {
    for (const op of ['ADD','XOR','AND'] as const) {
      const expected = op==='ADD'?(a+b)&255:op==='XOR'?(a|b)-(a&b):a+b-(a|b);
      const {result,z,n,c,v} = alu(op,a,b);
      const signedOverflow = op==='ADD' && (a<128)===(b<128) && (a<128)!==(result<128);
      if (result!==expected || z!==!expected || n!==!!(expected&128) ||
        c!==(op==='ADD' && result<a) || v!==signedOverflow) throw new Error([op,a,b].join(' '));
      checked++;
    }
  }
  expect(checked).toBe(196608);
  expect(()=>alu('AND',2,256)).toThrow();
});

test('адрес не передаётся как данные, запись не меняет соседей и прошлое',()=>{
  const memory = [90,0,255,42];
  for (let i=0;i<4;i++) {
    const read = transfer(memory,i,17,'read');
    expect(read).toEqual({memory,register:memory[i],data:memory[i]});
    const write = transfer(memory,i,17,'write');
    expect(write.memory).toEqual(memory.map((v,j)=>j===i?17:v));
    expect(transfer(write.memory,i,1,'read').register).toBe(17);
  }
  expect(memory).toEqual([90,0,255,42]);
  for (const i of [-1,1.5,4]) expect(()=>transfer(memory,i,9,'read')).toThrow();
  expect(()=>transfer(memory,0,256,'write')).toThrow();
});
test('варианты заданий совпадают с независимой трассой',()=>{
  for (const task of processor) for (const {question,answer} of task.variants) {
    if (!['machine','alu','bus'].includes(task.concept)) continue;
    const numbers = question.match(/\d+/g)!.map(Number);
    const [a,b] = numbers;
    if (task.id==='copy-now') expect(answer).toBe([b,b].join(' '));
    if (task.id==='temp-value') expect(answer).toBe([b,(a+1)&255,a].join(' '));
    if (task.concept==='alu') {
      const add = question.includes('ADD');
      const value = new Uint8Array([add?a+b:question.includes('XOR')?a^b:a&b])[0];
      const signs = new Int8Array([a,b,value]);
      const flags = [value===0,signs[2]<0,add && value<a,add && signs[0]+signs[1]!==signs[2]];
      expect(answer).toBe(task.kind==='practice'?String(value):flags.map(Number).join(''));
    }
    if (task.id==='bus-data') {
      const addr = numbers.at(-1)!;
      const result = transfer([51,22,0,196],addr,17,question.includes('A ←')?'read':'write');
      expect(answer).toBe(String(result.data));
    }
    if (task.id==='bus-order') {
      const [address,next] = numbers.slice(-2);
      const write = transfer([50,60,70,80],address,a,'write');
      expect(answer).toBe([address,write.data,transfer(write.memory,next,a,'read').data].join(' '));
    }
  }
});
