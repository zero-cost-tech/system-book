import { expect,test } from 'vitest';
import { readMessage } from '../../src/simulations/message';
import { tasks } from '../../src/content/exercises/tasks';

test('строгий разбор от пустого текста до предела, проверка ошибок и порядка', () => {
  expect(readMessage('11 03 D0 AF 21')).toEqual({urgent:true,text:'Я!',length:3});
  expect(readMessage('10 00')).toEqual({urgent:false,text:'',length:0});
  expect(readMessage('10 FF'+' 41'.repeat(255)).text).toBe('A'.repeat(255));
  for (const bad of ['10 02 C0 80','10 01 D0','10 03 ED A0 80','10 04 F4 90 80 80','10 01 FF']) {
    expect(readMessage(bad).error).toMatch(/UTF-8/);
  }
  for (const bad of ['xx','10','12 00','10 00 01','11 03 41','11 0x','11 1','10 FF'+' 41'.repeat(256)]) {
    expect(readMessage(bad).error).toBeTruthy();
  }
  expect(readMessage('21 03').error).toMatch(/версия/);
});

test('текстовые ключи сверены с кодировкой браузерного стандарта и строгим декодером', () => {
  for (const task of tasks) for (const {question,answer} of task.variants) {
    const text = question.match(/«([^»]*)»/)?.[1] ?? '';
    if (task.id==='count-points') expect([...text]).toHaveLength(Number(answer));
    if (task.id==='count-units') expect([...text].reduce((n,c)=>n+(c.codePointAt(0)!>65535?2:1),0)).toBe(Number(answer));
    if (task.id==='utf-size') expect(new TextEncoder().encode(text).length).toBe(Number(answer));
    if (task.id==='utf-cut') {
      const limit = Number(question.match(/равен (\d+)/)?.[1]);
      const bytes = new TextEncoder().encode(text);
      let longest = 0;
      for (let i=1;i<=limit;i++) {
        try { new TextDecoder('utf-8',{fatal:true}).decode(bytes.slice(0,i)); longest = i; }
        catch { continue; }
      }
      expect(longest).toBe(Number(answer));
    }
    const record = question.split(' — ')[1]?.split('.')[0];
    if (task.id==='message-length') expect(readMessage(record.replace('??',answer)).error).toBeUndefined();
    if (task.id==='message-check') {
      const error = readMessage(record).error;
      const reason = !error?'Принять':error.includes('версия')?'Версия':error.includes('резервные')?'Резерв':
        error.includes('Длина')?'Длина':'Текст';
      expect(reason).toBe(answer);
    }
  }
});
