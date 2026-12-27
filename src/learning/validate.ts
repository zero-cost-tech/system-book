import { course } from '../content/curriculum/course';
import type { Task } from '../content/exercises/tasks';

export function validateContent(ids: string[], tasks: Task[]) {
  const available = course.filter(lesson => ids.includes(lesson.id));
  if (!ids.length || available.length !== ids.length) throw new Error('Проверьте ID уроков');
  const concepts = new Set(available.map(lesson => lesson.concept));
  const keys = new Set<string>();
  for (const task of tasks) {
    if (!/^[a-z][a-z0-9-]*$/.test(task.id) || keys.has(task.id) || !concepts.has(task.concept)
      || !Number.isSafeInteger(task.version) || task.version < 1 || task.variants.length < 2) {
      throw new Error(`Проверьте задание ${task.id}`);
    }
    keys.add(task.id);
    for (const { question, hints, answer, solution, options } of task.variants) {
      if ([question, ...hints, answer, solution, ...options ?? []].some(s => !s.trim()) ||
        (options && (!options.includes(answer) || new Set(options).size !== options.length || options.length < 2))) {
        throw new Error(`Проверьте ключ и разбор ${task.id}`);
      }
    }
  }
  for (const unit of available) {
    for (const dep of [...unit.requires, ...unit.reviews]) {
      if (!concepts.has(dep)) throw new Error(`${unit.id}: нужен текст ${dep}`);
    }
    for (const kind of ['practice','assessment']) {
      if (!tasks.some(t => t.concept === unit.concept && t.kind === kind)) {
        throw new Error(`${unit.id}: отсутствует ${kind}`);
      }
    }
  }
  return available;
}
