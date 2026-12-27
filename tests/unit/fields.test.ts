import { expect,test } from 'vitest';
import { operate } from '../../src/simulations/fields';
import { tasks } from '../../src/content/exercises/tasks';

test('маски сохраняют невыбранные биты, знак распространяется, границы проверяются', () => {
  for (let a=0;a<16;a++) {
    for (let b=0;b<16;b++) {
      const off = operate(b,'not',0);
      expect(operate(a,'and',b)+operate(a,'and',off)).toBe(a);
      expect(operate(a,'or',b)).toBe(operate(a,'and',off)+b);
      expect(operate(operate(a,'xor',b),'xor',b)).toBe(a);
    }
    for (let k=0;k<4;k++) {
      expect(operate(a,'left',k)).toBe(a*2**k%16);
      expect(operate(a,'right',k)).toBe(Math.floor(a/2**k));
      expect(operate(a,'sign',k)).toBe((16+Math.floor((a<8?a:a-16)/2**k))%16);
    }
  }
  expect(() => operate(2,'left',4)).toThrow();
});

test('выбор поля сверяется со срезом, маски с моделями', () => {
  for (const task of tasks) for (const {question,answer} of task.variants) {
    const input = question.match(/\d+/)?.[0] ?? '';
    if (task.id==='extract-field') expect(parseInt(input.slice(3,6),2)).toBe(Number(answer));
    if (task.id==='shift-fill') expect(operate(parseInt(input,2),'sign',1)).toBe(parseInt(answer,2));
    if (task.id==='select-mask') expect(operate(parseInt(input,2),'and',6)).toBe(parseInt(answer,2));
    if (task.id==='set-flag') expect(answer.split('').reverse().indexOf('1')).toBe(Number(input));
  }
});
