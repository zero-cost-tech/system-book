import { asyncIo } from '../../src/content/exercises/async-io';
import { expect,test } from 'vitest';
import { cancelTrace,pressureTrace,pollTrace,completionTrace,futureTrace,receiveTrace,noticeTrace,reactorTrace } from '../../src/simulations/async-io';

test('возврат из recv зависит от режима до прихода данных и от остатка после конца передачи',()=>{
  for(const blocking of [true,false]) for(const empty of [true,false]) for(const limit of [1,2,3,4]){
    const steps=receiveTrace(blocking,limit,empty);
    expect(steps[1].result).toBe(blocking?'ждёт':'EAGAIN');
    const data=empty?'':'ABC';
    for(const s of steps.slice(2)) expect(s.received+s.queue).toBe(data);
    expect(steps.at(-1)).toMatchObject({ended:true,result:'0',received:data,calls:Math.ceil(data.length/limit)+(blocking?1:2)});
    expect(steps.slice(3,-1).every(s=>Number(s.result)>0&&Number(s.result)<=limit)).toBe(true);
  }
  for(const n of [0,5,NaN,1.5]) expect(()=>receiveTrace(true,n,false)).toThrow();
});
test('уведомление о готовности не резервирует данные, завершение сообщает о состоявшемся переносе',()=>{
  for(const completion of [true,false]) for(const rival of [true,false]){
    const steps=noticeTrace(completion,rival);
    for(const s of steps.slice(1)) expect(s.queue+s.other+s.buffer).toBe('AB');
    expect(steps[2].buffer).toBe(completion?'AB':'');
    expect(steps.at(-1)?.buffer).toBe(completion||!rival?'AB':'');
    expect(steps.at(-1)?.notice).toBe(completion?'результат 2':rival?'EAGAIN':'recv → 2');
  }
});
test('отдельные автоматы разбора при чередовании, возврат к хвосту и обнаружение обрыва',()=>{
  for(const n of [1,2,3]) for(const cut of [true,false]){
    const steps=reactorTrace(n,cut);
    expect(steps.slice(1,5).map(s=>s.active)).toEqual(['A','B','A','B']);
    for(let i=1;i<steps.length;i++){
      const s=steps[i],other=s.active==='A'?'B':'A';
      expect(s[other]).toEqual(steps[i-1][other]);
      expect(s.chunk.length).toBeLessThanOrEqual(n);
    }
    expect(steps.at(-1)).toMatchObject({ready:[],A:{body:cut?'XY':'XYZ',status:cut?'обрыв':'конец'},B:{body:'KL',status:'конец'}});
  }
  for(const n of [0,4,0.5,NaN]) expect(()=>reactorTrace(n,false)).toThrow();
});
function checkAnswers(id:string,answers:string[]){
  expect(asyncIo.find(t=>t.id===id)?.variants.map(v=>v.answer)).toEqual(answers);
}

test('ключи ожидания, гонки читателей и очерёдности двух записей',()=>{
  const eof='Вернёт 0',again='Вернёт −1 с EAGAIN';
  checkAnswers('receive-empty',[again,eof,eof,again,'Будет ждать',eof]);
  checkAnswers('receive-tail',['3 2','2 2','1 EAGAIN','2 0','4 3','3 0']);
  checkAnswers('notice-owner',['4 0','0 3','2 0','0 5','0 1','7 0']);
  const already='Использовать уже заполненный буфер',tryLater='Вызвать recv и вернуться к ожиданию после EAGAIN';
  const some='Вызвать recv и обработать положительный результат';
  checkAnswers('notice-race',[tryLater,already,some,already,some,tryLater]);
  checkAnswers('reactor-state',['2 1','1 2','0 3','3 0','0 0','3 1']);
  checkAnswers('reactor-turn',['A 3','A 5','B 4','A 1','A 3','B 10']);
});
test('повтор уровня, отсутствие нового изменения, локальное продолжение до EAGAIN',()=>{
  for(const mode of ['level','edge','filter','clear'] as const) for(const resume of [true,false]){
    for(let n=1;n<=5;n++){
      const trace=pollTrace(mode,n,resume),last=trace.at(-1)!;
      for(const row of trace) expect(row.received+row.queue).toBe('ABCDE');
      const repeat=!resume&&(mode==='level'||mode==='filter');
      expect(last.events).toBe(repeat?Math.ceil(5/n):1);
      expect(last.queue).toBe(resume||repeat?'':'ABCDE'.slice(n));
      expect(last.action).toBe(resume?'EAGAIN':'пауза');
    }
  }
  for(const n of [0,1.3,NaN,6]) expect(()=>pollTrace('level',n,true)).toThrow();
});
test('CQE принадлежат запросам по меткам независимо от порядка, частичного приёма и ошибки',()=>{
  for(const reverse of [false,true]) for(const outcome of ['short','error','eof'] as const){
    const trace=completionTrace(reverse,outcome);
    expect(trace[3].cq.map(e=>e.id)).toEqual(reverse?[42,17]:[17,42]);
    expect(trace[3].results).toEqual({});
    expect(trace[4].pending).toEqual([reverse?17:42]);
    expect(trace[5]).toMatchObject({pending:[],cq:[],results:{17:'4',42:outcome==='short'?'2':outcome==='eof'?'0':'−EIO'}});
  }
});
test('приостановка сохраняет сумму, ошибка обходит сложение и готовность не равна выполнению',()=>{
  for(let n=0;n<=8;n++){
    const later=futureTrace('later',n),early=futureTrace('early',n),failed=futureTrace('failure',n);
    expect(later[3]).toMatchObject({line:2,task:'в очереди',future:'значение 3',total:n});
    expect(later[4]).toEqual(early[2]);
    expect(later[4].total).toBe(n+3);
    expect(failed[4]).toMatchObject({line:4,task:'отказ',total:n});
  }
  for(const n of [-1,0.2,9,NaN]) expect(()=>futureTrace('later',n)).toThrow();
});
test('ключи обработки остатка, результатов чтения и продолжений',()=>{
  checkAnswers('poll-repeat',['0 3','0 5','0 4','0 0','0 3','0 3']);
  checkAnswers('poll-budget',['6 1','3 1','2 1','6 1','4 1','3 1']);
  checkAnswers('match-cqe',['3 7','5 0','0 4','1 3','4 8','8 2']);
  checkAnswers('completion-tail',['53 5','конец','ошибка','готово','66 5','ошибка']);
  checkAnswers('future-save',['3 8','4 6','6 7','0 8','7 10','5 11']);
  checkAnswers('future-fail',['2 8','1 5','2 6','2 4','2 14','1 0']);
});
test('истечение срока не освобождает буфер, исходное завершение обрабатывается ровно один раз',()=>{
  for(const mode of ['won','late','busy'] as const) for(const first of [true,false]){
    const steps=cancelTrace(mode,first);
    expect(steps.slice(1).every(s=>s.expired)).toBe(true);
    expect(steps[3].active).toBe(first?17:91);
    expect(steps.filter((s,i)=>s.released&&!steps[i-1].released)).toHaveLength(1);
    expect(steps.findIndex(s=>s.released)).toBe(steps.findIndex(s=>s.read!=='в работе')+1);
    expect(steps.at(-1)).toMatchObject({read:mode==='won'?'−ECANCELED':'2 Б',
      cancel:mode==='won'?'0':mode==='late'?'−ENOENT':'−EALREADY',released:true});
  }
});
test('во всех 168 режимах обратного давления соблюдены ёмкость, граница записи и порядок байтов',()=>{
  for(let cap=2;cap<=8;cap++) for(let limit=1;limit<=4;limit++) for(const period of [1,2,3]) for(const cut of [false,true]){
    const steps=pressureTrace(cap,limit,period,cut);
    expect(steps.length).toBeLessThan(60);
    for(const s of steps){
      expect(s.queue.length+s.reserved).toBeLessThanOrEqual(cap);
      expect(s.consumed+s.queue+s.left).toBe(cut?'ABCDEFGHIJK':'ABCDEFGHIJKL');
      expect(s.consumed.length%2).toBe(0);
      if(s.action==='пауза') expect(s.queue).toHaveLength(cap);
    }
    expect(steps.at(-1)).toMatchObject({eof:true,reserved:0,queue:cut?'K':'',consumed:cut?'ABCDEFGHIJ':'ABCDEFGHIJKL',
      action:cut?'обрыв':'готово'});
  }
  for(const n of [0,1.3,NaN,9]){
    expect(()=>pressureTrace(n,1,1,false)).toThrow();
    expect(()=>pressureTrace(2,n,1,false)).toThrow();
    expect(()=>pressureTrace(2,1,n,false)).toThrow();
  }
  expect(()=>pressureTrace(1,1,1,false)).toThrow();
});
test('ключи двух видов завершений и возврата свободного места',()=>{
  const read='Чтение, можно',cancel='Отмена, нельзя';
  checkAnswers('cancel-target',[cancel,read,cancel,read,cancel,read]);
  checkAnswers('cancel-pool',['1 2','4 1','0 4','2 4','3 0','4 3']);
  checkAnswers('reserve-room',['3 3','0 0','4 3','1 1','5 5','5 4']);
  checkAnswers('pressure-return',['1 5','3 2','0 4','6 2','3 4','1 5']);
});
test('ёмкость меняет число пауз, но в разобранном опыте сохраняется такт последней выдачи',()=>{
  for(const [capacity,pauses] of [[4,4],[8,1]]){
    const steps=pressureTrace(capacity,3,2,false);
    expect(steps.at(-1)?.pauses).toBe(pauses);
    expect(steps.filter(s=>s.action==='обработка').at(-1)?.tick).toBe(12);
    expect(Math.max(...steps.map(s=>s.queue.length+s.reserved))).toBe(capacity);
  }
  expect(pressureTrace(3,4,3,true).at(-1)).toMatchObject({pauses:9,tick:15,queue:'K'});
});
