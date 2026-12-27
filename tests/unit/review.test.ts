import { expect, test } from 'vitest';
import { tasks } from '../../src/content/exercises/tasks';
import { grade, problemFor } from '../../src/learning/grade';
import { day, review } from '../../src/learning/review';

const start = Date.UTC(2028, 1, 28, 23, 58);
function attempt(days: number, index = 1, hints = 0) {
  const task = tasks[index];
  return { ...grade(task, days, problemFor(task, days).answer, hints), lessonVersion: 1, at: start + days * day };
}
const pair = [attempt(0,0),attempt(0)];

test('визит, подсказка и ранняя пересдача не дают освоения', () => {
  expect(review([],start).status).toBe('Не начато');
  expect(review([],start,true).status).toBe('Изучение');
  expect(review([attempt(0,0,1),attempt(0)],start).completed).toBe(false);
  expect(review([...pair,attempt(0)],start)).toMatchObject({status:'Практика',due:start+day,recalls:0});
  expect(review(pair,start+day-1).overdue).toBe(false);
  expect(review(pair,start+day).overdue).toBe(true);
});
test('позднее воспроизведение сдвигает срок один раз, ошибка сбрасывает интервал', () => {
  const results = [...pair,attempt(4)];
  expect(review(results,start+4*day)).toMatchObject({status:'Освоено',due:start+7*day,recalls:1});
  for (const [at,next] of [[7,14],[14,28],[28,58],[58,118],[118,178]]) {
    results.push(attempt(at));
    expect(review(results,start+at*day).due).toBe(start+next*day);
  }
  results.push({...attempt(178),independent:false,correct:false});
  expect(review(results,start+178*day)).toMatchObject({status:'Пора повторить',failedRecall:true,recalls:0,due:start+179*day});
});
test('два несамостоятельных ответа из восьми ниже порога, один выше', () => {
  const results = [attempt(0,0,2),attempt(0,0,1),...pair,...pair,attempt(1),attempt(1)];
  expect(review(results,start+day)).toMatchObject({status:'Практика',score:.75});
  expect(review([...results,attempt(1)],start+day)).toMatchObject({status:'Освоено',score:.875});
});
test('первый самостоятельный контроль после подсказки начинает интервал, даже если прошли сутки', () => {
  const results = [attempt(0,0,1), ...Array.from({length:6},()=>attempt(0,0)), attempt(1)];
  expect(review(results,start+day)).toMatchObject({
    completed:true,status:'Практика',recalls:0,due:start+2*day,score:.875,
  });
  expect(review([...results,attempt(2)],start+2*day)).toMatchObject({status:'Освоено',recalls:1});
});
