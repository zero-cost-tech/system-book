import { processes } from '../../src/content/exercises/processes';
import { test,expect } from 'vitest';
import { signalTrace } from '../../src/simulations/signals';

test('стандартный сигнал для одного потока — серии, выдача, слияние, маска и завершение',()=>{
  for(let n=1;n<=5;n++) for (const blocked of [false,true]) for (const handler of [false,true]) {
    const t=signalTrace(n,blocked,handler);
    const count=blocked?2:n+1;
    expect(t.at(-1)).toMatchObject({
      delivered:handler?count:1,calls:handler?count:0,sent:handler?n+1:blocked?n:1,
      alive:handler,masked:false,pending:false,
    });
    expect(t.every(s=>!s.masked || s.delivered===0)).toBe(true);
    expect(t.every(s=>s.sent>=s.delivered && s.delivered>=s.calls)).toBe(true);
    expect(t.slice(0,-1).every(s=>s.alive)).toBe(true);
    if(blocked) expect(t[2*n+1]).toMatchObject({masked:false,pending:true,calls:0});
    expect(t.length).toBeLessThanOrEqual(15);
  }
  for (const n of [-1,0,6,0.5]) expect(()=>signalTrace(n,false,true)).toThrow();
});
test('варианты подсчёта соответствуют полной трассе сигналов',()=>{
  for (const {id,variants} of processes.filter(t=>t.concept==='signals')) for (const {question,answer} of variants) {
    const n=Number(question.match(/(?:серии |Серия из )(\d+)/)![1]);
    const end=signalTrace(n,question.includes('закрыта') || question.includes('заблокирована'),!question.includes('по умолчанию')).at(-1)!;
    expect(answer).toBe((id==='signal-default'?[end.sent,end.delivered,end.calls]:[end.sent,end.calls]).join(' '));
  }
});
