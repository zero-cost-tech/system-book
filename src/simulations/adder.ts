function signed(value: number) {
  return value >= 8 ? value-16 : value;
}

export function add4(a:number,b:number) {
  for (const n of [a,b]) {
    if (!Number.isInteger(n) || n < 0 || n > 15) throw new RangeError('Требуется число от 0 до 15');
  }
  const total = a+b;
  const exact = signed(a)+signed(b);
  const low = total % 16;
  return {total,low,bits:low.toString(2).padStart(4,'0'),carry:total>=16,
    left:signed(a),right:signed(b),exact,result:signed(low),overflow:exact < -8 || exact > 7};
}
