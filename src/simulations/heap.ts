import { alignUp } from './layout';

export type Policy='first'|'arena'|'pool';
export const names=['A','B','C','D','E','F'] as const;
type Name=typeof names[number];
export type Request={id:Name;size:number}|{id:Name};
interface Block {
  base:number;
  length:number;
  used:number;
  label:Name|'free'|'retired';
}

function empty(base:number,length:number):Block {return {base,length,label:'free',used:0};}

export function heapTrace(requests:readonly Request[],policy:Policy='first'){
  if(requests.length>24) throw new RangeError('Допустимо до 24 операций');
  const blocks=policy==='pool'?[0,8,16,24].map(base=>empty(base,8)):[empty(0,32)];
  function snapshot(message:string,base:number|null=null,accepted=true){
    let free=0,largest=0,padding=0,retired=0;
    for(const block of blocks){
      if(block.label==='free'){
        free+=block.length;
        largest=Math.max(largest,block.length);
      } else if(block.label==='retired') retired+=block.length;
      else padding+=block.length-block.used;
    }
    return {blocks:blocks.map(b=>({...b})),message,base,accepted,free,largest,padding,retired};
  }
  const trace=[snapshot('Все 32 байта свободны.')];
  for(const req of requests){
    const who=req.id;
    const index=blocks.findIndex(b=>b.label===who);
    if('size' in req){
      if(!Number.isInteger(req.size) || req.size<1 || req.size>32) throw new RangeError('Запрос от 1 до 32 байтов');
      if(index!==-1){
        trace.push(snapshot(`${who} уже занимает блок.`,null,false));
        continue;
      }
      const required=policy==='pool'?8:alignUp(req.size,4).start;
      const slot=blocks.findIndex(b=>b.label==='free' && b.length>=required);
      if(policy==='pool' && req.size>8){
        trace.push(snapshot('Запрос больше одной ячейки пула.',null,false));
      } else if(slot===-1){
        trace.push(snapshot(`Для ${who} нет свободного блока на ${required} Б подряд.`,null,false));
      } else {
        const {base,length}=blocks[slot];
        blocks[slot]={base,length:required,used:req.size,label:who};
        if(length>required) blocks.splice(slot+1,0,empty(base+required,length-required));
        trace.push(snapshot(`${who} получает блок ${base}–${base+required-1}. Запрос ${req.size} Б, занято ${required} Б.`,base));
      }
      continue;
    }
    if(index===-1) {
      trace.push(snapshot(`У ${who} нет выделенного блока.`,null,false));
      continue;
    }
    const block=blocks[index];
    if(policy==='arena'){
      block.label='retired';
      block.used=0;
      trace.push(snapshot(`${who} завершён. Блок останется занят до общей очистки.`,block.base));
      continue;
    }
    blocks[index]=empty(block.base,block.length);
    let at=index;
    if(policy==='first'){
      if(blocks[at-1]?.label==='free') at--;
      while(blocks[at+1]?.label==='free'){
        blocks[at].length+=blocks[at+1].length;
        blocks.splice(at+1,1);
      }
    }
    const result=blocks[at];
    trace.push(snapshot(`${who} освобождён. Теперь свободен участок ${result.base}–${result.base+result.length-1}.`,result.base));
  }
  return trace;
}

export function batch(size:number):Request[]{
  return [{id:'A',size},{id:'B',size},{id:'C',size},{id:'D',size},{id:'B'},{id:'E',size}];
}
