import { covers } from './layout';

export type Defect='lost'|'stale'|'range'|'twice';

export function referenceTrace(scenario:Defect,offset:number,width:number){
  if(!Number.isInteger(offset) || offset<0 || offset>4 || ![1,2].includes(width)) throw new RangeError('Смещение 0–4, длина 1 или 2 Б');
  let live='A',owner='A',saved='—';
  function snapshot(message:string,problem:Defect|null=null,inspect=false){
    return {live,owner,saved,message,problem,inspect};
  }
  const trace=[snapshot('Выделен A на четыре байта с адреса 8. Ссылка p ведёт к A.')];
  if(scenario==='lost'){
    owner='—';
    trace.push(snapshot('Потеряли единственную ссылку p. Блок A всё ещё занят. Утечка.','lost'));
    return trace;
  }
  if(scenario==='range'){
    if(!covers(8,4,8+offset,width)){
      trace.push(snapshot('Запрос выходит за пределы A. Проверка отклонила чтение целиком.','range',true));
      return trace;
    }
    trace.push(snapshot(`Прочитано ${width} Б с адреса ${8+offset}. Весь диапазон лежит в A.`,null,true));
  } else{
    saved=owner;
    trace.push(snapshot('В q сохранили ссылку на A. Обе ссылки указывают на один объект.'));
  }
  live='—';
  owner='—';
  trace.push(snapshot('Вернули A по p и очистили p. Жизнь A закончилась.'+(saved==='A'?' В q осталась висячая ссылка.':'')));
  if(scenario==='twice') trace.push(snapshot('Попытка повторно вернуть A через q. Второй возврат запрещён.','twice'));
  if(scenario==='stale'){
    live='B';
    owner='B';
    trace.push(snapshot('По адресам 8–11 создали B. Ссылка p теперь указывает на B.'));
    trace.push(snapshot('Попытка чтения через q отклонена. Ссылка принадлежала A, здесь уже B.','stale'));
  }
  return trace;
}

export const objects=['A','B','C','D','E'] as const;
type Node=typeof objects[number];

export function markTrace(rootA:boolean,rootC:boolean,bridge:boolean){
  const graph:Record<Node,Node[]>={A:['B'],B:bridge?['D','C']:['D'],C:['E'],D:[],E:['C']};
  const marked=new Set<Node>(),pending:Node[]=[];
  let edges=0;
  function discover(n:Node){
    if(marked.has(n)) return;
    marked.add(n);
    pending.push(n);
  }
  function state(active:Node|null,message:string,swept=false) {
    return {active,message,edges,marked:[...marked],pending:[...pending],removed:swept?objects.filter(n=>!marked.has(n)):[],swept};
  }
  const trace=[state(null,'До обхода все пять объектов в памяти.')];
  if(rootA) discover('A');
  if(rootC) discover('C');
  trace.push(state(null,pending.length?'Отметили цели корней, добавили их в очередь.':'Нет корней. Очередь пуста.'));
  while(pending.length){
    const from=pending.shift()!;
    const out=graph[from];
    edges+=out.length;
    for(const to of out) discover(to);
    trace.push(state(from,out.length?`Просматриваем ${from} → ${out.join(', ')}. В очередь попадают только новые цели.`:`Из ${from} нет исходящих ссылок.`));
  }
  trace.push(state(null,'Очередь пуста. Проверяем все пять объектов и освобождаем непомеченные.',true));
  return trace;
}
