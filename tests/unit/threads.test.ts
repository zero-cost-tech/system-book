import { threads } from '../../src/content/exercises/threads';
import { expect,test } from 'vitest';
import { parallelTrace,threadTrace,interleaveTrace,contentionTrace } from '../../src/simulations/threads';

test('40 расписаний, совершённая работа, перекрытие ввода и одновременно занятые ядра',()=>{
  for(const cores of [1,2] as const) for(let d=0;d<=4;d++) for(let b=1;b<=4;b++){
    const t=parallelTrace(cores,d,b);
    const end=t.at(-1)!;
    const lanes=t.slice(1).flatMap(s=>[s.first,s.second]);
    expect(lanes.filter(a=>a==='A')).toHaveLength(3);
    expect(lanes.filter(a=>a==='B')).toHaveLength(b);
    expect(t).toHaveLength(1+(cores===1?3+Math.max(d,b):Math.max(3+d,b)));
    expect(end.cpu).toBe(3+b);
    expect(end.both).toBe(cores===1?0:1+Math.min(2,Math.max(0,b-d-1)));
    expect(end.hidden).toBe(Math.min(d,cores===1?b:b-1));
    expect(t.slice(2,2+d).some(s=>s.first==='A')).toBe(false);
  }
  expect(()=>parallelTrace(1,5,4)).toThrow();
  expect(()=>parallelTrace(2,0,0)).toThrow();
});
test('доступ к общей позиции при разных исполнителях, закрытие и сохранение личных результатов',()=>{
  for(const carriers of [1,2] as const) for(const release of [false,true]) for(const close of [false,true]){
    const t=threadTrace(carriers,release,close);
    const early=release||carriers===2;
    const end=t.at(-1)!;
    const firstB=t.find(s=>s.task==='B')!;
    expect(firstB.waiting).toBe(early);
    expect(firstB.carrier).toBe(carriers===2&&!release?2:1);
    expect(end.open).toBe(!close);
    expect(end.b).toBe(early?'Y':'Z');
    expect(end.a).toBe(early?close?'X':'XZ':'XY');
    expect(end.offset).toBe(early&&close?2:3);
    for(const s of t) expect(s.offset).toBe(s.a.length+s.b.length);
  }
});
test('ответы к временным рядам, двум конфигурациям и контекстам',()=>{
  const answers=(id:string)=>threads.find(t=>t.id===id)!.variants.map(p=>p.answer);
  const schedules=[[2,3],[0,4],[4,2],[1,3],[0,3]] as const;
  const rows=schedules.map(([d,b])=>{
    const t=parallelTrace(2,d,b);
    const s=t.at(-1)!;
    return [t.length-1,s.cpu,s.both].join(' ');
  });
  expect(answers('parallel-columns')).toEqual([...rows,'6 6 0']);
  expect(answers('parallel-finish')).toEqual([[2,3],[4,2],[0,4],[1,1],[0,3],[3,4]].map(([d,b])=>
    [parallelTrace(1,d,b).length-1,parallelTrace(2,d,b).length-1].join(' ')));
  expect(answers('thread-state')).toEqual(['Поток','Процесс','Поток','Процесс','Поток','Процесс']);
  for(const p of threads.find(t=>t.id==='carrier-order')!.variants){
    const t=threadTrace(p.question.includes('— 1.')?1:2,p.question.includes('освободив'),p.question.includes('закрывает'));
    expect(p.answer).toBe([t.at(-1)!.a,t.at(-1)!.b].join(' '));
  }
});
function orders(a:number,b:number):string[]{
  if(!a || !b) return ['A'.repeat(a)+'B'.repeat(b)];
  return [...orders(a-1,b).map(s=>'A'+s),...orders(a,b-1).map(s=>'B'+s)];
}

test('из 20 порядков трёх команд оба прибавления сохраняют только два',()=>{
  const all=orders(3,3);
  expect(new Set(all).size).toBe(20);
  for(let n=0;n<=8;n++){
    for(const order of all){
      const t=interleaveTrace('increment',order,n);
      expect(t[0].shared).toBe(n);
      expect(t.at(-1)!.shared).toBe(n+(['AAABBB','BBBAAA'].includes(order)?2:1));
      for(const [i,s] of t.entries()){
        expect(s.A.pc+s.B.pc).toBe(i);
        if(i && s[s.active!].pc<3) expect(s.shared).toBe(t[i-1].shared);
      }
    }
  }
  expect(()=>interleaveTrace('increment','AAAA')).toThrow();
  expect(()=>interleaveTrace('increment','X')).toThrow();
  expect(()=>interleaveTrace('increment','A',9)).toThrow();
});
test('единая выдача исключает второе разрешение при всех расписаниях',()=>{
  const split=orders(2,2);
  expect(split).toHaveLength(6);
  expect(split.filter(s=>interleaveTrace('split',s).at(-1)!.issued===1)).toEqual(['AABB','BBAA']);
  for(const order of orders(1,1)){
    const t=interleaveTrace('take',order);
    expect(t[1].shared).toBe(0);
    expect(t[2].issued).toBe(1);
    expect(t[2].A.issued).toBe(order.startsWith('A'));
  }
  expect(()=>interleaveTrace('take','ABA')).toThrow();
});
test('ответы к чередованиям, выдаче места и распознаванию гонки данных',()=>{
  const questions=(id:string)=>threads.find(t=>t.id===id)!.variants;
  for(const p of questions('interleave-state')){
    const order=p.question.match(/После ([AB]+)/)![1];
    const end=interleaveTrace('increment',order,4).at(-1)!;
    expect(p.answer).toBe([end.A.reg,end.B.reg,end.shared].join(' '));
  }
  for(const p of questions('interleave-result')){
    const [,initial,order]=p.question.match(/В памяти (\d+).*команд ([AB]+)/)!;
    const end=interleaveTrace('increment',order,Number(initial)).at(-1)!;
    expect(p.answer).toBe([end.shared,Number(initial)+2-end.shared].join(' '));
  }
  const pairs=[['r','r'],['r','w'],['w','w'],['aw','aw'],['ar','aw'],['w','w']];
  expect(questions('race-conflict').map(p=>p.answer)).toEqual(pairs.map(pair=>pair.includes('w')?'Есть':'Нет'));
  for(const p of questions('race-permit')){
    const order=p.question.match(/Порядок ([AB]+)/)![1];
    const end=interleaveTrace(order.length===2?'take':'split',order).at(-1)!;
    expect(p.answer).toBe([end.issued,0].join(' '));
  }
});
test('для 48 сочетаний работников и длительностей сравниваем каждый срок с прямым расчётом',()=>{
  for(let n=1;n<=4;n++) for(let p=0;p<=3;p++) for(let s=1;s<=3;s++){
    const t=contentionTrace(n,p,s);
    const times:number[]=[];
    let wait=0;
    for(let i=0;i<6;i++){
      const ready=(times[i-n]??0)+p;
      const start=Math.max(times[i-1]??0,ready);
      wait+=start-ready;
      times.push(start+s);
      expect(t.findIndex(f=>f.completed===i+1)).toBe(start+s);
    }
    expect(t.at(-1)).toMatchObject({finished:6,busy:6*s,wait});
    expect(t.length-1).toBe(times[5]);
    for(const f of t){
      const ids=[...f.preparing,...f.queue,...(f.running?[f.running]:[])];
      expect(ids.length).toBeLessThanOrEqual(n);
      expect(new Set(ids).size).toBe(ids.length);
    }
  }
  expect(contentionTrace(2,1,2).at(-1)).toMatchObject({finished:6,wait:6});
  expect(contentionTrace(4,1,2).at(-1)).toMatchObject({finished:6,wait:22});
  expect(()=>contentionTrace(0,1,1)).toThrow();
  expect(()=>contentionTrace(1,0,0)).toThrow();
});
test('суммы ожидания и достижимость нижней границы очереди',()=>{
  const answers=(id:string)=>threads.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('queue-wait')).toEqual(['3','8','1','0','12','4']);
  const scenarios=[[2,2,1],[3,2,1],[4,1,2],[2,3,2],[1,2,1],[4,0,1]];
  expect(answers('queue-bound')).toEqual(scenarios.map(([n,p,s])=>{
    const t=contentionTrace(n,p,s);
    return [p+t.at(-1)!.busy,t.length-1].join(' ');
  }));
});
