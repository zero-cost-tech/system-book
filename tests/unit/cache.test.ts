import { test,expect } from 'vitest';
import { memory } from '../../src/content/exercises/memory';
import { writeTrace } from '../../src/simulations/writes';
import { cacheTrace,parseAddresses } from '../../src/simulations/cache';

test('адреса ограничены и имеют однозначную запись',()=>{
  expect(parseAddresses(' 0  17 31 ')).toEqual([0,17,31]);
  for (const word of ['','01','1e1','32','-1','1,2','1 '.repeat(13),' '.repeat(65)+'3']) {
    expect(()=>parseAddresses(word)).toThrow();
  }
  for (const list of [[32],[-1],[0.5],[],Array(13).fill(0)]) expect(()=>cacheTrace(list,'single')).toThrow();
});

test('порядок обращений и соответствие адреса набору',()=>{
  expect(cacheTrace([0,1,2,3,4,5,6,7],'single').at(-1)?.hits).toBe(6);
  expect(cacheTrace([0,6,1,5,3,4,2,7],'single').at(-1)?.hits).toBe(0);
  for (let a=0;a<32;a++) for (let b=0;b<32;b++) {
    const direct = cacheTrace([a,b,a],'direct');
    const grouped = cacheTrace([a,b,a],'associative');
    const same = (a>>2)===(b>>2);
    expect(direct[1].hit).toBe(same);
    expect(direct[2].hit).toBe(same || (a&4)!==(b&4));
    expect(direct[0].set).toBe((a>>2)&1);
    expect(direct[0].lines[direct[0].slot]?.tag).toBe(a>>3);
    expect(grouped[2].hit).toBe(true);
    expect(grouped[0].lines.filter(Boolean)).toHaveLength(1);
  }
});

test('четыре блока, все последовательности длиной пять против очереди',()=>{
  for (const rule of ['FIFO','LRU'] as const) for (let code=0;code<1024;code++) {
    const blocks=code.toString(4).padStart(5,'0').split('').map(Number);
    const trace=cacheTrace(blocks.map(b=>b*4),'associative',rule);
    const order:number[]=[];
    for (const [i,block] of blocks.entries()) {
      const current=order.indexOf(block);
      const hit=current>=0;
      if (hit && rule==='LRU') order.splice(current,1);
      const removed=!hit && order.length===2?order.shift():undefined;
      if (!hit || rule==='LRU') order.push(block);
      const event=trace[i];
      if (event.hit!==hit || event.evicted!==removed || event.misses+event.hits!==i+1) {
        throw new Error(rule+' '+blocks.join(' '));
      }
    }
  }
});

test('трассировка вариантов размещения, обхода и вытеснения',()=>{
  for (const {id,variants} of memory) for (const {question,answer} of variants) {
    const [a,b]=Array.from(question.matchAll(/\[([\d ]+)\]/g),m=>parseAddresses(m[1]));
    if (id==='count-reuse') expect(cacheTrace(a,'single').at(-1)?.hits).toEqual(Number(answer));
    if (id==='reorder-loads') expect([a,b].map(row=>4*cacheTrace(row,'single').at(-1)!.misses).join(' ')).toBe(answer);
    if (id==='decode-tag') {
      const first=cacheTrace([Number(question.match(/\d+/)?.[0])],'direct')[0];
      expect(first.set+' '+first.lines[first.slot]?.tag).toBe(answer);
    }
    if (id==='mapping-conflict') expect((['direct','associative'] as const).map(mode=>cacheTrace(a,mode).at(-1)?.hits).join(' ')).toBe(answer);
    if (id==='victim') expect(cacheTrace(a,'associative',question.includes('FIFO')?'FIFO':'LRU').at(-1)?.evicted).toBe(Number(answer));
    if (id==='compare-victims') expect((['LRU','FIFO'] as const).map(rule=>cacheTrace(a,'associative',rule).at(-1)?.hits).join(' ')).toBe(answer);
  }
});

test('обратная и сквозная запись сохраняют последний байт и соседей',()=>{
  for (const v of [-1,0.5,NaN,256]) expect(()=>writeTrace(v,'back')).toThrow();
  for (let v=0;v<=255;v++) {
    const back=writeTrace(v,'back');
    const through=writeTrace(v,'through');
    expect(back.map(e=>e.result)).toEqual([40,v,v,15,v]);
    expect(through.map(e=>e.result)).toEqual(back.map(e=>e.result));
    expect(back.map(e=>e.memory[1])).toEqual([11,11,11,v,v]);
    expect(through.map(e=>e.memory[1])).toEqual([40,v,v,v,v]);
    expect(back.map(e=>e.dirty)).toEqual([true,true,true,false,false]);
    expect(back[3]).toMatchObject({written:1,bytes:4,sent:true});
    expect(through[3]).toMatchObject({written:2,bytes:2,sent:false});
    expect([...back[4].memory]).toEqual([10,v,12,13,14,15,16,17]);
    expect(back[4].memory).toEqual(through[4].memory);
  }
});

test('предвыборка только после промаха, без повторного чтения и выхода за память',()=>{
  for (let code=0;code<512;code++) {
    const blocks=code.toString(8).padStart(3,'0').split('').map(Number);
    const trace=cacheTrace(blocks.map(n=>n*4+3),'ahead');
    let resident:number[]=[];
    let extra=0;
    for (const [i,b] of blocks.entries()) {
      const hit=resident.includes(b);
      expect(trace[i].hit).toBe(hit);
      if (!hit) {
        resident=resident.filter(k=>k%2!==b%2).concat(b);
        if (b<7 && !resident.includes(b+1)) {
          extra++;
          resident=[b,b+1];
        }
      }
      expect(trace[i].extra).toBe(extra);
      expect(trace[i].lines.filter(Boolean).map(l=>l!.block).sort()).toEqual([...resident].sort());
    }
  }
  expect(cacheTrace([12,0,12],'ahead')[1].prefetch).toEqual({block:1,slot:1,evicted:3});
});
test('ключи записи и полезность предвыборки по итогам трасс',()=>{
  const counts=memory.find(t=>t.id==='write-traffic')!.variants;
  expect(counts.map(p=>p.answer)).toEqual(['1 4','5 5','0 0','1 1']);
  for (const {id,variants} of memory) for (const {question,answer} of variants) {
    if (id==='write-copy') {
      const v=Number(question.match(/затем (\d+)/)?.[1]);
      const event=writeTrace(v,question.includes('сквозная')?'through':'back')[1];
      expect(answer).toBe(event.line[1]+' '+event.memory[1]);
    }
    if (id!=='prefetch-loads' && id!=='compare-ahead') continue;
    const a=parseAddresses(question.match(/\[([\d ]+)\]/)![1]);
    const baseline=cacheTrace(a,'direct').at(-1)!;
    const after=cacheTrace(a,'ahead').at(-1)!;
    const bytes=4*(after.misses+after.extra);
    expect(answer).toBe(id==='prefetch-loads'?after.misses+' '+bytes:
      [after.hits-baseline.hits,bytes-4*baseline.misses].join(' '));
  }
});
