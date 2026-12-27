import type { Attempt } from '../learning/review';

export interface Help {
  task: string;
  version: number;
  seed: number;
  hints: number;
}
export interface RecordData {
  id: string;
  visited: number;
  visits: number;
  note: string;
  bookmark: boolean;
  attempts: Attempt[];
  help: Help[];
}
export function emptyRecord(id: string): RecordData {
  return {id, visited:0, visits:0, note:'', bookmark:false, attempts:[], help:[]};
}

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function natural(value: unknown, min = 0): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= min;
}
function timestamp(value: unknown) {
  return natural(value) && value < 8.63e15;
}
function help(value: unknown): value is Help {
  return object(value) && typeof value.task === 'string' && /^[a-z][a-z0-9-]{0,80}$/.test(value.task)
    && natural(value.version,1) && natural(value.seed) && natural(value.hints) && value.hints <= 4;
}
function attempt(value: unknown): value is Attempt {
  return object(value) && help(value) && timestamp(value.at) && natural(value.lessonVersion,1)
    && natural(value.evaluator,1) && (value.kind === 'assessment' || value.kind === 'practice')
    && typeof value.answer === 'string' && !!value.answer.trim() && value.answer.length <= 128
    && typeof value.question === 'string' && !!value.question.trim()
    && typeof value.correct === 'boolean' && value.independent === (value.correct && !value.hints);
}
function examAttempts(attempts: Attempt[]) {
  let seed = 0;
  const tasks = new Set<string>();
  for (const item of attempts) {
    if (item.seed === seed + 1) {
      seed++;
      tasks.clear();
    }
    if (!seed || item.seed !== seed || item.kind !== 'assessment' || item.hints || tasks.has(item.task)) return false;
    tasks.add(item.task);
  }
  return true;
}
function record(value: unknown): value is RecordData {
  return object(value) && typeof value.id === 'string' && /^m\d{2}\/[a-z][a-z0-9-]{0,80}$/.test(value.id)
    && timestamp(value.visited) && natural(value.visits) && typeof value.bookmark === 'boolean'
    && typeof value.note === 'string' && value.note.length <= 10000
    && Array.isArray(value.attempts) && value.attempts.every(attempt)
    && Array.isArray(value.help) && value.help.every(help)
    && new Set(value.help.map(item => item.task)).size === value.help.length
    && (!value.id.endsWith('/exam') || (!value.help.length && examAttempts(value.attempts)));
}

export function records(input: unknown): RecordData[] {
  if (!Array.isArray(input) || !input.every(record) || new Set(input.map(r => r.id)).size !== input.length) {
    throw new Error('В данных есть повреждённые или повторяющиеся записи.');
  }
  return input;
}

export function toJSON(items: RecordData[]) {
  return JSON.stringify({course:'system-book',format:1,lessons:items});
}

export function fromJSON(input: string, known: string[]) {
  const value: unknown = JSON.parse(input);
  if (!object(value) || value.course !== 'system-book' || value.format !== 1) {
    throw new Error('Неизвестный курс или версия формата. Откройте актуальную версию учебника.');
  }
  const items = records(value.lessons);
  if (items.some(item => !known.includes(item.id))) throw new Error('Файл содержит неизвестный урок.');
  return items;
}
