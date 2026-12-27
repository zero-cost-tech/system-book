import { byte } from './byte';

type Register = 'A' | 'B' | 'T';
type Copy = [to:Register,from:Register];
const swap:Copy[] = [['T','A'],['A','B'],['B','T']];
const overwrite:Copy[] = [['A','B'],['B','A']];

export function copies(a:number,b:number,save:boolean) {
  const values = {A:byte(a).unsigned,B:byte(b).unsigned,T:0};
  return (save?swap:overwrite).map(([to,from])=>{
    const before = values[to];
    values[to] = values[from];
    return {from,to,before,after:{...values}};
  });
}

export type AluOp = 'ADD' | 'XOR' | 'AND';
export function alu(op:AluOp,a:number,b:number) {
  const left = byte(a);
  const right = byte(b);
  const exact = left.signed + right.signed;
  const result = op==='ADD'?(a+b)%256:op==='XOR'?a^b:a&b;
  return {result, z:result===0, n:result>=128,
    c:op==='ADD' && a+b>255, v:op==='ADD' && (exact < -128 || exact>127)};
}

export type Direction = 'read' | 'write';

export function transfer(memory:readonly number[],address:number,register:number,direction:Direction) {
  if (!Number.isInteger(address) || address<0 || address>=memory.length || memory.length>16) {
    throw new RangeError('Адрес вне памяти учебной машины');
  }
  const value = byte(memory[address]).unsigned;
  const a = byte(register).unsigned;
  return direction==='read'
    ? {register:value,memory,data:value}
    : {register:a,memory:memory.with(address,a),data:a};
}
