export const conventions={
  arm:{name:'AAPCS64',registers:['X0','X1','X2','X3','X4','X5','X6','X7'],result:'X0',saved:'X19',scratch:'X9'},
  amd:{name:'System V AMD64',registers:['RDI','RSI','RDX','RCX','R8','R9'],result:'RAX',saved:'RBX',scratch:'R11'},
} as const;

export function argument(abi:keyof typeof conventions,position:number) {
  if (!Number.isInteger(position) || position<1 || position>10) throw new RangeError('Номер аргумента от 1 до 10');
  return conventions[abi].registers[position-1]??'стек';
}

export const frameSize=16;
export const emptySP=128;

interface Frame {
  name:'outer'|'inner'|'sum';
  local:number;
  resume:number;
  address:number;
}

export function stackTrace(mode:'nested'|'recursive',initial:number,capacity:number,stuck=false) {
  if (![initial,capacity].every(Number.isInteger) || initial<0 || initial>7 || capacity<1 || capacity>8) {
    throw new RangeError('В модели вход 0–7 и место для 1–8 кадров');
  }
  const recursive=mode==='recursive';
  const stack:Frame[]=[];
  let result:number|null=null;
  function snapshot(pc:number,message:string,failed=false) {
    return {pc,sp:emptySP-stack.length*frameSize,frames:stack.slice(),result,message,failed};
  }
  const trace=[snapshot(8,'Следующая команда вызывает функцию. Стек пуст.')];
  let local=initial;
  for (;;) {
    const parent=stack.at(-1);
    const resume=parent?(recursive?84:44):12;
    const name=recursive?'sum':parent?'inner':'outer';
    if (stack.length===capacity) {
      trace.push(snapshot(parent?.name==='sum'?80:40,'Не хватает места для нового кадра. Вызов отклонён до записи.',true));
      return trace;
    }
    const address=emptySP-(stack.length+1)*frameSize;
    stack.push({name,local,resume,address});
    trace.push(snapshot(recursive?80:parent?60:40,`Вход в ${name}. Сохраняем ${local} и адрес возврата ${resume}.`));
    if (recursive?local===0:Boolean(parent)) break;
    local=recursive?local-(stuck?0:1):local+1;
  }
  while (stack.length) {
    const frame=stack.pop()!;
    const child:number|null=result;
    result=frame.name==='inner'?2*frame.local:frame.local+(child??0);
    const calculation=frame.name==='inner'?'2 × '+frame.local:child===null?'0':frame.local+' + '+child;
    trace.push(snapshot(frame.resume,`${frame.name} возвращает ${calculation} = ${result}. Снимаем один кадр и переходим к ${frame.resume}.`));
  }
  return trace;
}
