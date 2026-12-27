import { expect,test } from 'vitest';
import { inspectFloat } from '../../src/simulations/float';
import { tasks } from '../../src/content/exercises/tasks';

test('binary32 от субнормального минимума до специальных значений', () => {
  expect(inspectFloat('40B00000')?.value).toBe(5.5);
  expect(inspectFloat('C0B00000')?.value).toBe(-5.5);
  expect(inspectFloat('80000000')?.value).toBe(-0);
  expect(inspectFloat('00000001')?.value).toBe(2**-149);
  expect(inspectFloat('7F800000')?.value).toBe(Infinity);
  expect(inspectFloat('7F800001')?.value).toBeNaN();
  for (const bad of ['F','0011223Z','001122334','1234567 ']) expect(inspectFloat(bad)).toBeUndefined();
});

test('точные остатки, коды порядка, классификация и ничьи при округлении', () => {
  for (const task of tasks) for (const {question,answer} of task.variants) {
    const [n,d] = (question.match(/\d+/g) ?? []).map(Number);
    if (task.id==='fraction-end') {
      let remainder = n;
      for (let i=0;i<8;i++) remainder = remainder*2%d;
      expect(answer==='Да').toBe(remainder===0);
    }
    if (task.id==='fraction-sum') {
      const digits = question.split(',')[1].slice(0,3);
      expect(Number(answer)).toBe(Number(digits[0])*4+Number(digits[1])*2+Number(digits[2]));
    }
    if (task.id==='decode-power') {
      const view = new DataView(new ArrayBuffer(4));
      view.setFloat32(0,2**Number(answer));
      expect(view.getUint32(0)>>>23).toBe(d);
    }
    if (task.id==='classify-float') expect(inspectFloat(question.match(/[0-9A-F]{8}/)?.[0] ?? '')?.kind).toBe(answer);
    // At 2^24 binary32 has the same spacing of two as this toy interval.
    if (task.id==='small-grid') expect(Number(answer)).toBe(Math.fround(2**24+n)-2**24);
    if (task.id==='small-increment') expect(Number(answer)).toBe(Math.fround(n+1)-n);
  }
});
