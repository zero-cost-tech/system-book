export function series(count:number,latency:number,interval:number) {
  if (![count,latency,interval].every(n=>Number.isSafeInteger(n) && n>=1) ||
      count>8 || latency>12 || interval>latency) throw new RangeError('Проверьте параметры серии');
  return Array.from({length:count},(_,i)=>({start:i*interval,end:i*interval+latency}));
}

export function locate(address:number,lineSize:number) {
  if (!Number.isSafeInteger(address) || address<0 || address>0xffff_ffff ||
      ![2,4,8,16,32,64].includes(lineSize)) throw new RangeError('Проверьте адрес и размер строки');
  const offset = address%lineSize;
  const start = address-offset;
  return {block:start/lineSize,start,end:start+lineSize-1,offset};
}

export function span(address:number,width:number,lineSize:number) {
  if (!Number.isInteger(width) || width<1 || width>64) throw new RangeError('Нужны от 1 до 64 байтов');
  const first = locate(address,lineSize);
  const last = locate(address+width-1,lineSize);
  const count = last.block-first.block+1;
  return {first,last,count,bytes:count*lineSize};
}
