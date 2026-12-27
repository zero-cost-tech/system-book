import { processes } from '../../src/content/exercises/processes';
import { expect,test } from 'vitest';
import { events,stateNames,lifecycle,spaces,stateTrace,type ProcessEvent } from '../../src/simulations/processes';

test('общая ячейка с разными адресами и частные с одинаковыми',()=>{
  for (let a=0;a<4;a++) for (const v of [0,8,13,255]) for(const shared of [false,true]) {
    const [left,right]=spaces(a,v,shared);
    expect(left.filter(c=>c.target)).toHaveLength(1);
    expect(left[a].after).toBe(v);
    expect(right[a].target).toBe(false);
    expect(right[2].after).toBe(shared?(a===1?v:8):13);
    expect(right.filter(c=>c.target)).toHaveLength(shared && a===1?1:0);
  }
  expect(()=>spaces(4,0,false)).toThrow();
  expect(()=>spaces(1,256,true)).toThrow();
});
test('fork, execve, close-on-exec, ранняя ошибка и получение статуса',()=>{
  for(const flag of [false,true]) {
    const failed=lifecycle('fork-error',flag);
    expect(failed).toHaveLength(2);
    expect(failed.at(-1)).toMatchObject({offset:5,child:null,collected:null});
    for (const mode of ['success','exec-error'] as const) {
      const t=lifecycle(mode,flag);
      expect(t.every(s=>s.parent.value===8 && s.parent.fd && s.parent.pid===40)).toBe(true);
      expect(t[1]).toMatchObject({offset:5,child:{pid:41,value:8,fd:true}});
      expect(t[2]).toMatchObject({offset:7,child:{pid:41,value:9,fd:true}});
      const ok=mode==='success';
      expect(t[3].child).toMatchObject({pid:41,image:ok?'report':'shell',value:ok?0:9,fd:!ok || !flag});
      expect(t[4].child).toEqual({pid:41,image:null,value:null,fd:false,exit:ok?0:7});
      expect(t[5]).toMatchObject({collected:ok?0:7,offset:7,child:null});
    }
  }
});
test('все пары состояния и события, запрет запуска ожидающей и завершённой задачи',()=>{
  const paths:ProcessEvent[][]=[[],['dispatch'],['dispatch','wait'],['dispatch','exit']];
  const expected=[
    ['running',null,null,null,null],
    [null,'blocked',null,'ready','finished'],
    [null,null,'ready',null,null],
    [null,null,null,null,null],
  ];
  for (const [i,path] of paths.entries()) {
    const start=stateTrace(path).at(-1)!.state;
    for (const [j,action] of (['dispatch','wait','wake','preempt','exit'] as const).entries()) {
      const t=stateTrace([...path,action]);
      expect(t.at(-1)).toEqual({state:expected[i][j]??start,accepted:expected[i][j]!==null});
    }
  }
  expect(()=>stateTrace(Array(25).fill('exit'))).toThrow();
});
test('ответы к картам, запуску и автомату состояний процессов',()=>{
  const keys:ProcessEvent[]=['dispatch','wait','wake','preempt','exit'];
  for (const {id,variants} of processes) for(const {question,answer} of variants) {
    const nums=(question.match(/\d+/g)??[]).map(Number);
    if (id==='shared-cell') {
      const [,q]=spaces(nums[8],nums[7],question.includes('E F B H'));
      expect(answer).toBe([q[1].after,q[2].after].join(' '));
    }
    if (id==='alias-address') {
      const map=question.split('ячейки ')[2].split('.')[0].split(' ');
      const index=map.indexOf('ABCD'[nums[4]]);
      expect(answer).toBe(index<0?'нет':String(index));
    }
    if (id==='fork-view') {
      const [x,pos,count]=nums;
      const original={value:x,file:{offset:pos}};
      const child={...original};
      child.value++;
      child.file.offset+=count;
      expect(answer).toBe([original.value,original.file.offset].join(' '));
    }
    if (id==='exec-outcome') {
      const flag=question.includes('включён');
      const s=lifecycle(question.includes('успешна')?'success':'exec-error',flag)[3];
      expect(s.child?.pid).toBe(41);
      expect(answer).toBe([nums[0],s.child?.image,Number(s.child?.fd)].join(' '));
    }
    if (id==='state-reject'||id==='state-path') {
      const actions=question.split(' — ')[1].split('.')[0].split(', ').map(label=>{
        const key=keys.find(k=>events[k].toLowerCase()===label);
        if (!key) throw new Error(label);
        return key;
      });
      const trace=stateTrace(actions);
      const bad=trace.findIndex(s=>!s.accepted);
      if (id==='state-path') expect(bad).toBe(-1);
      expect(answer).toBe(id==='state-reject'?String(Math.max(0,bad)):stateNames[trace.at(-1)!.state]);
    }
  }
});
