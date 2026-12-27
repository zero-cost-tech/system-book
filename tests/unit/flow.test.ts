import { io } from '../../src/content/exercises/io';
import { test,expect } from 'vitest';
import { bufferTrace,dmaTrace,relayTrace,saveTrace,saveLimit,type SaveAction } from '../../src/simulations/flow';

test('каждый байт до выгрузки остаётся в программе, чтение не делает грязные данные устойчивыми',()=>{
  for(let n=1;n<=6;n++){
    const t=bufferTrace(n);
    let prefix='';
    for(const s of t){
      if(s.active==='stream' && s.pending) prefix+='ABCDEF'[prefix.length];
      expect(s.cache+s.pending).toBe(prefix);
      expect(s.pending.length).toBeLessThanOrEqual(n);
      expect(s.dirty).toBe(!!s.cache && !s.storage);
    }
    expect(t.at(-2)).toMatchObject({pending:'',cache:'ABCDEF',storage:'',writes:Math.ceil(6/n),dirty:true});
    expect(t.at(-1)).toMatchObject({storage:'ABCDEF',dirty:false});
  }
  expect(()=>bufferTrace(0)).toThrow();
  expect(()=>bufferTrace(7)).toThrow();
});
test('порядок завершения DMA произволен, метка определяет буфер, при ошибке данные закрыты',()=>{
  for(const reverse of [true,false]) for(const fault of [true,false]){
    const t=dmaTrace(reverse,fault);
    expect(t.map(s=>s.active)).toEqual([null,7,2,...(reverse?[2,2,7,7]:[7,7,2,2])]);
    for(const step of t) for(const [i,slot] of step.slots.entries()){
      expect(slot.available).toBe(slot.phase==='ready'?(i?'EFGH':'ABCD'):'');
      if(slot.phase==='ready') expect(i===0 && fault).toBe(false);
    }
    expect(t[3].slots[reverse?1:0].phase).toBe('done');
    expect(t[4].slots[reverse?0:1].phase).toBe('device');
    expect(t[6].slots.map(s=>s.phase)).toEqual([fault?'error':'ready','ready']);
  }
});
test('изменение до чтения заметно по ссылке, удержание заканчивается при потреблении',()=>{
  for(let n=1;n<=6;n++) for(const ref of [false,true]) for(const early of [false,true]){
    const t=relayTrace(ref,early,n);
    const final=t.at(-1)!;
    expect(final.copies).toBe(ref?0:2*n);
    expect(final.held).toBe(false);
    expect(t.filter(s=>s.held)).toHaveLength(ref?(early?2:1):0);
    expect(final.received).toBe((ref&&early?'XBCDEF':'ABCDEF').slice(0,n));
    expect(final.source).toBe('XBCDEF'.slice(0,n));
    expect(final.queue).toBe('');
    if(ref)expect(t.every(s=>s.user==='')).toBe(true);
  }
  expect(()=>relayTrace(true,false,7)).toThrow();
});
test('варианты по состояниям буферов, обработке прерываний и сроку ссылки',()=>{
  const answers=(id:string)=>io.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('buffer-writes')).toEqual([4,3,2,1,6,5].map(n=>String(bufferTrace(n).at(-1)!.writes)));
  expect(answers('buffer-failure')).toEqual([[4,5],[2,5],[5,4],[3,6],[1,4],[5,6]].map(([n,k])=>{
    const t=bufferTrace(n);
    const s=t[k+Math.floor(k/n)];
    expect(s.cache.length+s.pending.length).toBe(k);
    return [s.cache.length,s.storage.length].join(' ');
  }));
  for (const {question,answer} of io.find(t=>t.id==='dma-tag')!.variants) {
    const [,p,q,tag]=question.match(/P с меткой (\d+).*Q с меткой (\d+).*имеет метку (\d+)/)!.map(Number);
    const slots=dmaTrace(false,false)[2].slots;
    expect(answer).toBe(String(new Map([[p,slots[0].block],[q,slots[1].block]]).get(tag)));
  }
  const ops=[[true,false,3],[false,false,4],[true,true,6],[false,true,5],[true,false,6],[true,false,4]] as const;
  expect(answers('dma-available')).toEqual(ops.map(([rev,fail,step])=>
    dmaTrace(rev,fail)[step].slots.map(s=>s.available.length).join(' ')));
  expect(answers('relay-bytes')).toEqual([4,6,2,5,1,3].map(n=>[false,true].map(ref=>relayTrace(ref,false,n).at(-1)!.copies).join(' ')));
  const scenarios=[[4,true,true],[5,false,true],[6,true,false],[2,true,true],[3,false,false],[1,true,true]] as const;
  expect(answers('relay-version')).toEqual(scenarios.map(([size,ref,early])=>{
    const t=relayTrace(ref,early,size);
    return [t.at(-1)!.received,Number(t.some(s=>s.held && s.active==='source'))].join(' ');
  }));
});
test('ответ разрешён только после успешных сброса и последующей синхронизации, отказ останавливает историю',()=>{
  function exercise(actions:SaveAction[]){
    for(const error of ['none','flush','sync'] as const){
      const t=saveTrace([...actions,'answer'],error);
      const s=t.at(-1)!;
      const failure=error!=='none' && actions.includes(error);
      expect(s.error).toBe(failure);
      expect(s.answered).toBe(!failure);
      expect(s.confirmed===6).toBe(!failure && actions.indexOf('flush')!==-1 && actions.indexOf('flush')<actions.lastIndexOf('sync'));
      for(const row of t){
        expect(row.accepted+row.pending.length).toBe(6);
        expect(row.confirmed).toBeLessThanOrEqual(row.accepted);
      }
    }
    if(actions.length<4){
      exercise([...actions,'sync']);
      exercise([...actions,'flush']);
    }
  }
  exercise([]);
  expect(saveTrace(['sync','flush','answer'],'none').at(-1)).toMatchObject({confirmed:2,accepted:6});
  expect(saveTrace(['flush','sync','answer'],'flush').at(-1)).toMatchObject({accepted:4,pending:'EF',confirmed:0,answered:false});
  expect(saveTrace(['answer','flush'],'none')).toHaveLength(2);
  expect(()=>saveTrace(Array(saveLimit+1).fill('sync'),'none')).toThrow();
});
test('обещания в заданиях сверены по успешным и прерванным сценариям',()=>{
  for(const task of io.filter(t=>t.concept==='flush')) for(const p of task.variants){
    const ops:SaveAction[]=p.question.match(/«([СЯ ]+)»/)![1].split(' ').map(key=>key==='С'?'sync':'flush');
    const fault=p.question.includes('Сбой — сброс')?'flush':p.question.includes('Сбой — синхронизация')?'sync':'none';
    const end=saveTrace([...ops,'answer'],fault).at(-1)!;
    expect(p.answer).toBe(task.kind==='practice'?String(end.confirmed):
      [end.accepted,end.confirmed,end.answered&&end.confirmed===6?'да':'нет'].join(' '));
  }
});
