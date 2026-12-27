import { expect,test } from 'vitest';
import { filesystems } from '../../src/content/exercises/filesystems';
import { busy,fileByte,pathTrace,placeFile } from '../../src/simulations/files';

test('нуль в данных, разреженный участок, последний байт и конец',()=>{
  const bytes=Array.from({length:17},(_,i)=>fileByte(i));
  expect(bytes.map(b=>b.value)).toEqual([65,66,0,68,0,0,0,0,70,71,72,73,80,81,null,null,null]);
  expect(bytes[2]).toMatchObject({kind:'data',block:6,within:2});
  expect(bytes[7]).toMatchObject({kind:'hole',block:null,within:3});
  expect(bytes[13]).toMatchObject({kind:'data',block:9,within:1});
  expect(bytes[14]).toMatchObject({kind:'end',block:null});
  for(const offset of [-1,0.5,17]) expect(()=>fileByte(offset)).toThrow();
});
test('проверяем 24 пути, запрет поиска раньше проверки существования и прав чтения',()=>{
  for(const name of ['log','copy','latest'] as const) for(const search of [true,false]) for(const read of [true,false]) for(const present of [true,false]){
    const trace=pathTrace(name,search,read,present);
    const reason=!search?'search':name!=='copy' && !present?'missing':read?'ok':'read';
    expect(trace.at(-1)?.status).toBe(reason);
    expect(trace.some(s=>s.at==='link')).toBe(search && name==='latest');
    expect(trace.some(s=>s.at==='file')).toBe(reason==='ok'||reason==='read');
  }
});
test('единая выдача либо список участков, при отказе нет частичного занятия',()=>{
  for(let n=1;n<=9;n++) for(const one of [true,false]){
    const row=placeFile(n,one);
    const ok=n<=(one?3:8);
    expect(row.selected).toHaveLength(ok?n:0);
    expect(row.left+row.selected.length).toBe(8);
    expect(row.ranges.flatMap(r=>Array.from({length:r.length},(_,i)=>r.block+i))).toEqual(row.selected);
    for(const range of row.ranges) expect(row.selected[range.index]).toBe(range.block);
    expect(row.selected.some(v=>busy.some(b=>b===v))).toBe(false);
    if(one && ok) expect(row.ranges).toHaveLength(1);
  }
  expect(placeFile(3,true).selected).toEqual([7,8,9]);
  expect(placeFile(3,false).selected).toEqual([0,1,4]);
  for(const n of [0,1.5,10]) expect(()=>placeFile(n,false)).toThrow();
});
test('сверка ответов для файлов и каталогов',()=>{
  const questions=(id:string)=>filesystems.find(t=>t.id===id)!.variants;
  for(const p of questions('inode-map')){
    const row=fileByte(Number(p.question.match(/смещения (\d+)/)![1]));
    expect(p.answer).toBe([row.block,row.within].join(' '));
  }
  for(const p of questions('inode-read')){
    const [,count,start]=p.question.match(/до (\d+) Б с позиции (\d+)/)!.map(Number);
    const bytes=Array.from({length:count},(_,i)=>fileByte(start+i)).filter(r=>r.kind!=='end');
    const allocated=new Set(bytes.flatMap(b=>b.block===null?[]:[b.block]));
    expect(p.answer).toBe([bytes.length,allocated.size].join(' '));
  }
  expect(questions('link-count').map(p=>p.answer)).toEqual(['1','1','3','0','3']);
  for(const p of questions('path-stop')){
    const q=p.question;
    const name=q.includes('/data/copy')?'copy':q.includes('/data/log')?'log':'latest';
    const end=pathTrace(name,q.includes('data разрешён'),q.includes('17 разрешено'),q.includes('log ведёт')).at(-1)!;
    expect(p.options?.indexOf(p.answer)).toBe(['search','missing','read','ok'].indexOf(end.status??''));
  }
  for(const p of questions('extent-address')){
    const i=Number(p.question.match(/блока файла (\d+)/)![1]);
    expect(p.answer).toBe(String(placeFile(8,false).selected[i]));
  }
  for(const p of questions('extent-count')){
    const count=Number(p.question.match(/Требуется блоков — (\d)/)![1]);
    expect(p.answer).toBe([true,false].map(flag=>placeFile(count,flag).ranges.length).join(' '));
  }
});
