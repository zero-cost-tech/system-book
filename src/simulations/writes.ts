import { cacheTrace } from './cache';

export type WritePolicy = 'through' | 'back';

export const initialBytes = () => Uint8Array.of(10,11,12,13,14,15,16,17);

export function writeTrace(value:number,policy:WritePolicy) {
  if (!Number.isInteger(value) || value<0 || value>255) throw new RangeError('Требуется байт');
  const memory = initialBytes();
  let line = new Uint8Array(4);
  let dirty = false;
  let written = 0;
  let bytes = 0;
  const stores = [40,value,undefined,undefined,undefined];
  return cacheTrace([1,1,1,5,1],'single').map(({address,hit,evicted},i)=>{
    const start = address-address%4;
    const store = stores[i];
    const sent = dirty && evicted!==undefined;
    if (sent) {
      memory.set(line,evicted*4);
      dirty = false;
      written++;
      bytes+=4;
    }
    if (!hit) line = memory.slice(start,start+4);
    if (store!==undefined) {
      line[address-start] = store;
      if (policy==='back') dirty = true;
      else {
        memory[address] = store;
        written++;
        bytes++;
      }
    }
    return {address,start,store,dirty,hit,sent,written,bytes,
      result:line[address-start],line:line.slice(),memory:memory.slice()};
  });
}
