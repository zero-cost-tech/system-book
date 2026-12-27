import {reliabilityTasks} from '../../src/content/exercises/reliability';
import {expect,test} from 'vitest';
import {crashMatrix,integrityTrace,retryTrace,cleanupTrace,outcomeTrace,reportTrace,resources} from '../../src/simulations/reliability';

test('ошибка упаковки не меняет принятый префикс, прерывание до записи допускает повтор',()=>{
  for(const n of [1,2,3,4]) for(const fault of ['none','error','stall','interrupt'] as const) for(const keep of [false,true]){
    const t=reportTrace(n,fault,keep);
    const failed=fault==='error'||fault==='stall';
    const accepted=failed?n:6;
    const cause=failed?(fault==='error'?'ENOSPC':'Нет продвижения'):'';
    expect(t.at(-2)).toMatchObject({stage:'Буфер',reported:accepted,cause});
    expect(t.at(-1)).toMatchObject({stage:'Импорт',data:'ABCDEF'.slice(0,accepted),left:6-accepted,
      reported:failed&&!keep?null:accepted,cause:keep?cause:''});
    if(fault==='interrupt') expect(t[2].data).toEqual(t[1].data);
  }
  expect(()=>reportTrace(5,'error',true)).toThrow();
});

test('после любого выхода освобождаем только полученные ресурсы по одному, сохраняя обе ошибки',()=>{
  for(let stop=0;stop<=4;stop++) for(const fail of [true,false]){
    const t=cleanupTrace(stop,fail);
    const held=resources.slice(0,stop);
    expect(t.map(s=>s.held.length)).toEqual([...Array.from({length:held.length+1},(_,i)=>i),...Array.from({length:held.length+1},(_,i)=>held.length-i)]);
    for(const s of t) expect(s.held).toEqual(held.slice(0,s.held.length));
    const close=fail&&stop>0;
    expect(t.at(-1)).toMatchObject({held:[],primary:['Открытие','Выделение','Захват','Запись',close?'Закрытие':''][stop],secondary:close&&stop<4?'Закрытие':''});
  }
  for(const n of [-1,5,0.5,NaN]) expect(()=>cleanupTrace(n,false)).toThrow();
});

test('до срока наблюдения совпадают при разных эффектах, после срока возможна поздняя работа',()=>{
  for(let d=20;d<=50;d++) for(const loss of ['request','reply','none'] as const){
    const t=outcomeTrace(loss,d);
    expect(t.every((s,i)=>i===0||t[i-1].time<s.time)).toBe(true);
    const success=d>=34&&loss==='none';
    expect(t.find(s=>s.timedOut||s.received)).toMatchObject({time:success?34:d,free:d>=25&&loss!=='request'?9:10});
    expect(t.at(-1)).toMatchObject({free:loss==='request'?10:9,received:success,timedOut:!success,client:success?'Успех':'Исход неизвестен'});
  }
  for(const d of [19,51,21.5,Infinity]) expect(()=>outcomeTrace('none',d)).toThrow();
});
test('варианты префикса, сообщения об ошибке, обязательств и знаний сторон',()=>{
  function answers(id:string){return reliabilityTasks.find(t=>t.id===id)!.variants.map(x=>x.answer);}
  expect(answers('accepted-prefix')).toEqual(['2 4','1 4','4 5','7 5','3 5','6 1']);
  expect(answers('propagate-write')).toEqual(['ABC ENOSPC','AB STOP','ABC ENOSPC','ABCD STOP','ABCDE ENOSPC','ABCDE STOP']);
  expect(answers('release-order')).toEqual(['МБФ','ФБ','ФМБ','МФ','ФБМ','ФМ']);
  expect(answers('exit-errors')).toEqual(['3 2','0 1','2 1','3 1','1 2','3 0']);
  expect(answers('unknown-outcome')).toEqual(['Подтверждена','Неизвестно','Исключена','Неизвестно','Исключена','Неизвестно']);
  expect(answers('late-effect')).toEqual(['10 0','9 0','9 1','9 0','10 0','9 0']);
});
test('срок включает последнюю миллисекунду, смена ключа и смена просьбы имеют разные последствия',()=>{
  for(const repeat of ['different','same','conflict'] as const) for(let d=0;d<=20;d++){
    for(let b=70;b<=110;b++){
      const last=retryTrace(repeat,d,b).at(-1)!;
      const again=b-d>=80;
      expect(last.time).toBe(again?74+d:40);
      expect(last.reserved).toBe(again&&repeat==='different'?2:1);
      expect(last.client).toBe(!again?'Исход неизвестен':repeat==='same'?'Прежний результат':repeat==='different'?'Новая бронь':'Конфликт');
    }
  }
  expect(()=>retryTrace('same',21,100)).toThrow();
  expect(()=>retryTrace('same',1,111)).toThrow();
});

test('инвариант двух счётчиков не доказывает устойчивость подтверждения',()=>{
  for(const mode of ['separate','safe','early','file','directory'] as const){
    const t=integrityTrace(mode);
    expect(t.filter(s=>!s.valid).map(s=>s.possible)).toEqual(mode==='separate'?['Смесь']:[]);
    expect(t.filter(s=>s.promisedTooSoon).map(s=>s.possible)).toEqual(mode==='early'?['A или B']:[]);
    expect(t.at(-1)).toMatchObject({possible:mode==='file'?'A':mode==='directory'?'A или B':'B',ack:!['file','directory'].includes(mode)});
  }
});

test('все прерывания между подтверждёнными действиями, один повтор после восстановления',()=>{
  for(let n=1;n<=4;n++){
    expect(crashMatrix('effect',n).map(s=>s.after)).toEqual([n,n*2,n,n]);
    expect(crashMatrix('key',n).map(s=>s.after)).toEqual([n,0,n,n]);
    expect(crashMatrix('together',n).map(s=>s.after)).toEqual([n,n,n]);
    for(const mode of ['effect','key','together'] as const){
      const cuts=crashMatrix(mode,n);
      expect(cuts.filter(s=>!s.valid).length).toBe(mode==='together'?0:1);
      expect(cuts.filter(s=>s.saved).every(s=>s.reply==='Прежний результат')).toBe(true);
    }
  }
  for(const bad of [0,5,NaN,2.4]) expect(()=>crashMatrix('key',bad)).toThrow();
});
test('варианты срока, смены намерения, целостности и перебора прерываний',()=>{
  function answers(id:string){return reliabilityTasks.find(t=>t.id===id)!.variants.map(x=>x.answer);}
  expect(answers('retry-budget')).toEqual(['40 да','39 нет','40 да','38 нет','40 да','39 нет']);
  expect(answers('repeat-intent')).toEqual(['1 повтор','2 новая','2 отказ','3 повтор','5 новая','1 отказ']);
  expect(answers('seat-invariant')).toEqual(['-1','0','1','0','-2','0']);
  expect(answers('post-crash')).toEqual(['A','A','A или B','A или B','B','A или B']);
  expect(answers('crash-cut')).toEqual(['2 4','0 0','3 6','0 0','4 8','0 0']);
  expect(answers('recovery-sweep')).toEqual(['4 1','4 0','6 1','3 0','5 1','5 0']);
});
