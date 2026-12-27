import type { Task } from '../content/exercises/tasks';

export function problemFor(task: Task, seed: number) {
  if (!Number.isSafeInteger(seed) || seed < 0) throw new RangeError('Неверный номер варианта');
  return task.variants[seed % task.variants.length];
}

export function grade(task: Task, seed: number, reply: string, hints: number) {
  const problem = problemFor(task, seed);
  const answer = reply.trim();
  if (!Number.isInteger(hints) || hints < 0 || hints > 4 || !answer || answer.length > 128 ||
    (problem.options && !problem.options.includes(answer))) throw new RangeError('Проверьте ответ');
  const comparable = problem.options ? answer : answer.replace(/−(?=\d)/g, '-').replace(/[\u00a0\u202f]/g, ' ');
  const correct = comparable.toUpperCase() === problem.answer.toUpperCase();
  return {
    task: task.id, kind: task.kind, version: task.version, evaluator: 2, seed,
    question: problem.question, answer, hints, correct, independent: correct && hints === 0,
  };
}

export type Result = ReturnType<typeof grade>;
