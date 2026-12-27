export const weights = [8, 4, 2, 1];

export function trace(bits: string) {
  if (!/^[01]{4}$/.test(bits)) throw new RangeError('Нужны четыре бита');
  const sums = [0];
  for (const [i, weight] of weights.entries()) {
    sums.push(sums[i] + (bits[i] === '1' ? weight : 0));
  }
  return sums;
}
