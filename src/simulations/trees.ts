interface Branch {
  key:number;
  depth:number;
  parent:number|undefined;
  left?:number;
  right?:number;
}

function isKey(n:number) {
  return Number.isInteger(n) && n>=0 && n<=99;
}

export function treeSearch(order:readonly number[],target:number) {
  if (order.length>7 || !isKey(target) || !Array.from(order).every(isKey) ||
      new Set(order).size!==order.length) throw new RangeError('Требуется до семи разных ключей от 0 до 99');
  const tree:Branch[]=[];
  for (const key of order) {
    if (!tree.length) {
      tree.push({key,depth:0,parent:undefined});
      continue;
    }
    let at=0;
    for (;;) {
      const current:Branch=tree[at];
      const side=key<current.key?'left':'right';
      const next=current[side];
      if (next===undefined) {
        current[side]=tree.length;
        tree.push({key,depth:current.depth+1,parent:at});
        break;
      }
      at=next;
    }
  }
  const path:number[]=[];
  let index:number|undefined=tree.length?0:undefined;
  while (index!==undefined) {
    path.push(index);
    const node:Branch=tree[index];
    if (node.key===target) break;
    index=target<node.key?node.left:node.right;
  }
  return {tree,path,found:index!==undefined,height:Math.max(-1,...tree.map(n=>n.depth))};
}

export function heapOrder(data:readonly number[]) {
  return data.every((value,i)=>!i || data[Math.floor((i-1)/2)]<=value);
}

export function extractMin(input:readonly number[]) {
  if (!input.length || input.length>7 || !Array.from(input).every(isKey) || !heapOrder(input)) {
    throw new RangeError('Нужна непустая минимальная куча, не более семи ключей от 0 до 99');
  }
  const data=[...input];
  const frames=[{data:[...data],at:0,from:0}];
  const last=data.pop()!;
  if (data.length) data[0]=last;
  frames.push({data:[...data],at:0,from:input.length-1});
  let at=0;
  while (2*at+1<data.length) {
    const left=2*at+1;
    const right=left+1;
    const child=right<data.length && data[right]<data[left]?right:left;
    if (data[at]<=data[child]) break;
    [data[at],data[child]]=[data[child],data[at]];
    frames.push({data:[...data],at:child,from:at});
    at=child;
  }
  return {frames,minimum:input[0]};
}
