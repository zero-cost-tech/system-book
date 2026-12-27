import { algorithms } from '../../src/content/exercises/algorithms';
import { expect,test } from 'vitest';
import { appendTrace,growth,prefixTrace } from '../../src/simulations/algorithms';

test('сумма пустого и всех двоичных массивов до шести элементов, отказ до чтения за границей',()=>{
  for (let n=0;n<=6;n++) for (let mask=0;mask<2**n;mask++) {
    const input=Array.from({length:n},(_,i)=>(mask>>i)&1);
    const good=prefixTrace(input,'correct');
    const sum=input.filter(Boolean).length;
    expect(good).toHaveLength(n+1);
    expect(good.at(-1)).toMatchObject({index:n,sum,done:true,valid:true,refused:false});
    const extra=prefixTrace(input,'extra');
    expect(extra).toHaveLength(n+2);
    expect(extra.at(-1)).toMatchObject({index:n,sum,done:false,valid:true,refused:true});
    const skip=prefixTrace(input,'skip');
    expect(skip.at(-1)?.done).toBe(n%2===0 && input.every((x,i)=>i%2===0 || x===0));
  }
  expect(prefixTrace([3,0,4,2],'skip').at(-1)).toMatchObject({index:4,expected:9,sum:7,valid:false});
  for (const bad of [[10],[-1],[NaN],[1.5],Array(7).fill(1)]) expect(()=>prefixTrace(bad,'correct')).toThrow();
});

test('стоимость работы на степенях двойки выводится из числа повторов',()=>{
  for (let n=1;n<=256;n*=2) {
    let halves=0,scan=0,pairs=0;
    for (let k=n;k>1;k/=2) halves++;
    for (let i=0;i<n;i++) {
      scan++;
      for (let j=0;j<n;j++) pairs++;
    }
    expect(growth(n)).toEqual({halves,scan,pairs});
  }
  for (const n of [0,3,-1,0.5,512,NaN]) expect(()=>growth(n)).toThrow();
});

test('стоимость добавления и объём памяти при двух способах расширения',()=>{
  for (let n=0;n<=16;n++) {
    for (const mode of ['double','one'] as const) {
      const trace=appendTrace(n,mode);
      expect(trace).toHaveLength(n);
      for (const event of trace) {
        const {size}=event;
        const expected=mode==='one'?size:2**Math.ceil(Math.log2(size));
        const total=mode==='one'?size*(size-1)/2:expected-1;
        expect(event).toMatchObject({capacity:expected,total,writes:total+size});
        if (mode==='double') expect(event.writes).toBeLessThan(3*size);
      }
    }
  }
  expect(appendTrace(5,'double').map(x=>x.copied)).toEqual([0,1,2,0,4]);
  for (const n of [17,1.5,-1,NaN]) expect(()=>appendTrace(n,'one')).toThrow();
});
test('варианты заданий о сумме, стоимости и расширении',()=>{
  for (const {id,variants} of algorithms) for (const {question,answer} of variants) {
    const n=Number(question.match(/\d+/)?.[0]);
    if (id==='loop-prefix') {
      const i=Number(question.match(/i = (\d+)/)![1]);
      expect(prefixTrace([5,0,2,4],'correct')[i].sum).toBe(Number(answer));
    }
    if (id==='skip-failure') {
      const list=question.match(/\[([\d ]+)\]/)![1].split(' ').map(Number);
      const at=prefixTrace(list,'skip').findIndex(e=>!e.valid);
      expect(answer).toBe(at<0?'нет':String(at));
    }
    if (id==='growth-count') {
      const {halves,scan,pairs}=growth(n);
      expect(answer).toBe([halves,scan,pairs].join(' '));
    }
    if (id==='resize-now') {
      const {copied,capacity}=appendTrace(n,'double').at(-1)!;
      expect(answer).toBe([copied,capacity].join(' '));
    }
    if (id==='resize-series') expect(answer).toBe((['double','one'] as const)
      .map(m=>appendTrace(n,m).reduce((total,step)=>total+step.copied,0)).join(' '));
  }
});
