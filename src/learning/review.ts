import type { Result } from './grade';

export type Attempt = Result & { at: number; lessonVersion: number };
export const day = 86_400_000;
const intervals = [1, 3, 7, 14, 30, 60];

export function review(attempts: Attempt[], now: number, visited = false) {
  let due = 0;
  let recalls = 0;
  let practice = false;
  let assessment = false;
  let hasPair = false;
  let failedRecall = false;
  for (const result of attempts) {
    if (result.kind === 'practice') practice = result.independent;
    else assessment = result.independent;
    if (!result.independent) {
      failedRecall ||= hasPair && (recalls > 0 || result.at >= due);
      recalls = 0;
      due = result.at + day;
    } else if (practice && assessment) {
      if (hasPair) {
        if (result.at < due || result.kind !== 'assessment') continue;
        recalls++;
        failedRecall = false;
      }
      hasPair = true;
      due = result.at + intervals[Math.min(recalls, intervals.length - 1)] * day;
    }
  }
  const recent = attempts.slice(-8);
  const score = recent.filter(item => item.independent).length / Math.max(1, recent.length);
  const completed = practice && assessment;
  const overdue = due > 0 && now >= due;
  const status = overdue || failedRecall ? 'Пора повторить'
    : completed && score >= .85 && recalls > 0 ? 'Освоено'
    : attempts.length ? 'Практика' : visited ? 'Изучение' : 'Не начато';
  return { status, due, overdue, recalls, score, completed, failedRecall };
}

export interface Edition {
  version: number;
  tasks: {id:string;version:number}[];
}

export function currentAttempts(history: Attempt[], edition: Edition) {
  return history.filter(item => item.lessonVersion === edition.version && (item.evaluator === 1 || item.evaluator === 2) &&
    edition.tasks.some(task => task.id === item.task && task.version === item.version));
}
