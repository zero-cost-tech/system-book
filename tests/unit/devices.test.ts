import { kernel } from '../../src/content/exercises/kernel';
import { test,expect } from 'vitest';
import { driverTrace,handleTrace,type HandleAction } from '../../src/simulations/devices';

test('дубликат переживает освобождение номера, новое открытие имеет собственную запись',()=>{
  const t=handleTrace([{op:'dup',fd:3},{op:'close',fd:3},{op:'open',resource:'log'},{op:'read',fd:3},{op:'read',fd:4}]);
  expect(t[1].slots[0]).toBe(t[1].slots[1]);
  expect(t[2].slots[0]).toBeNull();
  expect(t[3].slots.map(d=>d?.resource)).toEqual(['log','sensor',undefined]);
  expect(t[3].slots[0]).not.toBe(t[0].slots[0]);
  expect(t[4].ok).toBe(false);
  expect(t[5].ok).toBe(true);
  expect(t[0].slots[1]).toBeNull();
  expect(handleTrace([{op:'open',resource:'sensor'}])[1].slots[1]).toMatchObject({id:2});
});
test('свободный номер, заполнение, предел истории и неизменность при отказе',()=>{
  const duplicate:HandleAction={op:'dup',fd:3};
  for (const op of ['read','close','dup'] as const) {
    const trace=handleTrace([{op,fd:4}]);
    expect(trace[1]).toMatchObject({slots:trace[0].slots,ok:false});
    expect(()=>handleTrace([{op,fd:2}])).toThrow();
  }
  const full=handleTrace(Array(24).fill(duplicate));
  expect(full[2].slots.every(d=>d===full[0].slots[0])).toBe(true);
  expect(full.slice(3).every(s=>!s.ok)).toBe(true);
  expect(()=>handleTrace(Array(25).fill(duplicate))).toThrow();
});
test('отказ до отправки, границы ожидания, точные проверки и сигнал только в одном режиме',()=>{
  for (const f of [3,4,5]) for (let delay=1;delay<=4;delay++) for (const poll of [false,true]) for (const broken of [false,true]) {
    const t=driverTrace(f,delay,poll,broken);
    const end=t.at(-1)!;
    if (f!==3) {
      expect(t.map(e=>e.stage)).toEqual(['app','kernel','app']);
      expect(end).toMatchObject({t:0,checks:0,signals:0,answer:null});
    } else {
      expect(end).toMatchObject({t:delay,checks:poll?delay:1,signals:poll?0:1,answer:broken?null:37});
      expect(t.find(e=>e.stage==='device')).toBeDefined();
      expect(t.slice(0,-1).every(e=>e.answer===null)).toBe(true);
      expect(t.every((e,i)=>e.t>=(t[i-1]?.t??0))).toBe(true);
    }
  }
  for(const d of [0,5,1.5]) expect(()=>driverTrace(3,d,true,false)).toThrow();
});
test('варианты использования номеров и завершения операции по трассе',()=>{
  for (const {id,variants} of kernel) for (const {question,answer} of variants) {
    if (id==='handle-count' || id==='handle-right') {
      const ops=question.split(' — ')[1].split('.')[0].split(', ');
      const actions=ops.map((op):HandleAction=>op.startsWith('открыть')?
        {op:'open',resource:op.endsWith('журнал')?'log':'sensor'}:
        {op:op.startsWith('закрыть')?'close':'dup',fd:Number(op.at(-1))});
      const slots=handleTrace(actions).at(-1)!.slots;
      const used=slots.filter(Boolean);
      if (id==='handle-count') expect(answer).toBe([used.length,new Set(used).size].join(' '));
      else {
        const d=slots[Number(question.match(/через (\d)/)![1])-3];
        expect(answer).toBe(!d?'свободно':d.resource==='log'?'запрет':'37');
      }
    }
    if (id==='driver-polls') {
      const delay=Number(question.match(/\d+/)![0]);
      const irq=driverTrace(3,delay,false,false).at(-1)!;
      expect(answer).toBe([driverTrace(3,delay,true,false).at(-1)!.checks,irq.checks,irq.signals].join(' '));
    }
    if (id==='driver-path') {
      const [fd,,,,delay]=question.match(/\d+/g)!.map(Number);
      const end=driverTrace(fd,delay,question.includes('опрос'),question.includes('со сбоем')).at(-1)!;
      expect(answer).toBe([end.checks,end.signals,end.answer??'нет'].join(' '));
    }
  }
});
