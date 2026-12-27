import { expect, test } from 'vitest';
import { tasks } from '../../src/content/exercises/tasks';
import { grade, problemFor } from '../../src/learning/grade';

test('выбор воспроизводим, помощь меняет свидетельство, ошибку не засчитываем', () => {
  for (const task of tasks) {
    for (const [seed, problem] of task.variants.entries()) {
      expect(problemFor(task, seed + task.variants.length)).toEqual(problem);
      expect(problemFor(task, seed + 1).question).not.toEqual(problem.question);
      expect(grade(task, seed, ' '+problem.answer, 0).independent).toBe(true);
      expect(grade(task, seed, problem.answer, 4)).toMatchObject({correct:true, independent:false});
      expect(grade(task, seed, problem.options?.find(s => s !== problem.answer) ?? '?', 0).correct).toBe(false);
    }
  }
  expect(() => grade(tasks[0], 0, '  ', 0)).toThrow();
  expect(() => grade(tasks[0], 0, '8', 5)).toThrow();
  expect(() => problemFor(tasks[0], -1)).toThrow();
});

test('независимая сверка кодов с полным перечислением и нижней границей', () => {
  for (const task of tasks.filter(t => t.concept === 'bits')) {
    for (const problem of task.variants) {
      const n = Number(problem.question.match(/\d+/)?.[0]);
      const answer = Number(problem.answer);
      if (task.kind === 'practice') {
        let codes = [''];
        for (let i=0; i<n; i++) codes = codes.flatMap(code => [code+'0',code+'1']);
        expect(new Set(codes).size).toBe(answer);
      } else {
        expect(2 ** answer).toBeGreaterThanOrEqual(n);
        expect(2 ** (answer - 1)).toBeLessThan(n);
      }
    }
  }
});

test('обе стороны перевода совпадают с числовым значением битов', () => {
  for (const task of tasks.filter(t => t.concept === 'binary')) {
    for (const item of task.variants) {
      const input = item.question.match(/\d+/)?.[0] ?? '';
      const [bits, decimal] = task.kind === 'practice' ? [input,item.answer] : [item.answer,input];
      expect(bits).toMatch(/^[01]{4}$/);
      expect(parseInt(bits,2)).toBe(Number(decimal));
    }
  }
});
