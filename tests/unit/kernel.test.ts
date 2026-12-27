import { kernel } from '../../src/content/exercises/kernel';
import { expect,test } from 'vitest';
import { boundary,readSensor } from '../../src/simulations/kernel';

test('обычная команда, запрещённая операция и переход с сохранением причины',()=>{
  for (let pc=0;pc<=96;pc+=4) {
    const local=boundary('ordinary',pc);
    expect(local.every(f=>f.mode==='user' && f.saved===null)).toBe(true);
    expect(local.at(-1)).toMatchObject({pc:pc+4,result:5});
    expect(boundary('protected',pc).at(-1)).toMatchObject({mode:'kernel',result:null,stopped:true,saved:pc});
    for (const cause of ['request','fault','interrupt'] as const) {
      const t=boundary(cause,pc);
      expect(t[1].pc).toBe({request:120,fault:140,interrupt:160}[cause]);
      expect(t[1].saved).toBe(cause==='request'?pc+4:pc);
      expect(t[2].saved).toBe(t[1].saved);
      expect(t[3]).toMatchObject({mode:'user',pc:t[1].saved,saved:null});
      if (cause==='fault') expect(t[4]).toMatchObject({result:9,pc:pc+4});
    }
  }
  for (const n of [-4,100,2,NaN]) expect(()=>boundary('fault',n)).toThrow();
});
test('порядок проверок и граница полномочий запроса, чтение не раскрывается при отказе',()=>{
  for (let op=0;op<16;op++) for (let id=0;id<16;id++) for (const yes of [true,false]) {
    const trace=boundary('request',8,op,id,yes);
    const expected=op!==7?-1:id!==2?-2:!yes?-3:37;
    expect(trace.map(f=>f.result)).toEqual([null,null,expected,expected]);
    expect(trace.at(-1)).toMatchObject({mode:'user',pc:12,stopped:false});
  }
  for (const n of [-1,1.1,16]) expect(()=>readSensor(n,2,true)).toThrow();
});
test('сценарии возврата и датчика сверены с обработчиком, сверка соглашения о вызове',()=>{
  const fields:Record<string,string[]>={'arm64':['X3','W8','X0'],'x86-64':['R10','EAX','RAX']};
  for (const {id,variants} of kernel) for (const {question,answer} of variants) {
    if (id==='resume-pc') {
      const pc=Number(question.match(/\d+/)![0]);
      const causes=['request','fault','interrupt'] as const;
      expect(answer).toBe(causes.map(c=>boundary(c,pc)[3].pc).join(' '));
    }
    if (id==='sensor-result') {
      const [op,sensor]=question.match(/\d+/g)!.map(Number);
      expect(answer).toBe(String(boundary('request',20,op,sensor,question.includes('чтения есть')).at(-1)?.result));
    }
    if (id==='syscall-field') {
      const arch=question.split(' ')[1].slice(0,-1);
      expect(answer).toBe(fields[arch][question.includes('четвёртый')?0:question.includes('номер')?1:2]);
    }
  }
});
