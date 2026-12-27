export type Circuit = 'single' | 'pair' | 'select' | 'adder';
export type Gate = 'И' | 'ИЛИ' | 'Искл. ИЛИ' | 'НЕ';

export function gate(op:Gate,a:boolean,b:boolean) {
  switch (op) {
    case 'И': return a && b;
    case 'ИЛИ': return a || b;
    case 'Искл. ИЛИ': return a !== b;
    case 'НЕ': return !a;
  }
}

export function circuit(kind:Circuit,a:boolean,b:boolean,c:boolean,op:Gate='И') {
  switch (kind) {
    case 'single': return [['Y',gate(op,a,b)]] as const;
    case 'pair': {
      const t = a && b;
      return [['T',t],['Y',t||c]] as const;
    }
    case 'select': {
      const left = a && !c;
      const right = b && c;
      return [['L',left],['R',right],['Y',left||right]] as const;
    }
    case 'adder': {
      const partial = a !== b;
      return [['P',partial],['S',partial !== c],['K',(a && b) || (partial && c)]] as const;
    }
  }
}

export function truth(kind:Circuit,op:Gate) {
  const size = kind === 'single' ? op === 'НЕ' ? 1 : 2 : 3;
  return Array.from({length:2**size},(_,index) => {
    const input = index.toString(2).padStart(size,'0');
    return {input,values:circuit(kind,input[0]==='1',input[1]==='1',input[2]==='1',op)};
  });
}
