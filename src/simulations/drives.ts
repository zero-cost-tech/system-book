export function diskTrace(order:readonly number[],initial:number){
  if(order.length<1 || order.length>8 || order.some(n=>!Number.isInteger(n) || n<0 || n>=32) ||
    !Number.isInteger(initial) || initial<0 || initial>7) throw new RangeError('От 1 до 8 блоков 0–31, сектор 0–7');
  let track=0,seek=0,wait=0,read=0;
  function snapshot(target:number,phase:'start'|'seek'|'wait'|'read'){
    const time=seek+wait+read;
    return {target,phase,track,seek,wait,read,time,sector:(initial+time)%8};
  }
  const trace=[snapshot(order[0],'start')];
  for(const block of order){
    const goal=Math.floor(block/8);
    while(track!==goal){
      seek+=2;
      track+=Math.sign(goal-track);
      trace.push(snapshot(block,'seek'));
    }
    const distance=(block-initial-seek-wait-read)%8;
    const turn=(distance+8)%8;
    if(turn){
      wait+=turn;
      trace.push(snapshot(block,'wait'));
    }
    read++;
    trace.push(snapshot(block,'read'));
  }
  return trace;
}

interface FlashPage {id:number;version:number}
export function flashTrace(count:number,repeat:boolean,spare:boolean){
  if(!Number.isInteger(count) || count<1 || count>4) throw new RangeError('От 1 до 4 записей');
  const pages=Array.from<FlashPage|null>({length:spare?12:8}).fill(null);
  const map=[0,1,2,3];
  for(const id of map) pages[id]={id,version:1};
  let host=0,copies=0,erases=0;
  function snapshot(message:string,at:number|null=null,failed=false){
    return {pages:pages.slice(),map:map.slice(),host,copies,erases,at,message,failed};
  }
  const trace=[snapshot('В первом блоке четыре действующие страницы. Остальные блоки стёрты.')];
  for(let i=0;i<count;i++){
    const id=repeat?0:i;
    const slot=4+i;
    pages[slot]={id,version:pages[map[id]]!.version+1};
    map[id]=slot;
    host++;
    trace.push(snapshot(`Новая версия страницы ${id} записана в позицию ${slot}. Перевод изменён.`,slot));
  }
  const survivors=map.filter(position=>position<4);
  if(pages.length-4-host<survivors.length){
    trace.push(snapshot('Не хватает чистых позиций для переноса. Первый блок пока нельзя стереть.',null,true));
    return trace;
  }
  for(const position of survivors){
    const slot=4+host+copies;
    const page=pages[position]!;
    pages[slot]=page;
    map[page.id]=slot;
    copies++;
    trace.push(snapshot(`Переносим актуальную страницу ${page.id} из позиции ${position} в ${slot}.`,slot));
  }
  pages.fill(null,0,4);
  erases++;
  trace.push(snapshot('Все актуальные версии вне первого блока. Стираем его целиком.'));
  return trace;
}
