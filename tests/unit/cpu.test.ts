import { processor } from '../../src/content/exercises/processor';
import { alu,transfer } from '../../src/simulations/machine';
import { test,expect } from 'vitest';
import { decode, instructionLimit, mnemonic, runCpu } from '../../src/simulations/cpu';

test('принимаются только определённые байты команд',()=>{
  let valid=0;
  for (let code=0;code<=255;code++) {
    if ([0,96].includes(code) || (16<=code && code<=19) || (32<=code && code<=51) || (64<=code && code<=79)) {
      expect(decode(code).arg).toBe(code%16);
      valid++;
    } else expect(()=>decode(code)).toThrow();
  }
  expect(valid).toBe(42);
  expect(()=>runCpu('linear',256)).toThrow();
  expect(()=>runCpu('interrupt',0,4)).toThrow();
});

test('выборка и декодирование не меняют регистры, переход использует последний Z',()=>{
  for (let initial=0;initial<256;initial++) {
    const trace = runCpu('branch',initial);
    const visited = trace.filter(s=>s.phase==='fetch').map(s=>s.pc);
    expect(visited).toEqual(initial===255?[0,1,2,4]:[0,1,2,3,4]);
    for (const [i,s] of trace.entries()) {
      if (s.phase==='fetch' || s.phase==='decode') {
        const {pc,a,z,memory} = trace[i-1];
        expect(s).toMatchObject({pc,a,z,memory});
      }
    }
    expect(trace.at(-1)).toMatchObject({phase:'halt',pc:4,a:(initial+1)%256,z:initial===255,
      memory:[initial,initial===255?99:initial+1,0,0]});
    expect(trace[0].memory).toEqual([initial,99,0,0]);
  }
});

test('петля ограничена, перезапуск воспроизводим, прерывание между командами',()=>{
  const loop = runCpu('loop',255);
  expect(loop.filter(f=>f.phase==='execute')).toHaveLength(instructionLimit);
  expect(loop.at(-1)).toMatchObject({phase:'limit',pc:2});
  expect(runCpu('loop',255)).toEqual(loop);
  expect(runCpu('loop',254).at(-1)?.phase).toBe('halt');
  expect(runCpu('linear',255).at(-1)?.memory[1]).toBe(0);
  for (const after of [1,2,3]) {
    const trace = runCpu('interrupt',7,after);
    const order = [0,1,2,3];
    order.splice(after,0,4,5);
    expect(trace.filter(f=>f.phase==='fetch').map(f=>f.pc)).toEqual(order);
    expect(trace.find(f=>f.phase==='interrupt')).toMatchObject({savedPC:after,pc:4});
    expect(trace.at(-1)).toMatchObject({phase:'halt',savedPC:null,a:8,memory:[7,8,0,after===1?7:8]});
  }
});
test('ключи учебного процессора сверены с декодером и порядком действий',()=>{
  for (const task of processor) for (const {question,answer} of task.variants) {
    const n = question.match(/\d+/g)?.map(Number) ?? [];
    if (task.id==='decode-byte') expect(mnemonic(Number(question.match(/0x[0-9A-F]{2}/)?.[0]))).toBe(answer);
    if (task.id==='choose-pc') expect(answer).toBe(String(n[1]?n[2]:n[0]+1));
    if (task.id==='skip-store' || task.id==='cycle-end') {
      const initial = Number(question.match(/M\[0\] = (\d+)/)?.[1]);
      const arg = Number(question.match(/ADD (\d+)/)?.[1]);
      const result = alu('ADD',initial,arg);
      if (task.id==='skip-store') expect(answer).toBe(result.z?'0124':'01234');
      else expect(answer).toBe([3,result.result,transfer([initial,99],1,result.result,'write').data].join(' '));
    }
    if (task.id==='save-pc') expect(answer).toBe(String(runCpu('interrupt',0,n[0]+1).find(f=>f.phase==='interrupt')?.savedPC));
    if (task.id==='interrupt-trace') {
      const start = Number(question.match(/M\[0\] = (\d+)/)?.[1]);
      const after = Number(question.match(/по адресу (\d+)/)?.[1])+1;
      const trace = runCpu('interrupt',start,after);
      expect(answer).toBe([trace.find(f=>f.phase==='interrupt')?.savedPC,trace.at(-1)?.memory[3]].join(' '));
    }
    if (task.id==='isa-effect') expect(answer).toBe(question.includes('RAX')?'RAX и ZF':question.includes('ADDS')?'X0 и Z':'Только X0');
    if (task.id==='isa-contract') {
      const changesFlag = question.includes('перезаписывает Z') || question.includes('сохраняет старый ZF');
      expect(answer).toBe(changesFlag?'Изменение видимого правила ISA':'Внутренняя реализация');
    }
  }
});
