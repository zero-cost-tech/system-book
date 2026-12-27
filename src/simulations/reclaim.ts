type Name='A'|'B'|'C';
interface Resident {
  page:Name;
  byte:number;
  dirty:boolean;
  used:number;
}

export function reclaimTrace(change:boolean,touchB:boolean,fail:boolean){
  const backing={A:8,B:9,C:10};
  const frames:Resident[]=[
    {page:'A',byte:8,dirty:false,used:0},
    {page:'B',byte:9,dirty:false,used:0},
  ];
  let reads=0,writes=0,clock=0;
  function snapshot(slot:number|null,message:string,failed=false){
    return {frames:frames.map(f=>({...f})),backing:{...backing},reads,writes,slot,message,failed};
  }
  const trace=[snapshot(null,'Два кадра заняты. Для каждой страницы есть сохранённая версия.')];
  frames[0]={page:'A',byte:change?42:8,dirty:change,used:++clock};
  trace.push(snapshot(0,change?'Запись в A. Новый байт 42 есть пока только в памяти.':'Чтение A. Сохранённая версия подходит.'));
  if (touchB) {
    frames[1].used=++clock;
    trace.push(snapshot(1,'Чтение B. Теперь A использовали раньше.'));
  }
  for(const name of ['C','A'] as const) {
    const index=frames.findIndex(f=>f.page===name);
    if(index>=0){
      frames[index].used=++clock;
      trace.push(snapshot(index,`${name} уже в кадре. Читаем ${frames[index].byte} без подкачки.`));
      continue;
    }
    const slot=frames[0].used<frames[1].used?0:1;
    const victim=frames[slot];
    trace.push(snapshot(slot,`Нужна ${name}. Исключение. По LRU выбираем кадр со страницей ${victim.page}.`));
    if(victim.dirty) {
      if(fail){
        trace.push(snapshot(slot,'Запись не удалась. Сохраняем кадр за прежней страницей, доступ не завершён.',true));
        break;
      }
      backing[victim.page]=victim.byte;
      victim.dirty=false;
      writes++;
      trace.push(snapshot(slot,`Запись завершена. Для ${victim.page} теперь есть актуальная копия.`));
    }
    reads++;
    frames[slot]={page:name,byte:backing[name],dirty:false,used:++clock};
    trace.push(snapshot(slot,`Перевод ${victim.page} снят. Загрузили ${name}, установили перевод. Повтор дал ${backing[name]}.`));
  }
  return trace;
}

export function coverage(lengthKiB:number,pageKiB:4|2048,entries:number) {
  if(!Number.isInteger(lengthKiB) || lengthKiB<1 || lengthKiB>8192 ||
     !Number.isInteger(entries) || entries<1 || entries>64) throw new RangeError('Проверьте длину и ёмкость TLB');
  const pages=Math.ceil(lengthKiB/pageKiB);
  const total=pages*pageKiB;
  return {pageKiB,pages,total,tail:total-lengthKiB,reach:pageKiB*entries,fits:pages<=entries};
}
