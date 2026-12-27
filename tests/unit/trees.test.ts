import { algorithms } from '../../src/content/exercises/algorithms';
import { expect,test } from 'vitest';
import { extractMin,heapOrder,treeSearch } from '../../src/simulations/trees';

test('120 порядков вставки одних ключей и поиск в промежутках',()=>{
  function permutations(seq:number[],rest:number[]) {
    for (const [i,key] of rest.entries()) permutations([...seq,key],rest.toSpliced(i,1));
    if (rest.length) return;
    for (let x=0;x<=10;x++) {
      const {tree,path,found,height}=treeSearch(seq,x);
      expect(found).toBe(seq.includes(x));
      expect(path.length).toBeLessThanOrEqual(height+1);
      const candidates=[...seq];
      for (const i of path) {
        const {key}=tree[i];
        if (key!==candidates[0]) throw new Error('Путь вышел из допустимого поддерева');
        const keep=candidates.filter(k=>x<key?k<key:k>key);
        candidates.splice(0,candidates.length,...keep);
      }
      if (!found) expect(candidates).toHaveLength(0);
    }
  }
  permutations([],[1,3,5,7,9]);
  expect(treeSearch([],0)).toMatchObject({found:false,path:[]});
  for (const seq of [[1,1],[-1],[1.1],[100],[0,1,2,3,4,5,6,7]]) expect(()=>treeSearch(seq,0)).toThrow();
});

test('выбор меньшего ребёнка и удаление ровно одного минимума из всех малых куч',()=>{
  for (let n=1;n<=7;n++) for (let code=0;code<3**n;code++) {
    const list=code.toString(3).padStart(n,'0').split('').map(Number);
    const valid=list.every((x,i)=>[2*i+1,2*i+2].every(j=>j>=n || x<=list[j]));
    if (valid!==heapOrder(list)) throw new Error('Неверная проверка порядка');
    if (!valid) continue;
    const {minimum,frames}=extractMin(list);
    const sorted=[...list].sort((a,b)=>a-b);
    expect(minimum).toBe(sorted.shift());
    const end=frames.at(-1)!.data;
    expect(heapOrder(end)).toBe(true);
    expect([...end].sort((a,b)=>a-b)).toEqual(sorted);
    expect(frames[0].data).toEqual(list);
    expect(frames.length).toBeLessThanOrEqual(4);
  }
  expect(extractMin([1,2,2,4,3,6,8]).frames.map(f=>f.at)).toEqual([0,0,1,4]);
  for (const bad of [[],[5,0],[1,1.5],[1,2,3,4,5,6,7,8]]) expect(()=>extractMin(bad)).toThrow();
});
test('пути и итог извлечения совпадают с ключами упражнений',()=>{
  for (const {id,variants} of algorithms) for (const {question,answer} of variants) {
    if (id==='tree-path') {
      const target=Number(question.match(/Ищем (\d+)/)![1]);
      const {tree,path}=treeSearch([7,3,11,1,5,9,13],target);
      expect(answer).toBe(path.map(i=>tree[i].key).join(' '));
    }
    if (id==='tree-shape' || id==='heap-remove') {
      const list=question.match(/\[([\d ]+)\]/)![1].split(' ').map(Number);
      if (id==='heap-remove') expect(answer).toBe(extractMin(list).frames.at(-1)?.data.join(' '));
      else {
        const {height,path}=treeSearch(list,4);
        expect(answer).toBe([height,path.length].join(' '));
      }
    }
    if (id==='heap-child') {
      const [root,left,right]=question.match(/\d+/g)!.map(Number);
      const data=[root,left,right];
      const choices=['Остановиться','Поднять левого','Поднять правого'];
      expect(answer).toBe(choices[data.indexOf(Math.min(...data))]);
    }
  }
});
