import {benchmark} from './performance';

self.onmessage=({data}:MessageEvent<{width:number;warm:boolean}>)=>{
  const result=benchmark(data.width,data.warm,()=>performance.now());
  self.postMessage(result);
};
