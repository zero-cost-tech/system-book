import { locate } from './memory';

export type Mapping = 'single' | 'direct' | 'associative' | 'ahead';
export type Replacement = 'LRU' | 'FIFO';

interface Line {
  block:number;
  tag:number;
  loaded:number;
  used:number;
}
export interface Access {
  address:number;
  set:number;
  slot:number;
  hit:boolean;
  evicted:number | undefined;
  lines:readonly (Line|undefined)[];
  hits:number;
  misses:number;
  extra:number;
  prefetch?:{block:number;slot:number;evicted?:number};
}

export function parseAddresses(text:string) {
  const values=text.trim().split(/\s+/);
  if (text.length>64 || values.length>12 || values.some(s=>!/^([0-9]|[12][0-9]|3[01])$/.test(s))) {
    throw new RangeError('Нужно от 1 до 12 адресов. Введите числа от 0 до 31 через пробел без ведущих нулей.');
  }
  return values.map(Number);
}

export function cacheTrace(addresses:readonly number[],mapping:Mapping,policy:Replacement='LRU') {
  if (!addresses.length || addresses.length>12) throw new RangeError('Нужно от 1 до 12 обращений');
  const sets = mapping==='direct' || mapping==='ahead'?2:1;
  const lines = Array<Line|undefined>(mapping==='single'?1:2).fill(undefined);
  const recency = policy==='LRU'?'used':'loaded';
  let hits=0;
  let extra=0;
  return addresses.map((address,i):Access=>{
    if (address>31) throw new RangeError('Адрес вне модели');
    const {block} = locate(address,4);
    const set = block%sets;
    const tag = Math.floor(block/sets);
    let slot = lines.findIndex((line,n)=>n%sets===set && line?.tag===tag);
    const hit=slot>=0;
    if (hit) hits++;
    else {
      slot=lines.findIndex((line,n)=>n%sets===set && !line);
      if (slot===-1) {
        slot=set;
        for (let n=set+sets;n<lines.length;n+=sets) {
          if (lines[n]![recency]<lines[slot]![recency]) slot=n;
        }
      }
    }
    const previous=lines[slot];
    lines[slot]={block,tag,loaded:hit?previous!.loaded:i+1,used:i+1};
    let prefetch:Access['prefetch'];
    if (mapping==='ahead' && !hit && block<7) {
      const next = block+1;
      const other = next%sets;
      if (lines[other]?.block!==next) {
        prefetch={block:next,slot:other,evicted:lines[other]?.block};
        lines[other]={block:next,tag:Math.floor(next/sets),loaded:i+1,used:i+1};
        extra++;
      }
    }
    return {address,set,slot,hit,evicted:hit?undefined:previous?.block,
      lines:[...lines],hits,misses:i+1-hits,extra,prefetch};
  });
}
