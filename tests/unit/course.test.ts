import { expect, test } from 'vitest';
import { compileCourse, course, modules, type Module } from '../../src/content/curriculum/course';

test('канонический путь охватывает все модули, каждое введение доступно до использования', () => {
  expect(modules.map(x => x.id)).toEqual(Array.from({length:27}, (_,i) => 'm' + String(i+1).padStart(2,'0')));
  const previous = new Set<string>();
  for (const lesson of course) {
    for (const dep of [...lesson.requires, ...lesson.reviews]) expect(previous.has(dep)).toBe(true);
    expect(previous.has(lesson.concept)).toBe(false);
    previous.add(lesson.concept);
  }
  const used = new Set(course.flatMap(x => [...x.requires, ...x.reviews]));
  expect(course.filter(x => !used.has(x.concept)).map(x => x.concept)).toEqual(["defense"]);
  expect(course.filter(x => x.reviews.includes('locality')).map(x => x.concept))
    .toEqual(expect.arrayContaining(['arrays','arenas','profile']));
});

test('отклоняем цикл, неизвестный возврат, повтор модуля и темы', () => {
  const cyclic: Module = {id:'m01',title:'Тема', units:[
    ['a','А','Первое',['b']], ['b','Б','Второе',['a']],
  ]};
  expect(() => compileCourse([cyclic])).toThrow(/ранее/);
  expect(() => compileCourse([{...cyclic, units:[['a','А','Цель',[],['missing']]]}])).toThrow(/missing/);
  expect(() => compileCourse([modules[0], modules[0]])).toThrow(/модуль/);
  expect(() => compileCourse([modules[0], {...modules[0],id:'m99'}])).toThrow(/bits/);
});
