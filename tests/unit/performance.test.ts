import {predict} from '../../src/simulations/pipeline';
import { performanceTasks } from '../../src/content/exercises/performance';
import {expect,test} from 'vitest';
import {branchTrace,numaTrace,layoutTrial,vectorPlan,benchmark,makeGrid,percentile,scans,servicePlan,sizes,sumGrid} from '../../src/simulations/performance';

test('контроль обеих сумм на исходных и изменённых данных, прогрев отдельно от шести пар',()=>{
  for(const size of sizes){
    const grid=makeGrid(size);
    grid[101]=410;
    const sum=grid.reduce((a,b)=>a+b,0)*scans;
    expect(sumGrid(grid,size,true)).toBe(sum);
    expect(sumGrid(grid,size,false)).toBe(sum);
  }
  for(const warm of [false,true]){
    let calls=0;
    const {pairs,expected}=benchmark(256,warm,()=>calls++**2);
    expect(calls).toBe(warm?32:24);
    expect(pairs).toHaveLength(6);
    expect(pairs[0]).toEqual(warm?{rows:17,columns:21}:{rows:1,columns:5});
    expect(pairs[1]).toEqual(warm?{rows:29,columns:25}:{rows:13,columns:9});
    expect(expected).toBe(33423360);
  }
  expect(benchmark(256,false,()=>0).pairs[1]).toEqual({rows:0,columns:0});
  expect(()=>benchmark(256,false,()=>NaN)).toThrow();
  expect(()=>makeGrid(1025)).toThrow();
  expect(()=>sumGrid(makeGrid(256),512,false)).toThrow();
});

test('выборочный процентиль типа 1 на повторах и границах, вход не меняется',()=>{
  const values=[9,2,40,2,1,7,5,4,3,7];
  expect(percentile(values,50)).toMatchObject({rank:5,value:4,above:5});
  expect(percentile(values,70)).toMatchObject({rank:7,value:7,above:2});
  expect(percentile(values,90)).toMatchObject({rank:9,value:9,above:1});
  expect(percentile(values,91).value).toBe(40);
  expect(values[0]).toBe(9);
  for(let p=1;p<=100;p++){
    const {value}=percentile(values,p);
    expect(values.filter(x=>x<=value).length*100).toBeGreaterThanOrEqual(p*values.length);
    expect(values.filter(x=>x<value).length*100).toBeLessThan(p*values.length);
  }
  expect(percentile([0],100).value).toBe(0);
  for(const v of [[],[-1],[NaN],[Infinity],Array(1001).fill(1)]) expect(()=>percentile(v,50)).toThrow();
  for(const n of [0,1.5,NaN,101]) expect(()=>percentile(values,n)).toThrow();
});

test('каждая заявка сначала занимает CPU, затем устройство, интервал выдачи определяет более долгий этап',()=>{
  for(let cpu=1;cpu<=6;cpu++) for(let io=1;io<=6;io++) for(let n=1;n<=6;n++){
    const {timeline,end,jobs,pace}=servicePlan(cpu,io,n);
    expect(end).toBe(cpu+io+(n-1)*Math.max(cpu,io));
    expect(timeline.at(-1)?.completed).toBe(n);
    expect(timeline.reduce((a,row)=>a+row.waiting,0)).toBe(jobs.reduce((a,j)=>a+j.wait,0));
    for(const [i,job] of jobs.entries()){
      expect(job.dispatch).toBeGreaterThanOrEqual(job.ready);
      if(i) expect(job.end-jobs[i-1].end).toBe(pace);
      expect(timeline.filter(s=>s.computing===i+1)).toHaveLength(cpu);
      expect(timeline.filter(s=>s.transferring===i+1)).toHaveLength(io);
    }
  }
  for(const n of [0,7,0.5,NaN]) expect(()=>servicePlan(2,n,3)).toThrow();
});
function checkAnswers(id:string,answers:string[]){
  expect(performanceTasks.find(t=>t.id===id)?.variants.map(v=>v.answer)).toEqual(answers);
}

test('ключи плана, границы p95 и проверка ускорения по соседним выдачам',()=>{
  checkAnswers('bench-count',['24 64','16 36','18 36','8 28','32 96','30 70']);
  checkAnswers('bench-control',['Дать обоим один типовой вход','Измерять первый вызов в свежем процессе',
    'Прогреть оба варианта одинаково','Сначала исправить несовпадение результатов','Чередовать порядок в парах','Дать обоим один типовой вход']);
  checkAnswers('sample-rank',['5 4','8 7','9 9','10 40','6 5','10 40']);
  checkAnswers('tail-rate',['5 20','80 10','5 20','80 10','5 20','80 50']);
  checkAnswers('stage-pace',[[2,4,5],[5,1,3],[3,3,4],[1,6,6],[4,2,4],[2,1,5]].map(([cpu,io,n])=>{
    const report=servicePlan(cpu,io,n);
    return report.jobs[0].end+' '+report.end;
  }));
  checkAnswers('stage-change',['CPU 2','IO 3','оба 2','CPU 4','оба 1','IO 2']);
});
test('местоположение полей меняет число строк, но обе трассы читают одни и те же байты',()=>{
  for(const record of [null,0,1,2,3,4,5,6,7]) for(const ahead of [true,false]){
    const {packed,separate}=layoutTrial(record,ahead);
    const wanted=record===null?Array.from({length:8},(_,i)=>'X'+i):Array.from('XYZT',f=>f+record);
    for(const trial of [packed,separate]){
      expect(new Set(trial.labels).size).toBe(32);
      expect(trial.trace.map(s=>trial.labels[s.address])).toEqual(wanted);
    }
    const a=packed.trace.at(-1)!,b=separate.trace.at(-1)!;
    if(record===null){
      expect(a.misses+a.extra).toBe(8);
      expect(b.misses+b.extra).toBe(2);
      expect(a.misses).toBe(ahead?4:8);
    }else{
      expect(a.misses).toBe(1);
      expect(b.misses).toBe(4);
      expect(a.extra).toBe(ahead&&record<7?1:0);
      expect(b.extra).toBe(ahead?record<4?4:3:0);
    }
  }
  for(const n of [8,NaN,0.2,-1]) expect(()=>layoutTrial(n,false)).toThrow();
});
test('каждый элемент SIMD обрабатывается один раз, хвост не выходит за границы, оба ресурса ограничивают снизу',()=>{
  for(let n=1;n<=16;n++) for(const width of [2,4,8]) for(const band of [4,8,16,32,64]){
    const m=vectorPlan(n,width,band);
    expect(m.moves.flatMap(move=>Array.from({length:move.lanes},(_,i)=>move.start+i))).toEqual(Array.from({length:n},(_,i)=>i));
    expect(m.moves.filter(move=>move.lanes===1)).toHaveLength(n%width);
    expect(m.moves.at(-1)?.end).toBe(n);
    expect(m.bytes).toBe(n*8);
    expect(m.memory*band).toBeGreaterThanOrEqual(n*8);
    expect((m.memory-1)*band).toBeLessThan(n*8);
    expect(m.vector).toBeGreaterThanOrEqual(m.moves.length);
    expect(m.vector).toBeLessThanOrEqual(m.scalar);
    if(band<=8) expect(m.vector).toBe(m.scalar);
  }
  expect(vectorPlan(10,4,16)).toMatchObject({full:2,tail:2,vector:5,scalar:10});
  for(const n of [0,17,NaN,3.5]){
    expect(()=>vectorPlan(n,2,4)).toThrow();
    expect(()=>vectorPlan(2,n,4)).toThrow();
    expect(()=>vectorPlan(2,2,n)).toThrow();
  }
});
test('ответы по охвату строк, дополнительным загрузкам и границам SIMD',()=>{
  checkAnswers('field-lines',['8 2','12 3','10 2','9 3','16 2','3 1']);
  checkAnswers('record-ahead',[2,7,0,6,3,4].map(id=>{
    const {packed,separate}=layoutTrial(id,true);
    return [packed,separate].map(t=>t.trace.reduce((n,s)=>n+4*Number(!s.hit)+4*Number(!!s.prefetch),0)).join(' ');
  }));
  checkAnswers('vector-tail',['2 2','0 7','2 0','3 3','6 1','1 1']);
  checkAnswers('vector-bound',['80 5','96 12','120 8','64 4','128 32','104 7']);
});
test('для всех однобитных историй длины 8 сверяем исходы с отбрасыванием в конвейере M03',()=>{
  for(let n=0;n<256;n++) for(const last of [true,false]){
    const pattern=n.toString(2).padStart(8,'0');
    const trace=branchTrace(pattern,last,3);
    const wrong=Array.from(pattern,(bit,i)=>predict(bit==='1',last&&pattern[i-1]==='1').some(t=>t.discard));
    expect(trace.slice(1).map(s=>s.miss)).toEqual(wrong);
    expect(trace[8].ticks).toBe(8+3*wrong.filter(Boolean).length);
  }
  expect(branchTrace('01010101',true,0)[8]).toMatchObject({ticks:8,misses:7});
  for(const bits of ['','01A','1'.repeat(17)]) expect(()=>branchTrace(bits,true,1)).toThrow();
  for(const n of [-1,9,NaN,2.1]) expect(()=>branchTrace('0',true,n)).toThrow();
});
test('удалённые чтения, передача строк и ожидание мьютекса изменяются независимо при одинаковых суммах',()=>{
  for(const placement of ['local','together','swapped'] as const) for(const separate of [true,false]) for(const mutex of [true,false]){
    const {trace}=numaTrace(placement,separate,mutex);
    expect(trace).toHaveLength(17);
    for(let i=1;i<=4;i++){
      const frame=trace[i*4];
      expect(frame).toMatchObject({reads:2*i,remote:i*({local:0,together:1,swapped:2}[placement]),
        waiting:mutex?2*i:0,transfers:separate?0:2*i-1,a:i,b:i});
      expect(frame.owners).toEqual(separate?['A','B']:['B',null]);
    }
  }
});
test('стоимость предсказаний, расположение входов и независимые причины ожидания',()=>{
  checkAnswers('guess-price',['1 11','7 29','3 17','2 14','5 23','6 26']);
  const compare=performanceTasks.find(t=>t.id==='predict-compare')!;
  for(const p of compare.variants){
    const bits=p.question.match(/[01]{8}/)![0];
    const difference=branchTrace(bits,true,2).at(-1)!.ticks-branchTrace(bits,false,2).at(-1)!.ticks;
    expect(p.answer).toBe((difference===0?'равны':difference>0?'ноль':'прошлый')+' '+Math.abs(difference));
  }
  checkAnswers('remote-pages',['8 4','6 6','12 0','10 5','8 8','4 2']);
  checkAnswers('numa-factors',['7 8','0 8','0 0','5 0','1 2','0 6']);
});
