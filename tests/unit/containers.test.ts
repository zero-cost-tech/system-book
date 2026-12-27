import { algorithms } from '../../src/content/exercises/algorithms';
import { expect,test } from 'vitest';
import { head,insertion,nodes,probe,ringTrace } from '../../src/simulations/containers';

test('четыре позиции вставки сохраняют порядок, ни одна цепочка не замыкается',()=>{
  for (let i=0;i<4;i++) {
    const {links,arrays}=insertion(i);
    const original=[10,20,30,40];
    const expected=original.toSpliced(i+1,0,99);
    expect(arrays.at(-1)?.data).toEqual(expected);
    expect(arrays).toHaveLength(5-i);
    expect(links).toHaveLength(i+3);
    for (const event of links) {
      let at:number|undefined=head;
      const values:number[]=[];
      while (at!==undefined && values.length<6) {
        values.push(nodes[at]);
        at=event.next[at];
      }
      expect(values).toEqual(event.phase==='connect'?expected:original);
    }
  }
  for (const n of [-1,1.5,4]) expect(()=>insertion(n)).toThrow();
});

test('кольцо и простая очередь совпадают на всех 1024 сериях длины 10',()=>{
  for (let bits=0;bits<1024;bits++) {
    const actions=Array.from({length:10},(_,i)=>(bits>>i)&1?'take' as const:i);
    const states=ringTrace(actions);
    const queue:number[]=[];
    for (const [i,action] of actions.entries()) {
      const current=states[i+1];
      if (action==='take') {
        const value=queue.shift();
        if (current.value!==value || current.kind!==(value===undefined?'empty':'take')) throw new Error('Снятие '+bits);
      } else if (queue.length<4) queue.push(action);
      else if (current.kind!=='full') throw new Error('Переполнение '+bits);
      if (current.count!==queue.length || queue.some((x,k)=>x!==current.slots[(current.read+k)%4]) ||
          (current.read===current.write)!==[0,4].includes(queue.length)) throw new Error('Порядок '+bits);
    }
  }
  expect(()=>ringTrace(Array(33).fill('take'))).toThrow();
  for (const n of [100,1.5,-1]) expect(()=>ringTrace([n])).toThrow();
});

test('поиск ограничен длиной таблицы и проходит через отметку удаления',()=>{
  for (const mode of ['normal','removed','full'] as const) for (let key=0;key<=99;key++) {
    const {table,found,order}=probe(key,mode);
    expect(found).toBe(table.includes(key));
    expect(new Set(order).size).toBe(order.length);
    expect(order.length).toBeLessThanOrEqual(5);
    expect(order[0]).toBe(key%5);
    if (found) expect(table[order.at(-1)!]).toBe(key);
  }
  expect(probe(13,'removed')).toMatchObject({order:[3,4,0],found:true});
  expect(probe(13,'hole')).toMatchObject({order:[3,4],found:false});
  expect(probe(18,'full')).toMatchObject({order:[3,4,0,1,2],found:false});
  for (const n of [-1,1.1,100]) expect(()=>probe(n,'normal')).toThrow();
});
test('варианты про вставку, очередь и поиск совпадают с моделью',()=>{
  for (const {id,variants} of algorithms) for (const {question,answer} of variants) {
    if (id==='link-walk' || id==='insert-cost') {
      const index=Number(question.match(/индекса (\d+)/)![1]);
      const {links,arrays}=insertion(index);
      const visits=links.filter(l=>l.phase==='walk').length;
      expect(answer).toBe(id==='link-walk'?[links[visits].at,visits].join(' '):
        [arrays.filter(a=>a.from>=0).length,visits,links.length-visits-1].join(' '));
    }
    if (id==='ring-position') {
      const [r,n]=question.match(/\d+/g)!.map(Number);
      const [before,after]=ringTrace([...Array(r).fill(1),...Array(r).fill('take'),...Array(n).fill(1),9]).slice(-2);
      expect(answer).toBe([before.write,Number(after.kind==='put')].join(' '));
    }
    if (id==='ring-order') {
      const actions=question.match(/\[([^\]]+)\]/)![1].split(' ').map(s=>s==='−'?'take' as const:Number(s));
      const end=ringTrace(actions).at(-1)!;
      expect(answer).toBe(Array.from({length:end.count},(_,i)=>end.slots[(i+end.read)%4]).join(' '));
    }
    if (id==='probe-route') {
      const key=Number(question.match(/ключ (\d+)/)![1]);
      expect(answer).toBe(probe(key,'normal').order.join(' '));
    }
    if (id==='tombstone') {
      const key=Number(question.match(/Ищем (\d+)/)![1]);
      const row=question.match(/\[([^\]]+)\]/)![1];
      const result=probe(key,row.endsWith('×')?'removed':row.endsWith('·')?'hole':row.includes('1 2')?'full':'normal');
      expect(answer).toBe([result.order.length,Number(result.found)].join(' '));
    }
  }
});
