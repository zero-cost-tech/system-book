export const nodes=[20,40,30,10,99] as const;
export const head=3;

export function insertion(after:number) {
  if (!Number.isInteger(after) || after<0 || after>3) throw new RangeError('Требуется индекс от 0 до 3');
  const array:(number|undefined)[]=[10,20,30,40,undefined];
  const next:(number|undefined)[]=[2,undefined,1,0,undefined];
  let at=head;
  const arrays=[{data:[...array],to:-1,from:-1}];
  const links=[{next:[...next],at,phase:'start'}];
  for (let i=3;i>after;i--) {
    array[i+1]=array[i];
    arrays.push({data:[...array],to:i+1,from:i});
  }
  array[after+1]=99;
  arrays.push({data:[...array],to:after+1,from:-1});
  for (let i=0;i<after;i++) {
    at=next[at]!;
    links.push({next:[...next],at,phase:'walk'});
  }
  next[4]=next[at];
  links.push({next:[...next],at:4,phase:'prepare'});
  next[at]=4;
  links.push({next:[...next],at,phase:'connect'});
  return {arrays,links};
}

export type RingAction='take'|number;

export function ringTrace(actions:readonly RingAction[]) {
  if (actions.length>32) throw new RangeError('Можно выполнить до 32 операций');
  const slots=Array<number|undefined>(4).fill(undefined);
  let read=0;
  let count=0;
  function state(kind:'start'|'full'|'empty'|'put'|'take',value?:number) {
    return {read,count,write:(read+count)%4,slots:[...slots],kind,value};
  }
  const history=[state('start')];
  for (const action of actions) {
    if (action==='take') {
      if (!count) history.push(state('empty'));
      else {
        const value=slots[read];
        slots[read]=undefined;
        read=(read+1)%4;
        count--;
        history.push(state('take',value));
      }
    } else {
      if (!Number.isInteger(action) || action<0 || action>99) throw new RangeError('Требуется число от 0 до 99');
      if (count===4) history.push(state('full',action));
      else {
        slots[(read+count)%4]=action;
        count++;
        history.push(state('put',action));
      }
    }
  }
  return history;
}

export type Scenario='normal'|'removed'|'hole'|'full';
export function probe(key:number,scenario:Scenario) {
  if (!Number.isInteger(key) || key<0 || key>99) throw new RangeError('Требуется ключ от 0 до 99');
  const table:(number|'deleted'|undefined)[]=[13,undefined,undefined,3,8];
  if (scenario==='removed') table[4]='deleted';
  if (scenario==='hole') table[4]=undefined;
  if (scenario==='full') {
    table[1]=1;
    table[2]=2;
  }
  const order:number[]=[];
  let found=false;
  for (let i=0;i<table.length;i++) {
    const at=(key+i)%table.length;
    order.push(at);
    found=table[at]===key;
    if (found || table[at]===undefined) break;
  }
  return {table,order,found};
}
