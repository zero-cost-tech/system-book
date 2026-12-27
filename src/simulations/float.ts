export function inspectFloat(hex:string) {
  if (!/^[\da-f]{8}$/i.test(hex)) return;
  const buffer = new DataView(new ArrayBuffer(4));
  const raw = parseInt(hex,16);
  buffer.setUint32(0,raw,false);
  const value = buffer.getFloat32(0,false);
  const bits = raw.toString(2).padStart(32,'0');
  const exponent = (raw >>> 23) & 255;
  const fraction = raw & 0x7fffff;
  const kind = exponent === 255 ? fraction ? 'NaN' : 'Бесконечность'
    : exponent === 0 ? fraction ? 'Субнормальное число' : 'Ноль' : 'Нормальное число';
  return {value,kind,exponent,sign:bits[0],stored:bits.slice(1,9),fraction:bits.slice(9)};
}
