import { decode, mnemonic, runProgram } from './cpu';

const base = { LD:0x10, ADD:0x20, ST:0x30, JZ:0x40 };

export function encode(op:keyof typeof base, arg:number) {
  const code=base[op]+arg;
  if (decode(code).op!==op) throw new RangeError('Операнд не помещается в поле команды');
  return code;
}

export function translated(input:number,increment:number,destination:number,intermediate=false) {
  const code=[encode('LD',0),encode('ADD',increment)];
  if (intermediate) code.push(encode('ST',destination));
  code.push(encode('ADD',1),encode('ST',destination),0);
  const stores:number[]=[];
  const steps=runProgram(code,input).filter(f=>f.phase==='execute' || f.phase==='halt').map(f=>{
    const opcode=code[f.address];
    if (decode(opcode).op==='ST') stores.push(f.memory[destination]);
    return {opcode,text:mnemonic(opcode),a:f.a,value:f.memory[destination],stores:[...stores]};
  });
  return {code,steps};
}

export function work(calls:number,threshold:number,compile:number) {
  if (![calls,threshold,compile].every(Number.isInteger) || calls<0 || calls>20 ||
      threshold<0 || threshold>20 || compile<0 || compile>40) {
    throw new RangeError('В модели до 20 вызовов и до 40 единиц работы на трансляцию');
  }
  const interpreted=Math.min(calls,threshold)*6;
  const compilation=calls>threshold?compile:0;
  const native=(calls-Math.min(calls,threshold))*2;
  const total=interpreted+compilation+native;
  return {interpreted,compilation,native,total,baseline:6*calls};
}
