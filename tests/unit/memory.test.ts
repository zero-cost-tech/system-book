import { memory } from '../../src/content/exercises/memory';
import { test,expect } from 'vitest';
import { locate,series,span } from '../../src/simulations/memory';

test('время серии от выдачи первого запроса до конца последнего',()=>{
  for (let n=1;n<=8;n++) for (let l=1;l<=12;l++) for (let d=1;d<=l;d++) {
    const rows = series(n,l,d);
    expect(rows.at(-1)?.end).toBe(n*d+l-d);
    for (const [i,row] of rows.entries()) {
      expect(row.end-row.start).toBe(l);
      expect(row.start).toBe(i===0?0:rows[i-1].start+d);
    }
  }
  expect(()=>series(1,2,3)).toThrow();
  expect(()=>series(1000,1,1)).toThrow();
});

test('интервалы включают последний запрошенный байт и не зависят от знака JS',()=>{
  for (const size of [2,4,8,16,32,64]) for (let a=0;a<128;a++) {
    const line=locate(a,size);
    expect(line.block).toBe(Math.floor(a/size));
    expect(line.offset).toBe(a&(size-1));
    expect(line.end-line.start+1).toBe(size);
    for (const width of [1,2,4,16,64]) {
      const blocks = new Set(Array.from({length:width},(_,i)=>Math.floor((a+i)/size)));
      const result = span(a,width,size);
      expect(result.count).toBe(blocks.size);
      expect(result.bytes).toBe(blocks.size*size);
    }
  }
  expect(locate(0xffff_ffff,64)).toEqual({block:67108863,start:4294967232,end:4294967295,offset:63});
  expect(()=>span(0xffff_ffff,2,4)).toThrow();
  expect(()=>span(1,0,4)).toThrow();
  expect(()=>locate(-1,4)).toThrow();
  expect(()=>locate(1,3)).toThrow();
});
test('варианты с задержками и переносом блока согласованы с моделью',()=>{
  for (const task of memory) for (const {question,answer} of task.variants) {
    if (task.concept==='ram') continue;
    const [a,b,c] = question.match(/\d+/g)!.map(Number);
    if (task.id==='locate-line') {
      const line=locate(a,b);
      expect(answer).toBe(line.start+' '+line.offset);
    }
    if (task.id==='cross-line') {
      const plan=span(a,b,c);
      expect(answer).toBe(plan.count+' '+plan.bytes);
    }
    if (task.concept==='latency') {
      const end=series(a,b,c).at(-1)!.end;
      expect(answer).toBe(task.kind==='assessment'?end+' '+series(a,b,b).at(-1)!.end:String(end));
    }
  }
});
