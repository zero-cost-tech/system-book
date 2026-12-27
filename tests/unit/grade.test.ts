import { expect, test } from 'vitest';
import { currentAttempts } from '../../src/learning/review';
import { exams } from '../../src/content/exercises/exam';
import { tasks } from '../../src/content/exercises/tasks';
import { grade, problemFor } from '../../src/learning/grade';

test('выбор воспроизводим, помощь меняет свидетельство, ошибку не засчитываем', () => {
  for (const task of [...tasks, ...exams.flatMap(exam => exam.integration)]) {
    for (const [seed, problem] of task.variants.entries()) {
      expect(problemFor(task, seed + task.variants.length)).toEqual(problem);
      expect(problemFor(task, seed + 1).question).not.toEqual(problem.question);
      expect(grade(task, seed, ' '+problem.answer, 0).independent).toBe(true);
      expect(grade(task, seed, problem.answer, 4)).toMatchObject({correct:true, independent:false});
      for (const option of problem.options ?? ['?']) {
        expect(grade(task, seed, option, 0).correct).toBe(option === problem.answer);
      }
      if (!problem.options) {
        const pasted = problem.answer.replace(/-(?=\d)/g, '−').replaceAll(' ', '\u00a0');
        expect(grade(task, seed, pasted, 0).independent).toBe(true);
      }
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

test('типографский минус и неразрывные пробелы не меняют числа и разряды', () => {
  const temperature = tasks.find(t => t.id === 'signed-reading')!;
  const result = grade(temperature, 0, '−2', 0);
  expect(result).toMatchObject({answer:'−2', correct:true, evaluator:2});
  const old = {...result, evaluator:1, correct:false, independent:false, at:1, lessonVersion:1};
  const history = [old, {...result, at:2, lessonVersion:1}, {...old, evaluator:3}];
  expect(currentAttempts(history,{version:1,tasks:[temperature]}).map(a => a.correct)).toEqual([false,true]);

  const fields = {...temperature, variants:[{...temperature.variants[0], answer:'00 -2 8'}]};
  expect(grade(fields,0,'00\u00a0−2\u202f8',0).independent).toBe(true);
  for (const wrong of ['0 -2 8','00 2 8','00-28','00 –2 8']) expect(grade(fields,0,wrong,0).correct).toBe(false);
});
