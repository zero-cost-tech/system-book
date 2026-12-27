import { expect,test } from 'vitest';
import { paging } from '../../src/content/exercises/paging';
import { coverage,reclaimTrace } from '../../src/simulations/reclaim';

test('замещение сохраняет последнюю версию, не теряет её при отказе и не пишет чистые страницы',()=>{
  for(const change of [true,false]) for(const visit of [true,false]) for(const error of [true,false]){
    const trace=reclaimTrace(change,visit,error);
    const last=trace.at(-1)!;
    const failed=change && visit && error;
    expect(last.failed).toBe(failed);
    expect(last.reads).toBe(failed?0:visit?2:1);
    expect(last.writes).toBe(change && visit && !error?1:0);
    expect(last.frames.find(f=>f.page==='A')?.byte).toBe(change?42:8);
    expect(last.frames.find(f=>f.page==='A')?.dirty).toBe(change && (!visit||error));
    for (const [i,row] of trace.entries()) {
      expect(row.frames[0].page).not.toEqual(row.frames[1].page);
      for (const frame of row.frames) if(!frame.dirty) expect(frame.byte).toBe(row.backing[frame.page]);
      if(change && i>0) expect(row.frames.some(f=>f.page==='A' && f.byte===42)||row.backing.A===42).toBe(true);
    }
    if(failed) expect(last.frames).toEqual(trace.at(-2)?.frames);
    expect(trace[0].backing.A).toBe(8);
    expect(trace[0].frames[0].byte).toBe(8);
  }
});
test('покрытие, округление и точные границы TLB',()=>{
  for(const size of [4,2048] as const) for(const entries of [1,4,16,64]){
    for (let length=1;length<=8192;length++){
      const row=coverage(length,size,entries);
      if(row.total%size || row.tail<0 || row.tail>=size || row.tail+length!==row.total ||
          row.pages!==Math.floor((length-1)/size)+1 || row.fits!==(length<=row.reach)) throw new Error(String(length));
    }
  }
  expect(coverage(2050,2048,16)).toMatchObject({total:4096,tail:2046,reach:32768,pages:2});
  expect(coverage(2050,4,16)).toMatchObject({total:2052,tail:2,reach:64,pages:513});
  for(const length of [-1,0,1.5,8193]) expect(()=>coverage(length,4,1)).toThrow();
  for(const entries of [0,1.5,65]) expect(()=>coverage(4,4,entries)).toThrow();
});
test('ответы для обоих размеров и всех трасс с подкачкой',()=>{
  const answers=(id:string)=>paging.find(t=>t.id===id)!.variants;
  expect(answers('reclaim-source').map(p=>p.options?.indexOf(p.answer))).toEqual([1,0,2,1,0]);
  for(const p of answers('swap-cost')){
    const last=reclaimTrace(p.question.includes('меняем'),p.question.includes('читаем B,'),p.question.includes('ошибку')).at(-1)!;
    expect(p.answer).toBe([last.reads,last.writes].join(' '));
  }
  expect(answers('translation-reach').map(p=>p.answer)).toEqual(['64','32768','256','8192','4']);
  for(const p of answers('page-tail')){
    const [,length,entries]=p.question.match(/область (\d+) КиБ.*на (\d+) мест/)!.map(Number);
    const rows=[coverage(length,4,entries),coverage(length,2048,entries)];
    expect(p.answer).toBe([rows[0].tail,rows[1].tail,rows.filter(r=>r.fits).length].join(' '));
  }
});
