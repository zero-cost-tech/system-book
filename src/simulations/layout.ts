import { span } from './memory';

const addressLimit=2**32;

export function covers(base:number,length:number,start:number,width:number) {
  if (![base,length,start,width].every(n=>Number.isSafeInteger(n) && n>=0 && n<=addressLimit) ||
      length>addressLimit-base) throw new RangeError('Область вне 32-битного пространства');
  return start>=base && start<=base+length && width<=length-(start-base);
}

export const snapshot = () => Uint8Array.of(9,1,9,3,255,18,42,0,2,6,52,18,1,7,0,4);

type Read = {address:number;kind:'byte';value:number} | {address:number;kind:'null'|'outside'};

export function follow(memory:Uint8Array,start:number,depth:number):Read[] {
  if (memory.length>255 || !Number.isInteger(start) || start<0 || start>255 ||
      !Number.isInteger(depth) || depth<1 || depth>3) throw new RangeError('Проверьте размер памяти, адрес и число чтений');
  const trace:Read[]=[];
  let address=start;
  for (let i=0;i<depth;i++) {
    if (address===255 || address>=memory.length) {
      trace.push({address,kind:address===255?'null':'outside'});
      break;
    }
    const value=memory[address];
    trace.push({address,kind:'byte',value});
    address=value;
  }
  return trace;
}

export function readWord(memory:Uint8Array,start:number,little:boolean) {
  if (!covers(0,memory.length,start,2)) throw new RangeError('Нужны два соседних байта');
  const view=new DataView(memory.buffer,memory.byteOffset,memory.byteLength);
  return {value:view.getUint16(start,little),high:memory[start+Number(little)],low:memory[start+Number(!little)]};
}
export function alignUp(address:number,alignment:number) {
  if (!Number.isInteger(address) || address<0 || address>=addressLimit ||
      ![1,2,4,8].includes(alignment)) throw new RangeError('Проверьте адрес и выравнивание');
  const remainder=address%alignment;
  const skip=remainder===0?0:alignment-remainder;
  if (address+skip>=addressLimit) throw new RangeError('Нет подходящего адреса');
  return {start:address+skip,skip};
}

export function arrayElement(base:number,count:number,stride:number,index:number) {
  if (!Number.isInteger(count) || count<0 || !Number.isInteger(stride) || stride<1 || stride>8 ||
      !Number.isInteger(index) || index<0 || !covers(0,addressLimit,base,count*stride)) {
    throw new RangeError('Проверьте параметры массива');
  }
  if (index>=count) return;
  const start=base+index*stride;
  return {start,...span(start,stride,8)};
}
