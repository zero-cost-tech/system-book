import { alu,transfer } from './machine';
import { byte } from './byte';

export type Scenario = 'linear' | 'branch' | 'loop' | 'interrupt';
export const programs = {
  linear:[0x10,0x21,0x31,0x00],
  branch:[0x10,0x21,0x44,0x31,0x00],
  loop:[0x10,0x21,0x42,0x31,0x00],
  interrupt:[0x10,0x21,0x31,0x00,0x33,0x60],
} as const;

export function decode(code:number) {
  byte(code);
  const arg = code%16;
  if (code===0) return {op:'HALT',arg} as const;
  if (code===0x60) return {op:'RET',arg} as const;
  if (code>=0x10 && code<=0x13) return {op:'LD',arg} as const;
  if (code>=0x20 && code<=0x2f) return {op:'ADD',arg} as const;
  if (code>=0x30 && code<=0x33) return {op:'ST',arg} as const;
  if (code>=0x40 && code<=0x4f) return {op:'JZ',arg} as const;
  throw new RangeError('Неизвестный код или недопустимый адрес данных');
}

export function mnemonic(code:number) {
  const {op,arg} = decode(code);
  return op==='HALT' || op==='RET'?op:op+' '+arg;
}

interface State {
  pc:number;
  a:number;
  z:boolean;
  memory:readonly number[];
  savedPC:number|null;
}
interface Frame extends State {
  phase:'start'|'fetch'|'decode'|'execute'|'interrupt'|'halt'|'limit';
  address:number;
  message:string;
}

export const instructionLimit = 12;

export function runCpu(scenario:Scenario,initial:number,interruptAfter=1) {
  if (!Number.isInteger(interruptAfter) || interruptAfter<1 || interruptAfter>3) {
    throw new RangeError('Выберите одну из трёх границ команд');
  }
  return runProgram(programs[scenario],initial,scenario==='interrupt'?interruptAfter:undefined);
}

export function runProgram(program:readonly number[],initial:number,interruptAfter?:number) {
  const state:State = {pc:0,a:0,z:false,memory:[byte(initial).unsigned,99,0,0],savedPC:null};
  const trace:Frame[] = [];
  function record(phase:Frame['phase'],message:string,address=state.pc) {
    trace.push({...state,phase,message,address});
  }
  record('start','Начало. PC указывает на первую команду.');
  for (let count=0;count<instructionLimit;count++) {
    if (count===interruptAfter) {
      state.savedPC=state.pc;
      state.pc=4;
      record('interrupt',`Сохраняем адрес ${state.savedPC}. Обработчик начинается с адреса 4.`);
    }
    const address = state.pc;
    const code = program[address];
    if (code===undefined) throw new RangeError('Выборка вне программы');
    record('fetch',`Из памяти команд по адресу ${address} прочитан байт 0x${byte(code).hex}.`);
    const {op,arg} = decode(code);
    record('decode',`Декодируем 0x${byte(code).hex} как ${mnemonic(code)}.`);
    let next = address+1;
    let message:string;
    switch (op) {
      case 'LD':
        state.a=transfer(state.memory,arg,state.a,'read').register;
        message=`Читаем M[${arg}] в A. Получили ${state.a}.`;
        break;
      case 'ST':
        state.memory=transfer(state.memory,arg,state.a,'write').memory;
        message=`Пишем ${state.a} из A в M[${arg}].`;
        break;
      case 'ADD': {
        const {result,z} = alu('ADD',state.a,arg);
        message=`${state.a} + ${arg} → в A остаётся ${result}. Z = ${Number(z)}.`;
        state.a=result;
        state.z=z;
        break;
      }
      case 'JZ':
        if (state.z) next=arg;
        message=state.z?'Z = 1. Переходим по указанному адресу.':'Z = 0. Продолжаем по порядку.';
        break;
      case 'RET':
        if (state.savedPC===null) throw new Error('Нет адреса возврата');
        next=state.savedPC;
        state.savedPC=null;
        message='Возвращаем сохранённый адрес в PC.';
        break;
      case 'HALT':
        record('halt','Остановка. PC остаётся на команде HALT.');
        return trace;
    }
    state.pc=next;
    record('execute',message+` Следующий адрес — ${next}.`,address);
  }
  record('limit',`Выполнено ${instructionLimit} команд. Показ остановлен по лимиту. Машина не встречала HALT.`);
  return trace;
}
