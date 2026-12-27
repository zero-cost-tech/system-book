import { byte } from './byte';

export type Space = 'P'|'Q';
export const roots={
  P:[[6,2,0,null],[4,null,1,null],null,[null,7,null,3]],
  Q:[[3,5,7,null],null,[2,null,4,0],null],
} as const;

export function split(address:number) {
  const {bits}=byte(address);
  const page=Math.floor(address/16);
  return {bits,page,offset:address%16,root:Math.floor(page/4),leaf:page%4};
}

export function walk(space:Space,address:number) {
  const parts=split(address);
  const table=roots[space][parts.root];
  const frame=table?.[parts.leaf]??null;
  return {...parts,table,frame,reads:table?2:1,physical:frame===null?null:16*frame+parts.offset};
}

interface Entry {
  space:Space;
  page:number;
  frame:number;
}
export type Request=readonly [Space,number];

export function tlbTrace(requests:readonly Request[],flush:boolean) {
  if (!requests.length || requests.length>32) throw new RangeError('От 1 до 32 запросов');
  let entries:Entry[]=[];
  let hits=0,reads=0;
  return requests.map(([space,address],i)=>{
    const {page,offset}=split(address);
    const cleared=flush && i>0 && requests[i-1][0]!==space;
    if (cleared) entries=[];
    const cached=entries.find(e=>e.space===space && e.page===page);
    const result=cached??walk(space,address);
    const cost='reads' in result?result.reads:0;
    reads+=cost;
    if (cached) hits++;
    const frame=result.frame;
    const evicted=frame!==null && !cached && entries.length===2?entries[1]:null;
    if (frame!==null) entries=[{space,page,frame},...entries.filter(e=>e!==cached)].slice(0,2);
    return {space,address,page,offset,hit:!!cached,cleared,evicted,cost,reads,hits,entries,
      physical:frame===null?null:16*frame+offset};
  });
}
