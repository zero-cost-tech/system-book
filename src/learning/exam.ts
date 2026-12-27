import type { Task } from '../content/exercises/tasks';
import { grade } from './grade';
import type { Attempt } from './review';

export interface ExamItem {
  task: Task;
  lessonId: string;
  lessonVersion: number;
  integration: boolean;
}

export function finishExam(items: ExamItem[], seed:number, answers:string[], at:number) {
  if (!items.length || items.length !== answers.length) throw new Error('Проверьте все ответы.');
  return items.map(({task,lessonVersion},i) => ({
    ...grade(task,seed,answers[i],0),at,lessonVersion,
  }));
}

export function examHistory(attempts:Attempt[]) {
  return Array.from(Map.groupBy(attempts,a => a.seed), ([seed,answers]) => ({
    seed, total:answers.length, correct:answers.filter(a => a.independent).length, at:answers[0].at,
  }));
}
