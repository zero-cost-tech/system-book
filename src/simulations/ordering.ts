function checkInput(data:readonly number[]) {
  if (data.length>8 || !Array.from(data).every(v=>Number.isInteger(v) && v>=0 && v<=99)) {
    throw new RangeError('Требуется не более восьми значений от 0 до 99');
  }
}

export function lowerBound(data:readonly number[],target:number,bug=false) {
  checkInput(data);
  if (!Number.isInteger(target) || target<0 || target>99 || data.some((v,i)=>i>0 && v<data[i-1])) {
    throw new RangeError('Проверьте цель и порядок данных');
  }
  let lo=0;
  let hi=data.length;
  const steps=[];
  while (lo<hi) {
    const mid=lo+Math.floor((hi-lo)/2);
    const smaller=data[mid]<target;
    const stuck=bug && smaller && lo===mid;
    steps.push({lo,hi,mid,smaller,stuck});
    if (stuck) return {steps,result:undefined};
    if (smaller) lo=bug?mid:mid+1;
    else hi=mid;
  }
  return {steps,result:lo};
}

export type Sort='insert'|'merge';

export function sortTrace(input:readonly number[],method:Sort) {
  checkInput(input);
  const items=input.map((key,id)=>({key,id}));
  let comparisons=0;
  let writes=0;
  function snapshot(begin:number,end:number) {
    return {begin,end,items:[...items],comparisons,writes};
  }
  const trace=[snapshot(0,0)];
  if (method==='insert') {
    for (let i=1;i<items.length;i++) {
      const current=items[i];
      let j=i;
      while (j>0) {
        comparisons++;
        if (items[j-1].key<=current.key) break;
        items[j]=items[j-1];
        writes++;
        j--;
      }
      items[j]=current;
      writes++;
      trace.push(snapshot(0,i+1));
    }
  } else {
    for (let width=1;width<items.length;width*=2) {
      for (let begin=0;begin+width<items.length;begin+=width*2) {
        const end=Math.min(begin+2*width,items.length);
        const buffer=items.slice(begin,end);
        writes+=buffer.length;
        let left=0,right=width;
        for (let i=begin;i<end;i++) {
          if (left<width && right<buffer.length) comparisons++;
          const takeLeft=right===buffer.length || left<width && buffer[left].key<=buffer[right].key;
          items[i]=buffer[takeLeft?left++:right++];
          writes++;
        }
        trace.push(snapshot(begin,end));
      }
    }
  }
  return trace;
}
