import { expect, test } from 'vitest';
import { patterns, flip } from '../../src/simulations/bits';

test('каждая позиция меняется независимо, два нажатия обратимы', () => {
  for (const width of [1, 2, 3, 4]) {
    const codes = patterns(width);
    expect(new Set(codes).size).toBe(2 ** width);
    for (const code of codes) {
      expect(code.length).toBe(width);
      for (let i = 0; i < width; i++) {
        const next = flip(code, i);
        expect(codes).toContain(next);
        expect(code[i]).not.toBe(next[i]);
        expect(flip(next, i)).toBe(code);
      }
    }
  }
  expect(patterns(2)).toEqual(['00', '01', '10', '11']);
  expect(() => patterns(5)).toThrow();
  expect(() => flip('02', 1)).toThrow();
  expect(() => flip('01', 2)).toThrow();
});
