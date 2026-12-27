export type Loop = 'correct' | 'extra' | 'skip';

export function prefixTrace(input:readonly number[],mode:Loop) {
  if (input.length>6 || !Array.from(input).every(n=>Number.isInteger(n) && n>=0 && n<=9)) {
    throw new RangeError('Требуется не больше шести цифр');
  }
  const states=[];
  let index=0;
  let sum=0;
  for (;;) {
    const expected=index<=input.length?input.slice(0,index).reduce((a,b)=>a+b,0):undefined;
    const valid=expected===sum;
    const done=valid && index===input.length && mode!=='extra';
    states.push({index,sum,expected,valid,done,refused:false});
    if (done || !valid) break;
    if (index===input.length) {
      states.push({index,sum,expected,valid,done,refused:true});
      break;
    }
    sum+=input[index];
    index+=mode==='skip'?2:1;
  }
  return states;
}

export function growth(n:number) {
  if (!Number.isInteger(n) || n<1 || n>256 || !Number.isInteger(Math.log2(n))) {
    throw new RangeError('Выберите степень двойки от 1 до 256');
  }
  return {halves:Math.log2(n),scan:n,pairs:n*n};
}

export type Expansion = 'double' | 'one';

export function appendTrace(count:number,mode:Expansion) {
  if (!Number.isInteger(count) || count<0 || count>16) throw new RangeError('От 0 до 16 добавлений');
  let capacity=1;
  let total=0;
  return Array.from({length:count},(_,size)=>{
    const copied=size===capacity?size:0;
    if (copied) capacity=mode==='double'?2*capacity:capacity+1;
    total+=copied;
    return {size:size+1,capacity,copied,total,writes:total+size+1};
  });
}
