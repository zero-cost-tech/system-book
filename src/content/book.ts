import { getCollection } from 'astro:content';
import { tasks } from './exercises/tasks';
import { validateContent } from '../learning/validate';

export async function readBook() {
  const entries = await getCollection('lessons');
  const available = validateContent(entries.map(entry => entry.id), tasks);
  return available.map(lesson => {
    const entry = entries.find(item => item.id === lesson.id);
    if (!entry || !entry.body?.trim()) throw new Error(`Нет текста ${lesson.id}`);
    return { ...lesson, ...entry.data, entry, tasks: tasks.filter(task => task.concept === lesson.concept) };
  });
}
