import { expect,test } from 'vitest';
import { paging } from '../../src/content/exercises/paging';
import { copyTrace,demandTrace } from '../../src/simulations/virtual';

test('приоритет причины отказа, команда до повтора не совершена',()=>{
  for (const free of [0,1,2,3,4]){
    for (const write of [true,false]){
      for (let page=0;page<=3;page++){
        const trace=demandTrace('faults',[page],write,free);
        const reason=page===3?'unmapped':page===0 && write?'denied':page===2 && !free?'exhausted':null;
        const last=trace.at(-1)!;
        expect(last.stop).toBe(reason);
        expect(last.completed).toBe(reason?0:1);
        expect(last.free).toBe(page===2 && free?free-1:free);
        if(reason) expect(last.pages).toEqual(trace[0].pages);
        if(!reason && page===2){
          expect(trace.at(-2)?.completed).toBe(0);
          expect(trace.at(-2)?.pages[2].value).toBe(0);
          expect(last.pages[2].value).toBe(write?41:0);
        }
      }
    }
  }
});
test('число разных страниц определяет расход кадров, повтор не требует второго кадра',()=>{
  for(let n=0;n<256;n++) for(let free=0;free<=4;free++){
    const order=[n&3,(n>>2)&3,(n>>4)&3,n>>6];
    const result=demandTrace('mapping',order,true,free).at(-1)!;
    const first=order.findIndex((_,i)=>new Set(order.slice(0,i+1)).size>free);
    expect(result.completed).toBe(first===-1?4:first);
    const used=new Set(order.slice(0,result.completed)).size;
    expect(result.free).toBe(free-used);
    expect(result.exceptions).toBe(used+Number(first!==-1));
    expect(result.pages.filter(p=>p.frame!==null)).toHaveLength(used);
  }
  for(const list of [[],[4],[-1],[1.5],Array(9).fill(1)]) expect(()=>demandTrace('mapping',list,true,0)).toThrow();
  for(const free of [-1,0.5,5]) expect(()=>demandTrace('mapping',[0],true,free)).toThrow();
});
test('копирование бывает только при первой частной записи, даже при совпадении байтов',()=>{
  for(const shared of [true,false]) for(const spare of [true,false]) for(const value of [0,8,255]){
    const trace=copyTrace(shared,spare,value);
    expect(trace[0]).toMatchObject({parent:8,child:0,childValue:8});
    const last=trace.at(-1)!;
    if(!shared && !spare) expect(last).toMatchObject({parent:8,childValue:8,failed:true,copies:0});
    else{
      expect(trace.at(-2)).toMatchObject({parent:shared?value:8,childValue:value});
      expect(last).toMatchObject({parent:shared?(value+1)%256:8,childValue:(value+1)%256,copies:shared?0:1,blocked:false});
    }
  }
  expect(()=>copyTrace(false,false,256)).toThrow();
});
test('варианты задач о защите, отображениях и копиях совпадают с трассами',()=>{
  function items(id:string) {return paging.find(t=>t.id===id)!.variants;}
  for(const [i,[page,write,free]] of [[0,1,1],[3,0,1],[2,1,1],[0,0,1],[2,1,0]].entries()){
    const last=demandTrace('faults',[page],!!write,free).at(-1)!;
    expect(items('fault-reason')[i].answer).toBe(last.stop?{
      denied:'Запрет области',unmapped:'Нет области',exhausted:'Не хватает памяти',
    }[last.stop]:last.exceptions?'Выделить и повторить':'Выполнить сразу');
  }
  for(const p of items('fault-retry')){
    const [,free,action,page]=p.question.match(/кадров — (\d).*Команда — (\S+) на странице (\d)/)!;
    const trace=demandTrace('faults',[Number(page)],action==='запись',Number(free));
    const last=trace.at(-1)!;
    expect(p.answer).toBe([last.exceptions,trace.filter(s=>s.message.startsWith('Повтор')).length,last.completed].join(' '));
  }
  for (const id of ['demand-frames','mapping-limit']) for(const p of items(id)){
    const order=p.question.match(/(?:адресам|страницы) ([0-9, ]+)\./)![1].split(', ').map(Number);
    const free=Number(p.question.match(/Запас — (\d)/)?.[1]??4);
    const last=demandTrace('mapping',order.map(n=>id==='demand-frames'?n>>4:n),true,free).at(-1)!;
    expect(p.answer).toBe(id==='demand-frames'?`64 ${16*(free-last.free)}`:`${last.completed} ${free-last.free}`);
  }
  for(const p of items('copy-view')){
    const row=copyTrace(p.question.includes('общая'),true,Number(p.question.match(/пишет (\d+)/)![1])).at(-2)!;
    expect(p.answer).toBe([row.parent,row.childValue,row.copies].join(' '));
  }
  expect(items('copy-cost').map(p=>p.answer)).toEqual(['32','4096','48','16384','128']);
});
