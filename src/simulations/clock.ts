export type Device = 'flipflop' | 'counter';
const levels = '0110010';

export function sample(device:Device, input:string, start:number) {
  const count = device==='counter';
  if (!/^[01]{6}$/.test(input) || !Number.isInteger(start) || start<0 || start>(count?3:1)) {
    throw new RangeError('Проверьте шесть входов и начальное состояние');
  }

  let q = start;
  return Array.from(input,(digit,index) => {
    const before = q;
    const edge = count || (levels[index]==='0' && levels[index+1]==='1');
    const data = Number(digit);
    if (edge) q = count ? (q+data)%4 : data;
    return {before,q,edge,data,level:Number(levels[index+1])};
  });
}
