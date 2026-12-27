import { layout } from '../../src/content/exercises/layout';
import { expect,test } from 'vitest';
import { orders,readVariant,recordLayout } from '../../src/simulations/records';

test('шесть порядков, промежутки, хвост и адреса второго экземпляра',()=>{
  const expected=[
    'A...BBBBCC--','A.CCBBBB','BBBBA.CC','BBBBCCA-','CCA.BBBB','CC..BBBBA---',
  ];
  expect(orders).toHaveLength(6);
  for (const [i,order] of orders.entries()) {
    const {fields,bytes,tail,size}=recordLayout(order);
    expect(bytes.map(x=>x==='gap'?'.':x==='tail'?'-':x).join('')).toBe(expected[i]);
    expect(size).toBe(expected[i].length);
    expect(tail).toBe(bytes.filter(x=>x==='tail').length);
    expect(size-7).toBe(tail+fields.reduce((n,f)=>n+f.skip,0));
    for (const f of fields) expect((size+f.start)%f.width).toBe(0);
  }
  for (const name of ['','AA','AAB','ABCX']) expect(()=>recordLayout(name)).toThrow();
});

test('выбор ветви, зарезервированный байт и приоритет ошибок',()=>{
  for (let n=0;n<65536;n++) {
    const bytes=Uint8Array.of(1,0,n%256,Math.floor(n/256));
    const counter=readVariant(bytes);
    if (counter.kind!=='count' || counter.value!==n) throw new Error('Счётчик '+n);
    bytes[0]=0;
    const result=readVariant(bytes);
    if (n<2) expect(result).toEqual({kind:'flag',value:n===1});
    else if (result.kind!=='error' || result.cause!==(n%256>1?'flag':'spare')) throw new Error('Флаг '+n);
  }
  for (let n=1;n<256;n++) {
    expect(readVariant(Uint8Array.of(0,n,3,7))).toEqual({kind:'error',cause:'reserved'});
    expect(readVariant(Uint8Array.of(1,n,0,0))).toEqual({kind:'error',cause:'reserved'});
    if (n>1) expect(readVariant(Uint8Array.of(n,1,1,1))).toEqual({kind:'error',cause:'tag'});
  }
  for (const n of [0,3,5]) expect(readVariant(new Uint8Array(n))).toEqual({kind:'error',cause:'length'});
});
test('варианты упражнений совпадают с расположением и первым отказом',()=>{
  for (const {id,variants} of layout) for (const {question,answer} of variants) {
    if (id==='record-stride' || id==='field-offsets') {
      const record=recordLayout(question.match(/[ABC]{3}/)![0]);
      const offsets=record.fields.map(f=>f.start);
      const nextB=record.size+record.bytes.indexOf('B');
      expect(answer).toBe(id==='record-stride'?[record.size,nextB].join(' '):offsets.join(' '));
    }
    if (id==='read-tag' || id==='validate-tag') {
      const input=Uint8Array.from(question.match(/\[([\d ]+)\]/)![1].split(' '),Number);
      const decoded=readVariant(input);
      if (id==='read-tag') {
        if (decoded.kind==='error') throw new Error(question);
        expect(answer).toBe((decoded.kind==='count'?'Счётчик ':'Флаг ')+Number(decoded.value));
      } else {
        const errorAt={length:'',tag:'0',reserved:'1',flag:'2',spare:'3'};
        expect(answer).toBe(decoded.kind==='error'?errorAt[decoded.cause]:'нет');
      }
    }
  }
});
