import { io } from '../../src/content/exercises/io';
import { expect,test } from 'vitest';
import { offsetTrace,sampleBytes,transferTrace } from '../../src/simulations/io';

test('общее и раздельное смещения, закрытие последней ссылки и выдача прежнего номера',()=>{
  for(const duplicate of [true,false]) for(let n=1;n<=4;n++){
    const t=offsetTrace(duplicate,n);
    expect(t[0].left?.offset).toBe(0);
    expect(t[2].left?.offset).toBe(n);
    expect(t[2].right?.offset).toBe(duplicate?n:0);
    expect(t[3].bytes).toBe(sampleBytes[duplicate?n:0]);
    expect(t[3].left?.offset).toBe(duplicate?n+1:n);
    expect(t[4].left).toBeNull();
    expect(t[5].left).toEqual({id:'Z',offset:0});
    expect(t[6].bytes).toBe('A');
    expect(t[7].bytes).toBe(sampleBytes[duplicate?n+1:1]);
    expect(t[8]).toMatchObject({left:{id:'Z',offset:1},right:null});
  }
  expect(()=>offsetTrace(true,5)).toThrow();
});

test('короткие операции, EOF, повтор без продвижения, усечение при ошибке, повторный префикс',()=>{
  for(const mode of ['read','write'] as const) for(let n=1;n<=(mode==='read'?8:6);n++) for(let limit=1;limit<=4;limit++){
    for(const fault of ['none','interrupt','error','stall'] as const) for(const repeat of [true,false]){
      if(mode==='read' && (fault==='stall'||repeat)) continue;
      const trace=transferTrace(mode,limit,fault,n,repeat);
      expect(trace.length).toBeLessThanOrEqual(9);
      const final=trace.at(-1)!;
      const stop=n>limit && (fault==='error'||fault==='stall');
      const count=stop?limit:Math.min(n,6);
      const pattern=repeat?sampleBytes.slice(0,limit).repeat(6):sampleBytes;
      expect(final.data).toBe(pattern.slice(0,count));
      expect(final.left).toBe(n-count);
      if(stop) expect(final.reply).toBe(fault==='stall'?'0':mode==='read'?'−1 · EIO':'−1 · ENOSPC');
      else if(n>6) expect(final.reply).toBe('0');
      if(fault==='interrupt' && n>limit){
        expect(trace[2].reply).toContain('EINTR');
        expect(trace[3]).toMatchObject({request:trace[2].request,start:trace[2].start});
      }
      for(const [i,s] of trace.entries()) if(i){
        expect(s.request).toBe(trace[i-1].left);
        expect(s.data.length+s.left).toBe(n);
      }
    }
  }
  expect(()=>transferTrace('read',0,'none',1)).toThrow();
  expect(()=>transferTrace('read',3,'none',9)).toThrow();
  expect(()=>transferTrace('write',2,'none',7)).toThrow();
  expect(()=>transferTrace('read',2,'stall',6)).toThrow();
});
test('ключи трёх уроков воспроизводятся по разборам позиций и ограниченных передач',()=>{
  const answers=(id:string)=>io.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('shared-offset')).toEqual([1,3,2,4,2,4].map((n,i)=>{
    const state=offsetTrace(i<4,n)[3];
    return [state.left?.offset,state.right?.offset].join(' ');
  }));
  expect(answers('reuse-offset')).toEqual([2,1,3,4,1,3].map((n,i)=>{
    const t=offsetTrace(i%2===0,n);
    return t[6].bytes+t[7].bytes;
  }));
  expect(answers('read-remainder')).toEqual([[8,2],[6,1],[7,4],[5,3],[3,2],[6,4]].map(([goal,n])=>{
    const s=transferTrace('read',n,'none',goal)[2];
    return [s.start,s.request].join(' ');
  }));
  const inputs=[[2,'none',8],[3,'interrupt',6],[1,'error',8],[4,'none',8],[2,'interrupt',8],[3,'none',6]] as const;
  expect(answers('read-stop')).toEqual(inputs.map(([n,event,goal])=>{
    const s=transferTrace('read',n,event,goal).at(-1)!;
    return [s.data.length,s.reply==='0'?'конец':s.left?'ошибка':'готово'].join(' ');
  }));
  expect(answers('write-prefix')).toEqual([[6,2],[4,1],[6,3],[5,4],[5,2],[3,1]].map(([goal,n])=>{
    const t=transferTrace('write',n,'none',goal);
    return t.at(-1)!.data.slice(t[1].data.length);
  }));
  const outputs=[[2,true,'none'],[3,false,'error'],[4,true,'none'],[2,false,'interrupt'],[1,false,'stall'],[3,true,'interrupt']] as const;
  expect(answers('write-diagnosis')).toEqual(outputs.map(([n,repeat,event])=>{
    const s=transferTrace('write',n,event,6,repeat).at(-1)!;
    return [s.data,s.left].join(' ');
  }));
});
