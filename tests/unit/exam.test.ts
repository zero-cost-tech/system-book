import {memoryRun,serviceRun,storageRun} from '../../src/simulations/capstones';
import {batchBudget,requestRecovery} from '../../src/simulations/architecture';
import {quotaTrace} from '../../src/simulations/virtualization';
import {queueTrace,rcuTrace} from '../../src/simulations/nonblocking';
import {crashMatrix} from '../../src/simulations/reliability';
import {packetTrace,workRights} from '../../src/simulations/security';
import { branchTrace,servicePlan } from '../../src/simulations/performance';
import { pressureTrace,receiveTrace } from '../../src/simulations/async-io';
import { frameLayout,requestTrace } from '../../src/simulations/network';
import { bufferTrace } from '../../src/simulations/flow';
import { streamTrace,ipcCostTrace } from '../../src/simulations/ipc';
import { inversionTrace } from '../../src/simulations/sync';
import { sharingTrace } from '../../src/simulations/atomic';
import { contentionTrace } from '../../src/simulations/threads';
import { offsetTrace } from '../../src/simulations/io';
import { fileByte } from '../../src/simulations/files';
import { heapTrace,names } from '../../src/simulations/heap';
import { demandTrace } from '../../src/simulations/virtual';
import { split } from '../../src/simulations/paging';
import { schedule as roundRobin } from '../../src/simulations/scheduler';
import { driverTrace,handleTrace } from '../../src/simulations/devices';
import { stackTrace } from '../../src/simulations/stack';
import { locate,span } from '../../src/simulations/memory';
import { loadSegment } from '../../src/simulations/elf';
import { ringTrace } from '../../src/simulations/containers';
import { sortTrace } from '../../src/simulations/ordering';
import { alignUp,arrayElement } from '../../src/simulations/layout';
import { cacheTrace,parseAddresses } from '../../src/simulations/cache';
import { runCpu,mnemonic } from '../../src/simulations/cpu';
import { alu } from '../../src/simulations/machine';
import { schedule } from '../../src/simulations/pipeline';
import { tasks } from '../../src/content/exercises/tasks';
import { course } from '../../src/content/curriculum/course';
import { sample } from '../../src/simulations/clock';
import { expect,test } from 'vitest';
import { integration, exams, assembleExam } from '../../src/content/exercises/exam';
import { examHistory, finishExam } from '../../src/learning/exam';
import { problemFor } from '../../src/learning/grade';
import { hexBytes, readMessage } from '../../src/simulations/message';

test('проверяем заголовки строгим декодером и ширину граничного значения', () => {
  for (const {question,answer} of integration[0].variants) {
    const text = question.match(/«([^»]*)»/)?.[1];
    const bytes = hexBytes(new TextEncoder().encode(text));
    expect(readMessage([answer.slice(0,2),answer.slice(2),...bytes].join(' '))).toMatchObject({text,urgent:true});
  }
  for (const {question,answer} of integration[1].variants) {
    const capacity = Number(question.match(/\d+/)?.[0])*1024;
    expect(capacity.toString(2).length).toBe(Number(answer));
  }
});

test('экзамен сохраняется целиком, варианты считаются отдельно', () => {
  const items = integration.map(task => ({task,lessonId:'m01/'+task.concept,lessonVersion:1,integration:true}));
  expect(() => finishExam(items,1,[],100)).toThrow();
  const first = finishExam(items,1,items.map(x=>problemFor(x.task,1).answer),100);
  const second = finishExam(items,2,['0','0'],200);
  expect(examHistory([...first,...second])).toEqual([
    {seed:1,total:2,correct:2,at:100},{seed:2,total:2,correct:0,at:200},
  ]);
});
test('план M02 включает только пройденные темы и проверенный переход счётчика',()=>{
  const book = course.filter(l=>l.moduleId==='m01' || l.moduleId==='m02')
    .map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const plan = exams[1];
  expect(assembleExam(plan,book)).toMatchObject({prior:3,extra:1,lab:'m02/state'});
  expect(assembleExam(plan,book).items).toHaveLength(11);
  expect(()=>assembleExam(plan,book.slice(0,-1))).toThrow(/все уроки/);
  expect(()=>assembleExam({...plan,review:['state']},book)).toThrow(/пройденную/);
  expect(()=>assembleExam({...plan,review:['binary','binary']},book)).toThrow(/состав/);
  for (const {question,answer} of plan.integration[0].variants) {
    const [byte,e] = question.match(/[01]{6,8}/g)!;
    const q = sample('counter',e,Number.parseInt(byte.slice(-2),2))[5].q;
    expect(Number.parseInt(answer,2)).toBe((Number.parseInt(byte,2)&252)+q);
    expect(answer).toHaveLength(8);
  }
});
test('интеграция M03 и повторение в пропорции 11/5/2',()=>{
  const plan = exams[2];
  const book = course.filter(l=>['m01','m02','m03'].includes(l.moduleId)).map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam = assembleExam(plan,book);
  expect(exam.items).toHaveLength(18);
  expect(exam).toMatchObject({prior:5,extra:2,lab:'m03/cores'});
  for (const {question,answer} of plan.integration[0].variants) {
    const value = Number(question.match(/0x[0-9A-F]{2}/)?.[0]);
    const result = runCpu('branch',value).at(-1)!;
    expect(answer).toBe([result.a,result.memory[1]].join(' '));
  }
  for (const {question,answer} of plan.integration[1].variants) {
    const [a,b] = question.match(/\d+/g)!.map(Number);
    expect(answer).toBe([alu('ADD',a,1).result,alu('ADD',b,1).result,schedule(2,1,true).length].join(' '));
  }
});

test('экзамен M04 сочетает 8/4/1 и проверяет занятость шины',()=>{
  const plan=exams[3];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:4,extra:1,lab:'m04/prefetch'});
  expect(exam.items).toHaveLength(13);
  for (const {question,answer} of plan.integration[0].variants) {
    const addresses=parseAddresses(question.match(/\[([\d ]+)\]/)![1]);
    const trace=cacheTrace(addresses,'single');
    const misses=trace.filter(e=>!e.hit).length;
    expect(answer).toBe([misses,misses*4/2].join(' '));
  }
});
test('экзамен M05 и независимый подсчёт затронутых блоков',()=>{
  const plan=exams[4];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m05/variants'});
  expect(exam.items).toHaveLength(11);
  for (const {question,answer} of plan.integration[0].variants) {
    const [base,,,,i]=question.match(/\d+/g)!.map(Number);
    const offsets=Array.from({length:16},(_,n)=>base+n).slice(4*i,4*i+4);
    expect(answer).toBe([offsets[2],new Set(offsets.map(n=>n>>3)).size].join(' '));
  }
});
test('экзамен M06, поле новой записи и объём копирования',()=>{
  const plan=exams[5];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:5,extra:2,lab:'m06/sorting'});
  expect(exam.items).toHaveLength(17);
  for (const {question,answer} of plan.integration[0].variants) {
    const [base,size,r,n,off]=question.match(/\d+/g)!.map(Number);
    const {write}=ringTrace([...Array(r).fill(1),...Array(r).fill('take'),...Array(n).fill(1)]).at(-1)!;
    expect(answer).toBe(String(arrayElement(base,4,size,write)!.start+off));
  }
  for (const {question,answer} of plan.integration[1].variants) {
    const [n,size]=question.match(/\d+/g)!.map(Number);
    expect(Number(answer)).toBe(sortTrace(Array(n).fill(5),'merge').at(-1)!.writes*size);
  }
});
test('экзамен M07, байт по входу в сегмент и блоки активных кадров',()=>{
  const plan=exams[6];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:4,extra:2,lab:'m07/recursion'});
  expect(exam.items).toHaveLength(15);
  for (const {question,answer} of plan.integration[0].variants) {
    const start=loadSegment(4,4,Number(question.match(/Вход (\d+)/)![1])).start!;
    expect(answer).toBe([start.from,mnemonic(start.value)].join(' '));
  }
  for (const {question,answer} of plan.integration[1].variants) {
    const states=stackTrace('recursive',Number(question.match(/\d+/)![0]),8);
    const blocks=new Set(states.flatMap(s=>s.frames.flatMap(frame=>
      Array.from({length:16},(_,i)=>locate(frame.address+i,32).block))));
    expect(answer).toBe(String(blocks.size));
  }
});
test('экзамен M08 связывает новую таблицу дескрипторов с работой устройства',()=>{
  const plan=exams[7];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:2,extra:1,lab:'m08/driver'});
  expect(exam.items).toHaveLength(8);
  const slots=handleTrace([{op:'dup',fd:3},{op:'close',fd:3},{op:'open',resource:'log'}]).at(-1)!.slots;
  for (const {question,answer} of plan.integration[0].variants) {
    const [,fd,d]=question.match(/через (\d).*задержка (\d)/)!.map(Number);
    const resource=slots[fd-3]?.resource;
    const end=driverTrace(resource==='sensor'?3:resource==='log'?4:5,d,true,false).at(-1)!;
    expect(answer).toBe([end.checks,end.signals].join(' '));
  }
});
test('экзамен M09, ожидание готовности не складывается с процессорным временем',()=>{
  const plan=exams[8];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m09/signals'});
  expect(exam.items).toHaveLength(11);
  for (const {question,answer} of plan.integration[0].variants) {
    const delay=Number(question.match(/датчик (\d+)/)![1]);
    const device=driverTrace(3,delay,false,false).at(-1)!;
    const timeline=roundRobin([4,2],2,false,device.t);
    expect(answer).toBe([device.checks,timeline.length-1].join(' '));
  }
});
test('экзамен M10 объединяет границы блока и отделение частной страницы',()=>{
  const plan=exams[9];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:4,extra:1,lab:'m10/huge'});
  expect(exam.items).toHaveLength(13);
  for(const {question,answer} of plan.integration[0].variants){
    const [,width,start]=question.match(/меняет (\d+) Б подряд с адреса (\d+)/)!.map(Number);
    const pages=new Set(Array.from({length:width},(_,i)=>split(start+i).page));
    expect(answer).toBe([span(start,width,4).count,16*pages.size].join(' '));
  }
});
test('экзамен M11, вычисление занятой ёмкости и фактически затронутых страниц',()=>{
  const plan=exams[10];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m11/gc'});
  expect(exam.items).toHaveLength(11);
  for(const {question,answer} of plan.integration[0].variants){
    const [,count,size]=question.match(/подряд (\d+) блока по запросу (\d+)/)!.map(Number);
    const trace=heapTrace(names.slice(0,count).map(id=>({id,size})));
    const vm=demandTrace('mapping',trace.slice(1).map(s=>split(s.base!).page),true,2);
    expect(answer).toBe([32-trace.at(-1)!.free,2-vm.at(-1)!.free].join(' '));
  }
});
test('экзамен M12, дыра не требует чтения блока, но занимает место в памяти',()=>{
  const plan=exams[11];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m12/durability'});
  expect(exam.items).toHaveLength(11);
  for(const {question,answer} of plan.integration[0].variants){
    const [,offset,length,start]=question.match(/с позиции (\d+) ровно (\d+) Б в память с адреса (\d+)/)!.map(Number);
    const bytes=Array.from({length},(_,i)=>i);
    const blocks=new Set(bytes.map(i=>fileByte(offset+i).block));
    blocks.delete(null);
    const pages=new Set(bytes.map(i=>split(start+i).page));
    expect(answer).toBe([blocks.size,pages.size].join(' '));
  }
});
test('экзамен M13 разделяет нулевое значение, отсутствие блока и начальную позицию второго номера',()=>{
  const plan=exams[12];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m13/flush'});
  expect(exam.items).toHaveLength(11);
  for(const p of plan.integration[0].variants){
    const count=Number(p.question.match(/с начала (\d+) Б/)![1]);
    const offset=offsetTrace(p.question.includes('дублирование'),count)[4].right!.offset;
    expect(p.answer).toBe([offset,fileByte(offset).value].join(' '));
  }
});
test('экзамен M14, порции буфера определяют занятость общего устройства',()=>{
  const plan=exams[13];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:2,extra:1,lab:'m14/contention'});
  expect(exam.items).toHaveLength(8);
  for(const item of plan.integration[0].variants){
    const [,workers,prep,capacity]=item.question.match(/работников — (\d+).*заявки — (\d+).*до (\d+) Б/)!.map(Number);
    const calls=bufferTrace(capacity).at(-1)!.writes;
    const t=contentionTrace(workers,prep,calls);
    expect(item.answer).toBe([6*calls,t.length-1].join(' '));
  }
});
test('экзамен M15 связывает момент захвата и индекс после добавления владельцем',()=>{
  const plan=exams[14];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:4,extra:1,lab:'m15/inversion'});
  expect(exam.items).toHaveLength(13);
  for(const {question,answer} of plan.integration[0].variants){
    const [,read,count,m]=question.match(/чтения — (\d+), занято — (\d+).*M готов работать (\d+)/)!.map(Number);
    const wait=inversionTrace(m,question.includes('включено')).findIndex(s=>s.owner==='H');
    const empty=Array.from({length:read},()=>[1,'take'] as const).flat();
    const state=ringTrace([...empty,...Array.from({length:count},()=>2),3]).at(-1)!;
    expect(state.read).toBe(read);
    expect(state.count).toBeLessThan(4);
    expect(answer).toBe([wait,state.write].join(' '));
  }
});
test('экзамен M16, смещение выровненного счётчика определяет смены владельца',()=>{
  const plan=exams[15];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:4,extra:1,lab:'m16/coherence'});
  expect(exam.items).toHaveLength(13);
  for(const p of plan.integration[0].variants){
    const bytes=Number(p.question.match(/длины (\d+)/)![1]);
    const offset=alignUp(4+bytes,4).start;
    const transfers=sharingTrace(offset,p.question.includes('ABABABAB')).at(-1)!.transfers;
    expect(p.answer).toBe([offset,transfers].join(' '));
  }
});
test('идентификаторы заданий уникальны во всех модулях и экзаменах',()=>{
  const keys=[...tasks,...exams.flatMap(plan=>plan.integration)].map(task=>task.id);
  expect(keys.filter((id,i)=>keys.indexOf(id)!==i)).toEqual([]);
});
test('экзамен M17, обработчик получает лишь проверенные полные записи из потока',()=>{
  const plan=exams[16];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:2,extra:1,lab:'m17/ipc-cost'});
  expect(exam.items).toHaveLength(8);
  for(const {question,answer} of plan.integration[0].variants){
    const limit=Number(question.match(/до (\d+) Б за вызов/)![1]);
    const trace=streamTrace(limit,question.includes('потерян')?'short':'none');
    const reads=trace.filter(s=>s.status==='read').length+1;
    const copied=trace.at(-1)!.messages.reduce((total,m)=>{
      const size=new TextEncoder().encode(m.text).length+2;
      return total+ipcCostTrace(size,'none').at(-1)!.local.copied;
    },0);
    expect(answer).toBe([reads,copied].join(' '));
  }
});
test('экзамен M18, размер текста с заголовками, накопительное подтверждение и результат к сроку',()=>{
  const plan=exams[17];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:6,extra:2,lab:'m18/packet-path'});
  expect(exam.items).toHaveLength(20);
  for(const p of plan.integration[0].variants){
    const bytes=new TextEncoder().encode(p.question.match(/«([^»]*)»/)![1]);
    const f=frameLayout(bytes.length+2);
    expect(p.answer).toBe(f.ip+' '+f.pad);
  }
  for(const p of plan.integration[1].variants){
    const [,base,d]=p.question.match(/позиции (\d+).*клиента (\d+) мс/)!.map(Number);
    const t=requestTrace('none',d).at(-1)!;
    expect(t.ack).toBe(true);
    expect(p.answer).toBe([base+1400,t.applied?'да':'нет',t.outcome==='success'?'да':'нет'].join(' '));
  }
});
test('экзамен M19, пары в потоке и паузы приёма за три такта',()=>{
  const plan=exams[18];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:4,extra:1,lab:'m19/backpressure'});
  expect(exam.items).toHaveLength(13);
  for(const p of plan.integration[0].variants){
    const [,cap,limit,period]=p.question.match(/ёмкость (\d+) Б.*до (\d+) Б, период получателя (\d+)/)!.map(Number);
    const steps=pressureTrace(cap,limit,period,false);
    const states=[1,2,3].map(n=>steps.filter(s=>s.tick===n).at(-1)!);
    expect(p.answer).toBe(states[2].queue+' '+states[2].pauses);
    expect(p.solution).toContain(states.map(s=>s.queue).join(' → '));
  }
});
test('экзамен M20, предсказание определяет время CPU в серии из пяти заявок',()=>{
  const plan=exams[19];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m20/numa'});
  expect(exam.items).toHaveLength(11);
  for(const p of plan.integration[0].variants){
    const bits=p.question.match(/исходами ([01]{3})/)![1],io=Number(p.question.match(/Время обслуживания в тактах — (\d+)/)![1]);
    const cpu=branchTrace(bits,true,1).at(-1)!.ticks;
    expect(p.answer).toBe(cpu+' '+servicePlan(cpu,io,5).end);
  }
});
test('экзамен M21, собственные такты приёмника и разбора трёх байтов',()=>{
  const plan=exams[20];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m21/profile'});
  expect(exam.items).toHaveLength(11);
  for(const p of plan.integration[0].variants){
    const [,limit,call,parse]=p.question.match(/максимум по (\d+) Б.*равен (\d+).*равен (\d+)/)!.map(Number);
    const returns=receiveTrace(false,limit,false).filter(s=>s.result!=='—');
    const ticks=returns.reduce((total,row)=>total+call+(row.result==='EAGAIN'?0:Number(row.result))*parse,0);
    expect(p.answer).toBe(returns.length+' '+ticks);
  }
});
test('экзамен M22, приёмка всех байтов не означает разрешения на запись',()=>{
  const plan=exams[21];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:2,extra:1,lab:'m22/mitigations'});
  expect(exam.items).toHaveLength(8);
  for(const item of plan.integration[0].variants){
    const bytes=Uint8Array.from(item.question.match(/байтах — ([\d ]+)\./)![1].split(' ').map(Number));
    const last=packetTrace(bytes).at(-1)!;
    const mayWrite=workRights(false,item.question.includes('журнал есть')?['read','append']:['read']).possible;
    expect(item.answer).toBe(last.read+' '+(mayWrite?last.published:0));
  }
});
test('экзамен M23, повтор после перезапуска и пропавшего ответа',()=>{
  const plan=exams[22];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m23/injection'});
  expect(exam.items).toHaveLength(10);
  for(const item of plan.integration[0].variants){
    const places=Number(item.question.match(/по K — (\d+)/)![1]);
    const cut=crashMatrix(item.question.includes('атомарно')?'together':'effect',places)[1];
    expect(item.answer).toBe((10-cut.reserved)+' '+(10-cut.after));
  }
});
test('экзамен M24, снятый служебный узел сохраняется для читателей',()=>{
  const plan=exams[23];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m24/rcu'});
  expect(exam.items).toHaveLength(10);
  for(const item of plan.integration[0].variants){
    const chain=queueTrace(item.question.includes('SAB')?'producer':'consumer').at(-1)!;
    const [,exit,start]=item.question.match(/до (\d+), второй с (\d+)/)!.map(Number);
    if(start!==1&&start!==3&&start!==5) throw Error('Неверный вход второго');
    expect(item.answer).toBe(chain.items.length+' '+rcuTrace(exit,start,false).find(s=>s.freed)?.time);
  }
});
test('экзамен M25, отдельная видимость и общий учёт времени',()=>{
  const plan=exams[24];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:2,extra:1,lab:'m25/wasm'});
  expect(exam.items).toHaveLength(8);
  for(const item of plan.integration[0].variants){
    const [,n,q,t]=item.question.match(/Потоков — (\d+).*квота (\d+).*Прошло (\d+)/)!.map(Number);
    expect(item.answer).toBe('1 '+quotaTrace(n,q)[t].used);
  }
});
test('экзамен M26 объединяет вместимость и состояние после повтора',()=>{
  const plan=exams[25];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:3,extra:1,lab:'m26/redesign'});
  expect(exam.items).toHaveLength(10);
  for(const item of plan.integration[0].variants){
    const [,m,c,d]=item.question.match(/Память (\d+).*CPU (\d+).*срок (\d+)/)!.map(Number);
    const n=batchBudget(m,c,d).count;
    const final=requestRecovery('effect',item.question.includes('нет ключа')?'between':'after').at(-1)!;
    expect(item.answer).toBe(n+' '+(n-1+final.records));
  }
});
test('экзамен M27 проверяет три независимых свидетельства в каждом варианте',()=>{
  const plan=exams[26];
  const book=course.map(lesson=>({...lesson,version:1,tasks:tasks.filter(task=>task.concept===lesson.concept)}));
  const exam=assembleExam(plan,book);
  expect(exam).toMatchObject({prior:2,extra:1,lab:'m27/defense'});
  expect(exam.items).toHaveLength(7);
  for(const {answer,question} of plan.integration[0].variants){
    const machine=memoryRun('0 2 4',!question.includes('номеру × 4'),1);
    const journal=storageRun('ABAB',true,question.includes('до общей'));
    const network=serviceRun(2,question.includes('ограничивает'),false);
    expect(answer).toBe([machine.trace.at(-1)?.finished,journal.every(row=>!row.lost),
      network.trace.at(-1)?.done===6&&network.latency<=10].map(Number).join(' '));
  }
});
