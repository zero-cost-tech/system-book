export function patterns(width: number) {
  if (!Number.isInteger(width) || width < 1 || width > 4) throw new RangeError('От 1 до 4 бит');
  return Array.from({ length: 2 ** width }, (_, index) => index.toString(2).padStart(width, '0'));
}

export function flip(bits: string, index: number) {
  if (!/^[01]{1,4}$/.test(bits) || !Number.isInteger(index) || !bits[index]) {
    throw new RangeError('Проверьте код и позицию бита');
  }
  return bits.slice(0, index) + (bits[index] === '1' ? '0' : '1') + bits.slice(index + 1);
}
