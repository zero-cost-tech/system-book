import { expect,test } from 'vitest';
import { byte } from '../../src/simulations/byte';
import { tasks } from '../../src/content/exercises/tasks';

test('256 представлений и обе границы знака', () => {
  for (let n=0; n<256; n++) {
    const model = byte(n);
    expect(model.bits.length).toBe(8);
    expect(model.hex.length).toBe(2);
    expect(parseInt(model.bits,2)).toBe(n);
    expect(parseInt(model.hex,16)).toBe(n);
    expect(model.signed).toBe(n < 128 ? n : n - 256);
  }
  for (const bad of [NaN,1.5,-1,256]) expect(() => byte(bad)).toThrow();
});

test('ключи журнала и единиц совпадают с обратным преобразованием', () => {
  for (const task of tasks) {
    for (const {question,answer} of task.variants) {
      if (task.id === 'hex-encode') expect(byte(parseInt(answer,16)).bits).toBe(question.match(/[01]{8}/)?.[0]);
      if (task.id === 'hex-decode') expect(byte(parseInt(answer,2)).hex).toBe(question.split('0x')[1].slice(0,2));
      if (task.id === 'size-bits') expect(Number(answer)/8/1024).toBe(Number(question.match(/\d+/)?.[0]));
      if (task.id === 'buffer-gap') {
        const n = Number(question.match(/\d+/)?.[0]);
        expect(Number(answer)+n*1000).toBe(n*1024);
      }
    }
  }
});
