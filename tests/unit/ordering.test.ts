import { algorithms } from '../../src/content/exercises/algorithms';
import { expect,test } from 'vitest';
import { lowerBound,sortTrace } from '../../src/simulations/ordering';

test('нижняя граница при дубликатах и пустых отрезках, остановка застрявшего поиска',()=>{
  for (let n=0;n<=8;n++) for (let k=0;k<=n;k++) {
    const input=Array.from({length:n},(_,i)=>i<k?1:3);
    for (let target=0;target<=4;target++) {
      const {steps,result}=lowerBound(input,target);
      expect(result).toBe(input.filter(x=>x<target).length);
      for (const {lo,hi,mid} of steps) {
        expect(input.slice(0,lo).every(x=>x<target)).toBe(true);
        expect(input.slice(hi).every(x=>x>=target)).toBe(true);
        expect(mid>=lo && mid<hi).toBe(true);
      }
      const wrong=lowerBound(input,target,true);
      if (wrong.result===undefined) expect(wrong.steps.at(-1)?.stuck).toBe(true);
      else expect(wrong.result).toBe(result);
    }
  }
  expect(lowerBound([4],5,true)).toMatchObject({result:undefined,steps:[{lo:0,hi:1,mid:0,stuck:true}]});
  expect(()=>lowerBound([3,1],1)).toThrow();
  expect(()=>lowerBound([],NaN)).toThrow();
});

test('устойчивый порядок при равенстве, полное перечисление двоичных входов, точная стоимость',()=>{
  for (let n=0;n<=8;n++) for (let mask=0;mask<2**n;mask++) {
    const input=Array.from({length:n},(_,i)=>(mask>>i)&1);
    const expected=input.map((key,id)=>({key,id})).sort((a,b)=>a.key-b.key || a.id-b.id);
    for (const method of ['insert','merge'] as const) {
      const trace=sortTrace(input,method);
      const end=trace.at(-1)!;
      expect(end.items).toEqual(expected);
      expect(trace[0].items.map(item=>item.key)).toEqual(input);
      if (method==='insert') {
        const shifts=input.reduce((s,key,i)=>s+input.slice(0,i).filter(x=>x>key).length,0);
        expect(end.writes).toBe(Math.max(0,n-1)+shifts);
      } else if (n>0 && Number.isInteger(Math.log2(n))) expect(end.writes).toBe(2*n*Math.log2(n));
    }
  }
  expect(sortTrace([4,3,2,1],'insert').at(-1)).toMatchObject({comparisons:6,writes:9});
  expect(sortTrace([4,3,2,1],'merge').at(-1)).toMatchObject({comparisons:4,writes:16});
  for (const input of [[1,-1],[1.5],[100],Array(9).fill(0)]) expect(()=>sortTrace(input,'insert')).toThrow();
});
test('граница и сортировки в заданных вариантах',()=>{
  for (const {id,variants} of algorithms) for (const {question,answer} of variants) {
    if (id==='first-at-least') {
      const target=Number(question.match(/меньше (\d+)/)![1]);
      expect(answer).toBe(String(lowerBound([1,3,3,5,7,9],target).result));
    }
    if (id==='bound-progress') {
      const [x,l,r,v]=question.match(/\d+/g)!.map(Number);
      const trace=lowerBound(Array(r-l).fill(v),x);
      const next=trace.steps[1];
      expect(answer).toBe([l+(next?.lo??trace.result!),l+(next?.hi??trace.result!)].join(' '));
    }
    if (id==='stable-order') {
      const data=question.match(/\[([\d ]+)\]/)![1].split(' ').map(Number);
      for (const method of ['insert','merge'] as const) {
        expect(answer).toBe(sortTrace(data,method).at(-1)?.items.map(x=>x.id).join(' '));
      }
    }
    if (id==='sort-writes') {
      const n=Number(question.match(/\d+/)![0]);
      const input=Array.from({length:n},(_,i)=>question.includes('убывающем')?n-i:i+1);
      expect(answer).toBe((['insert','merge'] as const).map(method=>sortTrace(input,method).at(-1)?.writes).join(' '));
    }
  }
});
