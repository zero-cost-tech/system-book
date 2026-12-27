import { execution } from '../../src/content/exercises/execution';
import { expect,test } from 'vitest';
import { fileBytes,loadSegment,relocate,resolve,type SymbolRow } from '../../src/simulations/elf';

test('локальные имена и две ссылки не добавляют определений, нулевое смещение законно',()=>{
  const ref:SymbolRow={file:'a',name:'f',binding:'global',section:null,offset:0};
  const def:SymbolRow={...ref,file:'b',section:'.text'};
  const ignore:SymbolRow[]=[ref,{...ref,file:'other'},{...def,binding:'local'},{...def,name:'g'}];
  expect(resolve(ref,ignore).status).toBe('missing');
  expect(resolve(ref,[def,...ignore])).toEqual({matches:[def],status:'resolved'});
  expect(resolve(ref,[def,...ignore,{...def,file:'c'}]).status).toBe('duplicate');
  expect(()=>resolve(def,[ref])).toThrow();
});
test('абсолютное перемещение не обрезает результат при выходе за границу',()=>{
  expect(relocate(32,6,2)).toEqual({symbol:38,value:40,field:40});
  for (const n of [0,1,128,255]) {
    expect(relocate(n,0,-n).field).toBe(0);
    expect(relocate(n,0,255-n).field).toBe(255);
  }
  expect(relocate(250,6,0).field).toBeNull();
  expect(relocate(1,2,-4).field).toBeNull();
  for (const n of [NaN,256,-1,1.1]) expect(()=>relocate(n,0,0)).toThrow();
});
test('все размеры сегмента и границы, нули из файла отличимы от дополнения',()=>{
  for (let f=0;f<=8;f++) for (let m=0;m<=8;m++) for (let e=63;e<=72;e++) {
    const {cells,valid,start}=loadSegment(f,m,e);
    expect(valid).toBe(f<=m);
    expect(cells).toHaveLength(valid?m:0);
    expect(Boolean(start)).toBe(valid && e>=64 && e<64+m);
    for (const [i,c] of cells.entries()) {
      expect(c.address).toBe(64+i);
      expect(c.from).toBe(i<f?16+i:null);
      expect(c.value).toBe(i<f?fileBytes[i]:0);
    }
  }
  expect(()=>loadSegment(9,8,64)).toThrow();
  expect(()=>loadSegment(1,8.5,64)).toThrow();
  expect(()=>loadSegment(1,8,-1)).toThrow();
});
test('варианты символов, вычислительных перемещений и сегментов совпадают с моделью',()=>{
  const ref:SymbolRow={file:'A',name:'sum',binding:'global',section:null,offset:0};
  for (const {id,variants} of execution) for (const {question,answer} of variants) {
    const nums=(question.match(/-?\d+/g)??[]).map(Number);
    if (id==='elf-symbol') expect(answer).toBe(question.includes('UND')?'Внешняя ссылка':'Определение');
    if (id==='elf-resolution') {
      const files=question.split('только ')[1].split('.')[0].split(', ');
      const r=resolve(ref,files.map(file=>({...ref,file,name:file==='E'?'sub':'sum',binding:file==='D'?'local':'global',section:'.text'})));
      expect(answer).toBe(r.status==='missing'?'Нет определения':r.status==='duplicate'?'Конфликт':'Определение '+r.matches[0].file);
    }
    if (id==='absolute-field') expect(answer).toBe(String(relocate(nums[0],nums[1],nums[2]).field??'ошибка'));
    if (id==='load-range') {
      const {cells}=loadSegment(nums[1],nums[2],64);
      expect(answer).toBe([cells.filter(c=>c.from===null).length,cells.at(-1)!.address+1].join(' '));
    }
    if (id==='entry-byte') {
      const {valid,start}=loadSegment(nums[2],nums[3],nums[4]);
      expect(answer).toBe(!valid?'ошибка':!start?'вне':String(start.from??'ноль'));
    }
  }
});
