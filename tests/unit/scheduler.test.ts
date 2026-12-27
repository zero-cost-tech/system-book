import { processes } from '../../src/content/exercises/processes';
import { test,expect } from 'vitest';
import { contextTrace,schedule } from '../../src/simulations/scheduler';

test('две пары сохранения и возврата, пропущенный регистр и совпадение значений',()=>{
  for (let value=0;value<=99;value++) {
    const t=contextTrace(value);
    expect(t[2].savedA).toEqual(t[1].cpu);
    expect(t[6].cpu).toEqual(t[1].cpu);
    expect(t.at(-1)?.savedB).toEqual(t[4].cpu);
    expect(t.at(-1)?.cpu).toEqual({map:'A',pc:28,sp:112,r:value+2});
    const bad=contextTrace(value,true);
    expect(bad.at(-1)?.cpu?.r).toBe(6);
    expect(bad[6].cpu?.r===t[6].cpu?.r).toBe(value===4);
  }
  expect(()=>contextTrace(100)).toThrow();
});
test('очередь без ввода, короткая работа, повтор выбора единственного без оплаты смены',()=>{
  for(const [q,order] of [[1,'ABCABAA'],[2,'AABBCAA'],[5,'AAAABBC']] as const) {
    const t=schedule([4,2,1],q,false);
    expect(t.slice(1).map(s=>s.slice).join('')).toBe(order);
    expect(schedule([4,2,1],q,true).at(-1)?.switches).toBe([...order].filter((c,i)=>i && c!==order[i-1]).length);
  }
  expect(schedule([4,2,1],2,false)[1].ready).toEqual(['B','C']);
  expect(schedule([4,2,1],2,false)[2].ready).toEqual(['B','C','A']);
});
test('ввод, пробуждение перед окончанием кванта, переключение и простой',()=>{
  expect(schedule([4,2],2,false,3).slice(1).map(s=>s.slice)).toEqual(['A','B','B','idle','A','A','A']);
  expect(schedule([4,2],2,true,3).slice(1).map(s=>s.slice)).toEqual(['A','switch','B','B','switch','A','A','A']);
  expect(schedule([4,2],1,false,1)[2].ready).toEqual(['A','B']);
  for (let a=2;a<=5;a++) for(let b=1;b<=5;b++) for(let q=1;q<=5;q++) for(let d=0;d<=6;d++) for(const cost of [false,true]) {
    const t=schedule([a,b],q,cost,d);
    const end=t.at(-1)!;
    expect(end).toMatchObject({work:a+b,waiting:d,left:[0,0],ready:[]});
    expect(t.length-1).toBe(end.work+end.switches+end.idle);
    expect(t.filter(s=>s.slice==='A')).toHaveLength(a);
    expect(t.filter(s=>s.slice==='B')).toHaveLength(b);
    expect(t.slice(2,d+2).every(s=>s.slice!=='A')).toBe(true);
    expect(t.length).toBeLessThanOrEqual(26);
  }
  for(const xs of [[],[3],[1,2,3,4],[1,0],[6,2]]) expect(()=>schedule(xs,1,true)).toThrow();
  for(const q of [-1,0,6,0.5]) expect(()=>schedule([3,3],q,true)).toThrow();
  expect(()=>schedule([1,1],2,true,1)).toThrow();
});
test('варианты регистров, расписания и разложения времени',()=>{
  for (const {id,variants} of processes) for(const {question,answer} of variants) {
    const n=(question.match(/\d+/g)??[]).map(Number);
    if (id==='resume-context') {
      const cpu=contextTrace(n[2])[6].cpu!;
      expect(answer).toBe([cpu.pc,cpu.sp,cpu.r].join(' '));
    }
    if (id==='quantum-order') {
      expect(answer).toBe(schedule(n.slice(0,3),n[3],false).map(s=>s.slice).join(''));
    }
    if (id==='quantum-cost') {
      const t=schedule(n.slice(1,4),n[4],true);
      expect(answer).toBe([t.findIndex(s=>s.slice==='C')-1,t.length-1].join(' '));
    }
    if (id==='elapsed-parts') {
      const s=schedule(n.slice(0,2),n[2],!!n[3],n[4]).at(-1)!;
      expect(answer).toBe([s.work,s.switches,s.idle].join(' '));
    }
    if (id==='account-wait') {
      expect(Number(answer)+n[1]+n[2]).toBe(n[0]);
      expect(Number(answer)).toBeGreaterThanOrEqual(0);
    }
  }
});
