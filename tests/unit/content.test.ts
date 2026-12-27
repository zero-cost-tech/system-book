import { expect, test } from 'vitest';
import { tasks } from '../../src/content/exercises/tasks';
import { validateContent } from '../../src/learning/validate';

const first = tasks.filter(task => task.concept === 'bits');
const ids = ['m01/bits'];

test('для каждой цели есть практика и контроль, ссылки и ключи однозначны', () => {
  expect(validateContent(ids, first)).toHaveLength(1);
  expect(() => validateContent(ids, first.slice(0, 1))).toThrow(/assessment/);
  expect(() => validateContent(ids, [...first, first[0]])).toThrow(/count-patterns/);
  expect(() => validateContent(ids, [...first, {...first[0],concept:'missing',id:'extra'}])).toThrow(/extra/);
  expect(() => validateContent(['m01/binary'], first.map(t => ({...t,concept:'binary'})))).toThrow(/bits/);
  const wrong = structuredClone(first);
  wrong[1].variants[0].answer = '42';
  expect(() => validateContent(ids, wrong)).toThrow(/ключ/);
  expect(() => validateContent(ids, [{...first[0], version:0},first[1]])).toThrow(/count-patterns/);
});
