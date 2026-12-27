import {contents,sampleEnd,sampleStart} from './virtualization';

// Fixed module: (memory 1 1), import env.echo(i32) -> i32,
// read(i32) -> i32 = echo(i32.load align=1 (local.get 0)). No learner code.
const program=Uint8Array.of(
  0,97,115,109,1,0,0,0,
  1,6,1,96,1,127,1,127,
  2,12,1,3,101,110,118,4,101,99,104,111,0,0,
  3,2,1,0,
  5,4,1,1,1,1,
  7,8,1,4,114,101,97,100,0,1,
  10,11,1,9,0,32,0,40,0,0,16,0,11,
  11,16,1,0,65,248,255,3,11,8,...contents,
);

export function runWasm(address:number,linked:boolean){
  if(!Number.isInteger(address)||address<sampleStart||address>sampleEnd)
    throw new RangeError('Адрес вне диапазона опыта');
  if(typeof WebAssembly==='undefined') return {status:'unavailable'};
  try{
    const module=new WebAssembly.Module(program);
    const instance=new WebAssembly.Instance(module,{env:linked?{echo:(n:number)=>n}:{}});
    const {read}=instance.exports;
    if(typeof read!=='function') return {status:'unavailable'};
    const value:unknown=read(address);
    if(typeof value==='number') return {status:'ok',value};
  }catch(error){
    if(error instanceof WebAssembly.LinkError) return {status:'link'};
    if(error instanceof WebAssembly.RuntimeError) return {status:'trap'};
  }
  return {status:'unavailable'};
}
