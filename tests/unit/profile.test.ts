import { expect,test } from 'vitest';
import { emptyRecord, fromJSON, toJSON } from '../../src/storage/profile';
import { grade } from '../../src/learning/grade';
import { tasks } from '../../src/content/exercises/tasks';

const ids = ['m01/bits'];
const attempt = {...grade(tasks[0],0,'8',1), at:1, lessonVersion:1};
const first = {...emptyRecord(ids[0]),attempts:[attempt], note:'<script>1</script>',bookmark:true};

test('при переносе сохраняются текст, помощь и версия ключа без повторной оценки', () => {
  expect(fromJSON(toJSON([first]),ids)).toEqual([first]);
  expect(fromJSON(toJSON([]),ids)).toEqual([]);
});

test('недоверенные и несовместимые данные отклоняются до записи', () => {
  for (const input of ['{','null','{"course":"system-book","format":2,"lessons":[]}',
    toJSON([first,first]),toJSON([{...first,id:'m03/unknown'}]), toJSON([{...first, visits:-2}]),
    toJSON([{...first,attempts:[{...attempt,independent:true}]}]),toJSON([{...first,note:'x'.repeat(10001)}])]) {
    expect(() => fromJSON(input,ids)).toThrow();
  }
});
test('группы экзамена последовательны, без помощи и повторных ответов на один вопрос', () => {
  const id = 'm01/exam';
  const answer = {...attempt, kind:'assessment' as const, seed:1, hints:0, independent:attempt.correct};
  const next = {...answer, seed:2};
  const exam = {...emptyRecord(id),attempts:[answer,next]};
  expect(fromJSON(toJSON([exam]),[id])).toEqual([exam]);
  for (const attempts of [[answer,answer],[next],[{...answer,seed:Number.MAX_SAFE_INTEGER}],
    [{...answer,hints:1,independent:false}],[{...answer,kind:'practice' as const}]]) {
    expect(() => fromJSON(toJSON([{...exam,attempts}]),[id])).toThrow();
  }
  expect(() => fromJSON(toJSON([{...first,help:[attempt,attempt]}]),ids)).toThrow();
});
