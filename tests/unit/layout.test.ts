import { expect,test } from 'vitest';
import { layout } from '../../src/content/exercises/layout';
import { alignUp,arrayElement,covers,follow,readWord,snapshot } from '../../src/simulations/layout';

test('полуоткрытая область допускает пустой запрос на границе и исключает переполнение',()=>{
  for (let base=0;base<=8;base++) for (let length=0;length<=8;length++) {
    const allowed=Array.from({length},(_,i)=>base+i);
    for (let start=0;start<=16;start++) for (let width=0;width<=8;width++) {
      const expected=width===0?start===base+length || allowed.includes(start):
        Array.from({length:width},(_,i)=>start+i).every(a=>allowed.includes(a));
      expect(covers(base,length,start,width)).toBe(expected);
    }
  }
  expect(covers(0xffff_fffc,4,0xffff_ffff,1)).toBe(true);
  expect(covers(0xffff_fffc,4,0xffff_ffff,2)).toBe(false);
  expect(covers(0xffff_fffc,4,2**32,0)).toBe(true);
  expect(()=>covers(0xffff_fffc,5,0,0)).toThrow();
  for (const n of [-1,0.5,NaN,2**32+1]) expect(()=>covers(0,16,0,n)).toThrow();
});

test('наличие данных, цепочка чтений и остановка до запрещённого доступа',()=>{
  const data=snapshot();
  expect(follow(data,2,3)).toEqual([
    {address:2,kind:'byte',value:9},{address:9,kind:'byte',value:6},{address:6,kind:'byte',value:42},
  ]);
  expect(follow(data,0,3).slice(1)).toEqual(follow(data,2,3).slice(1));
  expect(follow(data,3,3)).toEqual(Array(3).fill({kind:'byte',address:3,value:3}));
  expect(follow(data,4,1)).toEqual([{address:4,kind:'byte',value:255}]);
  expect(follow(data,4,3)).toEqual([{address:4,kind:'byte',value:255},{address:255,kind:'null'}]);
  expect(follow(data,5,3).at(-1)).toEqual({address:18,kind:'outside'});
  for (const n of [0,4,1.5,NaN]) expect(()=>follow(data,0,n)).toThrow();
  expect(()=>follow(new Uint8Array(256),0,1)).toThrow();
  expect(()=>follow(data,-1,1)).toThrow();
  expect(data).toEqual(snapshot());
});

test('чтение поля внутри среза для всех пар байтов при двух порядках',()=>{
  const memory=new Uint8Array(5).subarray(1,4);
  for (let x=0;x<65536;x++) {
    memory[1]=Math.floor(x/256);
    memory[2]=x%256;
    for (const little of [true,false]) {
      const {value,high,low}=readWord(memory,1,little);
      const expected=little?memory[2]*256+memory[1]:x;
      if (value!==expected || high*256+low!==value) throw new Error('Пара '+x);
    }
  }
  expect(()=>readWord(memory,2,false)).toThrow();
  expect(()=>readWord(memory,-1,true)).toThrow();
});
test('варианты диапазонов, чтений и представления чисел на модели инспектора',()=>{
  for (const {id,variants} of layout) for (const {question,answer} of variants) {
    const [a,b,c,d]=question.match(/\d+/g)!.map(Number);
    if (id==='interval-end') {
      const [last,end]=answer.split(' ').map(Number);
      expect(covers(a,b,last,1)).toBe(true);
      expect(covers(a,b,end,1)).toBe(false);
      expect(last+1).toBe(end);
    }
    if (id==='range-fit') expect(answer).toBe(covers(a,b,c,d)?'Допустимо':c<a?'Начало левее буфера':'Выход за правую границу');
    if (id==='trace-reference' || id==='reference-stop') {
      const bytes=new Uint8Array(8+(id==='trace-reference'?8:0));
      for (const [,at,value] of question.matchAll(/M\[(\d+)\] = (\d+)/g)) bytes[Number(at)]=Number(value);
      const start=Number(question.match(/M\[M\[M\[(\d+)/)![1]);
      const reads=follow(bytes,start,3).filter(e=>e.kind==='byte');
      expect(answer).toBe(id==='trace-reference'?reads.map(e=>e.value).join(' '):String(reads.length));
    }
    if (id==='read-order') {
      const bytes=Uint8Array.from(question.match(/\[([\dA-F ]+)\]/)![1].split(' '),v=>parseInt(v,16));
      expect(answer).toBe([true,false].map(flag=>readWord(bytes,0,flag).value).join(' '));
    }
    if (id==='encode-order') {
      const bytes=Uint8Array.from(answer.split(' '),v=>parseInt(v,16));
      expect(readWord(bytes,0,question.includes('little-endian')).value).toBe(a);
      expect(answer).toMatch(/^[\dA-F]{2} [\dA-F]{2}$/);
    }
  }
});
test('целые шаги к первой допустимой границе без округления вниз',()=>{
  for (const n of [1,2,4,8]) for (let address=0;address<256;address++) {
    const {start,skip}=alignUp(address,n);
    expect(start).toBe(n*Math.ceil(address/n));
    expect(start-skip).toBe(address);
    expect(skip).toBeLessThan(n);
  }
  expect(alignUp(0xffff_ffff,1)).toEqual({start:0xffff_ffff,skip:0});
  for (const a of [-1,1.5,0xffff_ffff]) expect(()=>alignUp(a,4)).toThrow();
  expect(()=>alignUp(0,3)).toThrow();
});

test('элементы идут подряд и покрывают ровно заявленные строки',()=>{
  for (let base=0;base<8;base++) for (let size=1;size<=8;size++) {
    let a=base;
    for (let i=0;i<4;i++) {
      const field=arrayElement(base,4,size,i)!;
      expect(field.start).toBe(a);
      const rows=new Set<number>();
      for (let n=0;n<size;n++) rows.add(Math.floor(a++/8));
      expect(field.count).toBe(rows.size);
    }
    expect(arrayElement(base,4,size,4)).toBeUndefined();
  }
  expect(arrayElement(0,0,1,0)).toBeUndefined();
  expect(arrayElement(0xffff_fffe,1,2,0)?.start).toBe(0xffff_fffe);
  for (const args of [[0xffff_ffff,1,2,0],[0,2,0,0],[0,2,1,-1],[0,1.5,1,0],[0,8,2,0.5]]) {
    expect(()=>arrayElement(args[0],args[1],args[2],args[3])).toThrow();
  }
});
test('ответы о шаге, пересечении строки и выравнивании через модель',()=>{
  for (const {id,variants} of layout) for (const {question,answer} of variants) {
    const [a,b,c,d,e]=question.match(/\d+/g)!.map(Number);
    if (id==='array-index') expect(answer).toBe(String(arrayElement(a,4,b,c)?.start??'нет'));
    if (id==='array-lines') {
      const field=arrayElement(a,4,b,e)!;
      expect(answer).toBe([field.start,field.count].join(' '));
    }
    if (id==='align-offset') {
      const {start,skip}=alignUp(a,b);
      expect(answer).toBe([start,skip].join(' '));
    }
    if (id==='aligned-room') {
      const [start,extra]=answer.split(' ').map(Number);
      expect(start).toBe(alignUp(a,c).start);
      expect(covers(a,b-a+extra,start,d)).toBe(true);
      if (extra) expect(covers(a,b-a+extra-1,start,d)).toBe(false);
    }
  }
});
