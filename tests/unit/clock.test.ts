import { test,expect } from 'vitest';
import { sample } from '../../src/simulations/clock';

test('64 последовательности при каждом начальном значении и обоих устройствах',()=>{
  for (const device of ['counter','flipflop'] as const) {
    for (let start=0; start<(device==='counter'?4:2); start++) for (let mask=0;mask<64;mask++) {
      const bits = mask.toString(2).padStart(6,'0');
      const frames = sample(device,bits,start);
      expect(frames).toHaveLength(6);
      for (const [i,f] of frames.entries()) {
        expect(f.before).toBe(i===0?start:frames[i-1].q);
        expect(f.data).toBe(Number(bits[i]));
        if (device==='counter') {
          expect(f.q).toBe((start+bits.slice(0,i+1).split('1').length-1)%4);
        } else {
          expect(f.edge).toBe(i===0 || i===4);
          expect(f.q).toBe(Number(bits[i<4?0:4]));
        }
      }
    }
  }
  expect(()=>sample('counter','001110',4)).toThrow();
  expect(()=>sample('flipflop','001110',2)).toThrow();
  expect(()=>sample('counter','1'.repeat(1000),0)).toThrow();
  expect(()=>sample('counter','00120x',0)).toThrow();
});
import { logic } from '../../src/content/exercises/logic';

test('ключи подтверждены фронтами и суммой разрешений на каждом префиксе',()=>{
  for (const task of logic) for (const {question,answer} of task.variants) {
    const bits = question.match(/[01]{6}/g)?.at(-1) ?? '';
    if (task.id==='find-edge') expect(answer).toBe(String(('0'+bits).match(/01/g)?.length ?? 0));
    if (task.id==='sample-data') expect(answer).toBe(sample('flipflop',bits,0).map(f=>f.q).join(''));
    if (task.id==='count-enabled') expect(Number.parseInt(answer,2)).toBe(sample('counter',bits,2)[5].q);
    if (task.id==='state-trace') {
      const [start,e] = question.match(/[01]{2,4}/g)!;
      const path = Array.from(e,(_,i)=>(Number.parseInt(start,2)+e.slice(0,i+1).replaceAll('0','').length)%4);
      expect(answer.split(' ').map(x=>Number.parseInt(x,2))).toEqual(path);
    }
  }
});
