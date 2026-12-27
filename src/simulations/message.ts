export function hexBytes(bytes: Uint8Array) {
  return Array.from(bytes,b => b.toString(16).padStart(2,'0').toUpperCase());
}

export function readMessage(input: string) {
  if (input.length > 1024) return {error:'Слишком длинная запись.'};
  const cells = input.trim().split(/\s+/);
  if (!cells.every(cell => /^[0-9a-f]{2}$/i.test(cell))) return {error:'Нужны пары цифр основания 16 через пробел.'};
  const bytes = Uint8Array.from(cells.map(cell => parseInt(cell,16)));
  if (bytes.length < 2) return {error:'Обрезан заголовок. Нужны два байта.'};
  if ((bytes[0] >>> 4) !== 1) return {error:'Неизвестная версия. Ожидается 1.'};
  if (bytes[0] & 14) return {error:'Установлены резервные биты.'};
  const actual = bytes.length-2;
  if (actual !== bytes[1]) return {error:`Длина не совпала. Объявлено байт — ${bytes[1]}, получено — ${actual}.`};
  try {
    const text = new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes.subarray(2));
    return {text,urgent:!!(bytes[0]&1),length:actual};
  } catch {
    return {error:'Нарушена кодировка UTF-8. Проверьте начало и продолжение каждой последовательности.'};
  }
}
