import { alignUp,readWord } from './layout';

export const orders=['ABC','ACB','BAC','BCA','CAB','CBA'];

export function recordLayout(order:string) {
  if (!orders.includes(order)) throw new RangeError('Требуются три поля A, B и C без повторений');
  let cursor=0;
  const fields=Array.from(order,name=>{
    const width=name==='A'?1:name==='B'?4:2;
    const {start,skip}=alignUp(cursor,width);
    cursor=start+width;
    return {name,width,start,skip};
  });
  const {start:size,skip:tail}=alignUp(cursor,4);
  const bytes=Array.from({length:size},(_,i)=>
    fields.find(f=>i>=f.start && i<f.start+f.width)?.name??(i>=cursor?'tail':'gap'));
  return {fields,bytes,tail,size};
}

export const invalidRecord={
  length:'В записи должно быть четыре байта.',
  tag:'Неизвестный тег. Разрешены 0 и 1.',
  reserved:'Байт с адресом 1 зарезервирован. Ожидается ноль.',
  flag:'Флаг может быть только 0 или 1.',
  spare:'У флага байт с адресом 3 должен быть нулём.',
};

type Decoded =
  | {kind:'error';cause:keyof typeof invalidRecord}
  | {kind:'flag';value:boolean}
  | {kind:'count';value:number};

export function readVariant(bytes:Uint8Array):Decoded {
  if (bytes.length!==4) return {kind:'error',cause:'length'};
  if (bytes[0]>1) return {kind:'error',cause:'tag'};
  if (bytes[1]!==0) return {kind:'error',cause:'reserved'};
  if (bytes[0]===1) return {kind:'count',value:readWord(bytes,2,true).value};
  if (bytes[2]>1) return {kind:'error',cause:'flag'};
  if (bytes[3]!==0) return {kind:'error',cause:'spare'};
  return {kind:'flag',value:bytes[2]===1};
}
