import { expect,test } from 'vitest';
import { add4 } from '../../src/simulations/adder';
import { tasks } from '../../src/content/exercises/tasks';

test('перенос и смена знака для всех четырёхбитных пар', () => {
  for (let a = 0; a < 16; a++) for (let b = 0; b < 16; b++) {
    const actual = add4(a,b);
    expect(actual.low).toBe((a+b)&15);
    expect(actual.carry).toBe(a+b > 15);
    expect(actual.overflow).toBe(!!((a^actual.low)&(b^actual.low)&8));
    expect(actual.result).toBe(actual.low < 8 ? actual.low : actual.low - 16);
    if (!actual.overflow) expect(actual.result).toBe(actual.exact);
  }
  expect(() => add4(16,0)).toThrow();
});

test('независимая сверка ключей границ, знака и сложения', () => {
  for (const task of tasks) for (const {question,answer,options} of task.variants) {
    const [n,b] = (question.match(/-?\d+/g) ?? []).map(Number);
    const value = Number(answer);
    switch (task.id) {
      case 'largest-index': expect(value.toString(2)).toBe('1'.repeat(n)); break;
      case 'count-capacity': expect(value).toBe(n.toString(2).length); break;
      case 'signed-reading': expect(value).toBe(Int8Array.of(n)[0]); break;
      case 'signed-writing': expect(value).toBe(Uint8Array.of(n)[0]); break;
      case 'low-four': expect(parseInt(answer,2)).toBe((n+b)&15); break;
      case 'carry-vs-overflow': {
        const [left,right] = (question.match(/[01]{4}/g) ?? []).map(bits=>parseInt(bits,2));
        const actual = add4(left,right);
        expect(options?.indexOf(answer)).toBe(Number(actual.carry)+2*Number(actual.overflow));
      }
    }
  }
});
