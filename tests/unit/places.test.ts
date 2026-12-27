import { expect,test } from 'vitest';
import { patterns } from '../../src/simulations/bits';
import { trace } from '../../src/simulations/places';

test('при любом четырёхбитном входе шаг даёт значение префикса, дополненного нулями', () => {
  for (const bits of patterns(4)) {
    const steps = trace(bits);
    for (let i=4; i>=0; i--) {
      expect(steps[i]).toBe(parseInt(bits.slice(0,i).padEnd(4,'0'),2));
    }
  }
  expect(trace('1011')).toEqual([0,8,8,10,11]);
  expect(() => trace('101')).toThrow();
  expect(() => trace('0x01')).toThrow();
});
