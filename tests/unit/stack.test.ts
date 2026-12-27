import { execution } from '../../src/content/exercises/execution';
import { test,expect } from 'vitest';
import { argument,conventions,stackTrace } from '../../src/simulations/stack';

test('целочисленные параметры обычного вызова без скрытых параметров',()=>{
  const all=Array.from({length:10},(_,i)=>i+1);
  expect(all.map(i=>argument('arm',i))).toEqual(['X0','X1','X2','X3','X4','X5','X6','X7','стек','стек']);
  expect(all.map(i=>argument('amd',i))).toEqual(['RDI','RSI','RDX','RCX','R8','R9','стек','стек','стек','стек']);
  for (const n of [0,11,0.5]) expect(()=>argument('arm',n)).toThrow();
});
test('вложенный вызов восстанавливает PC и значение вызывающей функции',()=>{
  for (let x=0;x<=7;x++) {
    const trace=stackTrace('nested',x,2);
    expect(trace.map(s=>s.pc)).toEqual([8,40,60,44,12]);
    expect(trace.map(s=>s.sp)).toEqual([128,112,96,112,128]);
    expect(trace[2].frames.map(f=>f.local)).toEqual([x,x+1]);
    expect(trace[3].frames).toEqual(trace[1].frames);
    expect(trace.at(-1)?.result).toBe(3*x+2);
    expect(stackTrace('nested',x,1).at(-1)).toMatchObject({pc:40,failed:true,sp:112,result:null});
  }
});
test('входы, размеры, отсутствие продвижения, границы стека и остановка до записи',()=>{
  for (let x=0;x<=7;x++) for (let cap=1;cap<=8;cap++) for (const stuck of [false,true]) {
    const trace=stackTrace('recursive',x,cap,stuck);
    const last=trace.at(-1)!;
    const failure=(stuck && x>0)||x>=cap;
    expect(trace.length).toBeLessThanOrEqual(17);
    expect(last.failed).toBe(failure);
    for (const state of trace) {
      expect(state.sp).toBe(128-16*state.frames.length);
      expect(state.sp).toBeGreaterThanOrEqual(128-cap*16);
      expect(state.frames.every((f,i)=>f.address===112-i*16 && f.resume===(i?84:12))).toBe(true);
    }
    if (failure) expect(last.frames).toEqual(trace.at(-2)?.frames);
    else expect(last).toMatchObject({pc:12,sp:128,result:x*(x+1)/2,frames:[]});
  }
  for (const n of [1.1,-1,9]) {
    expect(()=>stackTrace('recursive',n,2)).toThrow();
    expect(()=>stackTrace('recursive',0,n)).toThrow();
  }
});
test('ответы к заданиям о вызовах и рекурсии',()=>{
  for (const {id,variants} of execution) for (const {question,answer} of variants) {
    const n=(question.match(/\d+/g)??[]).map(Number);
    if (id==='abi-parameter') expect(answer).toBe([argument('amd',n[1]),argument('arm',n[1])].join(' '));
    if (id==='save-register') {
      const abi=question.includes('AMD64')?'amd':'arm';
      expect(question).toContain(conventions[abi].saved);
      expect(question).toContain(conventions[abi].scratch);
      expect(answer).toBe(n.at(-1)===8?'нет':conventions[abi].saved);
    }
    if (id==='locate-frame') {
      const s=stackTrace('recursive',7,8)[n[2]];
      expect(answer).toBe([s.sp,s.frames.at(-1)!.address+8].join(' '));
    }
    if (id==='restore-parent') {
      const s=stackTrace('nested',n[0],2)[3];
      expect(answer).toBe([s.pc,s.frames[0].local,s.result].join(' '));
    }
    if (id==='depth-peak') {
      const trace=stackTrace('recursive',n[0],8);
      expect(answer).toBe([Math.max(...trace.map(s=>s.frames.length)),128-Math.min(...trace.map(s=>s.sp))].join(' '));
    }
    if (id==='stack-bound') {
      const trace=stackTrace('recursive',n[0],n[1]/16,question.includes('то же число'));
      expect(answer).toBe([Math.min(...trace.map(s=>s.sp)),Math.max(0,trace.findIndex(s=>s.failed))].join(' '));
    }
  }
});
