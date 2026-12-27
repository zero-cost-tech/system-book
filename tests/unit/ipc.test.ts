import { ipc } from '../../src/content/exercises/ipc';
import { readMessage } from '../../src/simulations/message';
import { expect,test } from 'vitest';
import { pipeTrace,streamTrace,sharedTrace,socketTrace,ipcCostTrace } from '../../src/simulations/ipc';

test('положительное чтение после закрытия писателя, лишняя ссылка и исчезновение читателя',()=>{
  for(let n=1;n<=4;n++){
    for(const mode of ['clean','extra'] as const){
      const t=pipeTrace(mode,n);
      expect(t[0]).toMatchObject({parentRead:true,childRead:true,parentWrite:true,childWrite:true});
      const reads=t.filter(s=>s.result==='data');
      expect(reads).toHaveLength(Math.ceil(4/n));
      for(const s of reads){
        expect(s.received+s.queue).toBe('ABCD');
        expect(s.parentWrite).toBe(false);
      }
      expect(reads.at(-1)).toMatchObject({received:'ABCD',queue:''});
      expect(t.at(-1)).toMatchObject({result:mode==='clean'?'eof':'waiting',childWrite:mode==='extra'});
    }
    expect(pipeTrace('broken',n).at(-1)).toMatchObject({result:'epipe',childRead:false,parentRead:false,received:'',queue:''});
  }
  expect(()=>pipeTrace('extra',0)).toThrow();
});
test('порции от одного байта до всего потока дают те же три сообщения, включая пустое',()=>{
  for(let n=1;n<=10;n++){
    const t=streamTrace(n,'none');
    expect(t.at(-1)).toMatchObject({status:'end',cursor:10,pending:[],messages:[
      {text:'Я!',urgent:true},{text:'',urgent:false},{text:'A',urgent:false},
    ]});
    expect(t.filter(s=>s.status==='read')).toHaveLength(Math.ceil(10/n));
    for(const s of t) expect([0,5,7,10][s.messages.length]+s.pending.length).toBe(s.cursor);
  }
  expect(streamTrace(3,'none')[1].pending).toEqual(['11','03','D0']);
  expect(()=>streamTrace(11,'none')).toThrow();
});
test('обрезанный заголовок, незавершённое тело, превышение лимита и неверная кодировка не выдаются',()=>{
  for(let n=1;n<=10;n++){
    for(const fault of ['short','header','limit','encoding'] as const){
      const t=streamTrace(n,fault);
      const end=t.at(-1)!;
      expect(end.status).toBe('error');
      expect(end.messages).toHaveLength(fault==='encoding'?0:2);
      expect(end.message).toContain({short:'внутри текста',header:'в заголовке',limit:'превышает',encoding:'UTF-8'}[fault]);
      expect(t.slice(0,-1).some(s=>s.status==='error')).toBe(false);
    }
  }
});
test('ответы к состояниям канала и разбиению потока с заголовками',()=>{
  const answers=(id:string)=>ipc.find(t=>t.id===id)!.variants.map(p=>p.answer);
  const data='Получит данные',wait='Останется ждать при неизменном состоянии';
  expect(answers('pipe-state')).toEqual([wait,'Получит EOF',data,data,wait,data]);
  expect(answers('pipe-last')).toEqual([[3,0],[2,1],[1,0],[4,1],[2,0],[3,1]].map(([n,extra])=>{
    const t=pipeTrace(extra?'extra':'clean',n);
    return [t.filter(s=>s.result==='data').length,t.at(-1)!.result==='eof'?'EOF':'ожидание'].join(' ');
  }));
  expect(answers('stream-boundary')).toEqual([3,6,7,9,10,5].map(n=>{
    const s=streamTrace(n,'none').filter(s=>s.cursor===n).at(-1)!;
    return [s.messages.length,s.pending.length].join(' ');
  }));
  for(const p of ipc.find(t=>t.id==='stream-eof')!.variants){
    const tokens=[...p.question.matchAll(/\[([0-9A-F ]+)\]/g)].flatMap(match=>match[1].split(' '));
    let count=0;
    while(tokens.length>=2){
      const size=2+parseInt(tokens[1],16);
      if(tokens.length<size) break;
      expect(readMessage(tokens.splice(0,size).join(' ')).error).toBeUndefined();
      count++;
    }
    expect(p.answer).toBe(count+' · '+(tokens.length===0?'Граница':tokens.length===1?'Обрыв заголовка':'Обрыв текста'));
  }
});
test('имя и отображения независимы, мьютекс без проверки занятости допускает потерю',()=>{
  for(const early of [false,true]) for(const overwrite of [false,true]){
    const t=sharedTrace(early,overwrite);
    expect(t.at(-1)).toMatchObject({alive:false,full:false,named:false,mappedA:false,mappedB:false,read:early?null:overwrite?99:42});
    expect(t.slice(0,-1).every(s=>s.alive)).toBe(true);
    expect(t.some(s=>!s.named&&s.mappedB&&!s.mappedA)).toBe(!early);
    if(early){
      expect(t.some(s=>s.mappedB)).toBe(false);
      expect(t[2].message).toContain('ENOENT');
    }else{
      expect(t[4]).toMatchObject({stored:overwrite?99:42,full:true,read:null});
      expect(t[5]).toMatchObject({stored:overwrite?99:42,full:false});
      expect(t.some(s=>s.full&&s.read===42&&s.stored===99)).toBe(!overwrite);
    }
  }
});
test('половинное закрытие оставляет обратный путь, подтверждение отделено от результата',()=>{
  for(let n=1;n<=3;n++) for(const mode of ['half','open','short','silent'] as const){
    const t=socketTrace(n,mode);
    expect(t.at(-1)).toMatchObject({toServer:'',toClient:'',serverWrites:mode==='open',clientWrites:mode==='open',
      request:mode==='short'?'AB':'ABC',reply:mode==='half'?'OK':mode==='short'?'NO':'',processed:mode==='half'||mode==='silent'});
    for(const s of t.slice(1)){
      expect(s.request+s.toServer).toBe(mode==='short'?'AB':'ABC');
      if(s.reply||s.toClient) expect(s.reply+s.toClient).toBe(mode==='half'?'OK':'NO');
      if(s.processed) expect(s.clientWrites).toBe(false);
    }
    if(mode!=='open') expect(t[2]).toMatchObject({clientWrites:false,serverWrites:true,request:''});
    if(mode==='half') expect(t.some(s=>!s.serverWrites&&s.toClient==='OK')).toBe(true);
  }
  expect(()=>socketTrace(4,'half')).toThrow();
});
test('ответы к отображениям и потоковой паре',()=>{
  const answers=(id:string)=>ipc.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('mapping-offset')).toEqual(['64 8256','17 4113','4095 20479','0 4096','512 4608','128 20608']);
  expect(answers('shared-slot')).toEqual(['42','нет','99','17','9','нет']);
  expect(answers('socket-drain')).toEqual([[3,2],[3,1],[2,2],[1,3],[2,1],[3,3]].map(([n,limit])=>{
    let left=n,reads=0;
    while(left>0){left-=Math.min(left,limit);reads++;}
    return (reads+1)+' да';
  }));
  expect(answers('socket-result')).toEqual(['Оба ждут','Подтверждён отказ','Итог не подтверждён','Подтверждено выполнение','Итог не подтверждён','Подтверждено выполнение']);
});
test('три пути дают разные объёмы копий и момент освобождения, квитанция отдельна',()=>{
  for(const size of [1,64,256,1024,4096]){
    for(const mode of ['none','before','after'] as const){
      const t=ipcCostTrace(size,mode);
      expect(t[1].stream).toEqual({copied:size,busy:true});
      expect(t[1].local).toEqual({copied:0,busy:true});
      expect(t[2].stream).toEqual({copied:2*size,busy:false});
      expect(t[2].local).toEqual({copied:size,busy:false});
      expect(t[2].direct).toEqual({copied:0,busy:true});
      expect(t.at(-1)).toMatchObject({applied:mode!=='before',confirmed:mode==='none',direct:{busy:mode==='before'}});
      expect(t.some(s=>s.confirmed&&!s.applied)).toBe(false);
      if(mode!=='before') expect(t[4]).toMatchObject({direct:{busy:false},confirmed:false,applied:true});
    }
  }
  for(const n of [0,1.5,NaN,4097]) expect(()=>ipcCostTrace(n,'none')).toThrow();
});
test('объёмы всего обмена и возможность повторной записи до обработки',()=>{
  const answers=(id:string)=>ipc.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(answers('ipc-bytes')).toEqual(['1536 768','2048 2048','256 128','512 512','6144 3072','16384 16384']);
  expect(answers('ipc-reuse')).toEqual(['256 да нет','0 нет нет','0 нет да','1024 да да','0 нет нет','4096 да нет']);
});
