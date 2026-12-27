export const inode={number:17,length:14,blocks:[6,null,2,9]} as const;
const contents:Record<number,number[]>={6:[65,66,0,68],2:[70,71,72,73],9:[80,81,0,0]};
export function fileByte(offset:number){
  if(!Number.isInteger(offset) || offset<0 || offset>16) throw new RangeError('Смещение от 0 до 16 Б');
  if(offset>=inode.length) return {kind:'end',index:null,block:null,within:null,value:null} as const;
  const index=Math.floor(offset/4);
  const within=offset%4;
  const block=inode.blocks[index];
  if(block===null) return {kind:'hole',index,block,within,value:0} as const;
  return {kind:'data',index,block,within,value:contents[block][within]} as const;
}

export type EntryName='log'|'copy'|'latest';
type Location='root'|'data'|'link'|'file';
type Status='search'|'missing'|'read'|'ok'|null;

export function pathTrace(name:EntryName,search:boolean,read:boolean,present:boolean){
  function state(at:Location,message:string,status:Status=null){
    return {at,message,status};
  }
  const trace=[state('root','Начинаем в корне. Поиск здесь разрешён.'),state('data','По имени data найден каталог 5.')];
  function lookup(entry:EntryName){
    if(!search) return state('data','Поиск внутри data запрещён. До имени файла не дошли.','search');
    if(entry==='log' && !present) return state('data','В data нет имени log. Другая запись copy всё ещё существует.','missing');
    if(entry==='latest') return state('link','Ссылка latest содержит путь log. Ищем его относительно data.');
    return state('file',`Запись ${entry} ведёт к узлу 17. Осталось проверить чтение.`);
  }
  trace.push(lookup(name));
  if(trace.at(-1)?.at==='link'){
    trace.push(state('data','Возвращаемся в каталог, содержащий ссылку.'));
    trace.push(lookup('log'));
  }
  if(trace.at(-1)?.at==='file') trace.push(read
    ?state('file','Чтение разрешено. Можно открыть файл с узлом 17.','ok')
    :state('file','Узел 17 найден, чтение его данных запрещено.','read'));
  return trace;
}

export const busy=[2,3,6,10] as const;
export function placeFile(count:number,oneRun:boolean){
  if(!Number.isInteger(count) || count<1 || count>9) throw new RangeError('От 1 до 9 блоков');
  const free=Array.from({length:12},(_,i)=>i).filter(n=>!busy.some(b=>b===n));
  const start=oneRun?free.findIndex((n,i)=>free[i+count-1]===n+count-1):0;
  const selected=start<0 || count>free.length?[]:free.slice(start,start+count);
  const ranges:{index:number;block:number;length:number}[]=[];
  for(const [index,block] of selected.entries()){
    const last=ranges.at(-1);
    if(last && last.block+last.length===block) last.length++;
    else ranges.push({index,block,length:1});
  }
  return {selected,ranges,left:free.length-selected.length};
}
