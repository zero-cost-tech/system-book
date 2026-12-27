export type Operation = 'and' | 'or' | 'xor' | 'not' | 'left' | 'right' | 'sign';

export function operate(a:number, op:Operation, b:number) {
  const shifting = op === 'left' || op === 'right' || op === 'sign';
  if (!Number.isInteger(a) || a < 0 || a > 15 || !Number.isInteger(b) || b < 0 || b > (shifting?3:15)) {
    throw new RangeError('Проверьте четырёхбитное слово и второй операнд');
  }
  switch (op) {
    case 'and': return a & b;
    case 'or': return a | b;
    case 'xor': return a ^ b;
    case 'not': return 15 ^ a;
    case 'left': return (a << b) & 15;
    case 'right': return a >>> b;
    case 'sign': return ((a >= 8 ? a-16 : a) >> b) & 15;
  }
}
