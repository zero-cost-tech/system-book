export function byte(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > 255) throw new RangeError('Требуется значение от 0 до 255');
  const data = new DataView(new ArrayBuffer(1));
  data.setUint8(0, value);
  return {
    bits: value.toString(2).padStart(8,'0'),
    hex: value.toString(16).toUpperCase().padStart(2,'0'),
    unsigned: value,
    signed: data.getInt8(0),
  };
}
