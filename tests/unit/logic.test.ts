import { expect,test } from 'vitest';
import { truth } from '../../src/simulations/logic';

test('таблицы одно- и двухвходовых элементов', () => {
  for (const [op,expected] of [['И','0001'],['ИЛИ','0111'],['Искл. ИЛИ','0110'],['НЕ','10']] as const) {
    expect(truth('single',op).map(row=>Number(row.values[0][1])).join('')).toBe(expected);
  }
});

test('проверяем все входы составных схем по спецификации', () => {
  for (const kind of ['pair','select','adder'] as const) {
    const rows = truth(kind,'И');
    expect(rows.length).toBe(8);
    for (const {input,values} of rows) {
      const [a,b,c] = input.split('').map(Number);
      const [first,second,third] = values.map(pair => Number(pair[1]));
      if (kind==='pair') expect(second).toBe(Math.max(a*b,c));
      if (kind==='select') {
        expect(first*second).toBe(0);
        expect(third).toBe([a,b][c]);
      }
      if (kind==='adder') expect(second + 2*third).toBe(a+b+c);
    }
  }
});

import { logic } from '../../src/content/exercises/logic';
import { gate, type Gate } from '../../src/simulations/logic';

test('ключи трёх схем совпадают с таблицами после вычисления каждого пути', () => {
  for (const task of logic) for (const {question,answer} of task.variants) {
    const name = question.match(/«([^»]*)»/)?.[1] ?? '';
    const op:Gate = name==='И'?'И':name==='ИЛИ'?'ИЛИ':'Искл. ИЛИ';
    if (task.id==='gate-column') expect(truth('pair','И').map(row=>Number(gate(op,row.values[0][1],row.input[2]==='1'))).join('')).toBe(answer);
    if (task.id==='gate-difference') expect(truth('single',op).slice(2).map(row=>Number(row.values[0][1])).join('')).toBe(answer);
    if (task.id==='gate-path') {
      const bits = question.match(/[01]{2}/)?.[0] ?? '';
      const t = bits[1]==='0';
      expect(answer).toBe(''+Number(t)+Number(t && bits[0]==='1'));
    }
    if (task.id==='recover-rule') {
      const column = ['00','01','10','11'].map(pair => {
        if (answer==='НЕ (A ИЛИ B)') return Number(pair==='00');
        return Number(gate(answer==='A И B'?'И':answer==='A ИЛИ B'?'ИЛИ':'Искл. ИЛИ',pair[0]==='1',pair[1]==='1'));
      }).join('');
      expect(question).toContain(column);
    }
  }
});
test('передача выбранных битов и арифметика переносов', () => {
  for (const task of logic) for (const {question,answer} of task.variants) {
    const abc = question.match(/ABC = ([01]{3})/)?.[1];
    if (task.id==='carry-pair' || task.id==='select-path') {
      const row = truth(task.concept==='adder'?'adder':'select','И').find(row=>row.input===abc)!;
      const v = row.values.map(pair=>Number(pair[1]));
      expect(answer).toBe(task.concept==='adder'?String(v[2])+v[1]:v.join(''));
    }
    if (task.id==='source-index') {
      const codes = question.match(/[01]{4}/g)!;
      const [high,low] = question.slice(-3,-1).split('');
      expect(answer).toBe(codes[Number(high)*2+Number(low)]);
    }
    if (task.id==='ripple') {
      const [a,b] = question.match(/[01]{3}/g)!.map(x=>Number.parseInt(x,2));
      const [c,result] = answer.split(' ');
      expect(Number.parseInt(result,2)).toBe((a+b)%8);
      for (let i=0;i<3;i++) {
        const m = 2**(i+1);
        expect(Number(c[i])).toBe(Number(a%m+b%m>=m));
      }
    }
  }
});

test('строки таблицы и критический путь',()=>{
  for (const task of logic) for (const item of task.variants) {
    if (task.id==='truth-rows') {
      const n = Number(item.question.match(/\d+/)?.[0]);
      let words = [''];
      for (let i=0;i<n;i++) words = words.flatMap(word=>[word+'0',word+'1']);
      expect(new Set(words).size).toBe(Number(item.answer));
    }
    if (task.id==='gate-delay') {
      const [a,b] = item.question.match(/\d+/g)!.map(Number);
      expect(Number(item.answer)).toBe(Math.max(a+b,b));
    }
  }
});
