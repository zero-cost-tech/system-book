import { network } from '../../src/content/exercises/network';
import { expect,test } from 'vitest';
import { frameLayout,transmitTrace,networkBase,ipText,addressPairs,routeTrace,neighborTrace,mtuTrace,udpTrace,tcpTrace,windowBudget,dnsTrace,tlsTrace,requestTrace } from '../../src/simulations/network';

test('IPv4 внутри Ethernet II, дополнение не попадает в длину IP или UDP',()=>{
  for(let n=0;n<=1472;n++){
    const f=frameLayout(n);
    expect(f.udp-8).toBe(n);
    expect(f.ip-f.udp).toBe(20);
    expect(f.frame).toBe(Math.max(64,n+46));
    expect(f.buffer).toBe(n+42);
    expect(f.pad).toBe(Math.max(0,18-n));
  }
  for(const n of [-1,0.5,NaN,1473]) expect(()=>frameLayout(n)).toThrow();
});

test('описание передачи защищает буфер до проверки завершения, не гарантирует доставку',()=>{
  for(const n of [1,17,18,19,1472]){
    const good=transmitTrace(n,'normal');
    expect(good[1]).toMatchObject({writable:false,posted:true,complete:false});
    expect(good[3].adapter).toBe('A');
    expect(good[5]).toMatchObject({complete:true,writable:false});
    expect(good[6]).toMatchObject({complete:true,writable:true,posted:false});
    expect(good[7].received).toBe('A');
    const bad=transmitTrace(n,'early');
    expect(bad[2]).toMatchObject({writable:false,buffer:'B',adapter:''});
    expect(bad[7].received).toBe('B');
    const lost=transmitTrace(n,'drop');
    expect(lost.slice(0,7)).toEqual(good.slice(0,7));
    expect(lost[7]).toMatchObject({wire:'A',received:'',complete:true});
  }
  expect(()=>transmitTrace(0,'normal')).toThrow();
});
test('у префикса сохраняются только старшие биты, в том числе в середине группы',()=>{
  for(const width of [32,128] as const){
    const [a,b]=addressPairs[width];
    for(let n=0;n<=width;n++){
      const left=networkBase(a,width,n);
      expect(left.toString(2).padStart(width,'0')).toBe(a.toString(2).padStart(width,'0').slice(0,n).padEnd(width,'0'));
      expect(left===networkBase(b,width,n)).toBe(n<=(width===32?26:65));
    }
    for(const n of [-1,1.5,width+1]) expect(()=>networkBase(a,width,n)).toThrow();
    expect(()=>ipText(-1n,width)).toThrow();
    expect(()=>ipText(1n<<BigInt(width),width)).toThrow();
  }
  expect(ipText(networkBase(addressPairs[32][0],32,26),32)).toBe('192.0.2.64');
  expect(ipText(networkBase(addressPairs[128][1],128,65),128)).toBe('2001:db8:0:1:8000:0:0:0');
  expect(ipText(networkBase(addressPairs[128][1],128,66),128)).toBe('2001:db8:0:1:c000:0:0:0');
});
test('длины и метки сетевых заданий совпадают с моделью передачи',()=>{
  const keys=(id:string)=>network.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(keys('layer-length')).toEqual([12,0,17,18,19,64].map(size=>{
    const f=frameLayout(size);
    return [f.udp,f.ip,f.pad].join(' ');
  }));
  expect(keys('layer-inverse')).toEqual(['неизвестно','11','19','54','0','18']);
  expect(keys('nic-size')).toEqual([38,46,47,70,1500,29].map(ip=>{
    const f=frameLayout(ip-28);
    return [f.buffer,f.frame].join(' ');
  }));
  expect(keys('nic-timing')).toEqual(['B да','A да','A нет','A нет','B нет','A да']);
});

test('префиксы в ключах совпадают с побитовой проверкой',()=>{
  for(const p of network.find(t=>t.id==='ipv4-base')!.variants){
    const [,last,length]=p.question.match(/192\.0\.2\.(\d+)\/(\d+)/)!.map(Number);
    const start=networkBase(BigInt(last),32,length);
    const inBlock=Array.from({length:256},(_,i)=>BigInt(i)).filter(i=>networkBase(i,32,length)===start);
    expect(p.answer).toBe(start+' '+inBlock.length);
  }
  for(const p of network.find(t=>t.id==='ipv6-compare')!.variants){
    const [a,b]=Array.from(p.question.matchAll(/:1:([a-f0-9]{4})::1/g),m=>BigInt('0x'+m[1])<<48n);
    const length=Number(p.question.match(/\/(\d+)/)![1]);
    const same=(n:number)=>networkBase(a,128,n)===networkBase(b,128,n);
    let common=0;
    while(common<128&&same(common+1)) common++;
    expect(p.answer).toBe(common+(same(length)?' да':' нет'));
  }
});
test('порядок строк не подменяет длину префикса, /0 может отсутствовать',()=>{
  for(let n=1;n<=254;n++){
    for(const fallback of [true,false]){
      const {trace}=routeTrace(n,fallback);
      const id=n<64?3:n<96?2:n<128?1:fallback?254:null;
      expect(trace.at(-1)!.gateway).toBe(id?'198.51.100.'+id:null);
    }
  }
  expect(routeTrace(97,true).trace.map(t=>t.best)).toEqual([-1,0,1,1,3,3]);
  for(const n of [0,255,1.5]) expect(()=>routeTrace(n,true)).toThrow();
});

test('прямой и удалённый получатель, ARP и NS, попадание в кэш и отсутствие ответа',()=>{
  for(const width of [32,128] as const) for(const local of [false,true]){
    const t=neighborTrace(width,local,'lookup');
    expect(t.every(s=>s.destination===t[0].destination)).toBe(true);
    expect(t[1].target===t[0].destination).toBe(local);
    expect(t[2].request).toBe(width===32?'ARP · всем':'NS · группе');
    expect(t[3].mac.endsWith(local?'09':'01')).toBe(true);
    expect(t[3].sent).toBe(false);
    expect(t[4].sent).toBe(true);
    const cached=neighborTrace(width,local,'cached');
    expect(cached.at(-1)).toMatchObject({sent:true,request:'',mac:t[3].mac});
    expect(neighborTrace(width,local,'timeout').at(-1)).toMatchObject({sent:false,mac:''});
  }
  expect(neighborTrace(32,false,'lookup')[1].target).toBe(routeTrace(97,true).trace.at(-1)!.gateway);
});

test('первый непройденный участок может отличаться от участка с наименьшим MTU',()=>{
  for(const width of [32,128] as const) for(const middle of [1280,1400,1480,1500]){
    const overhead=width===32?28:48;
    const max=Math.min(1480,middle)-overhead;
    for(const size of [0,max-1,max,max+1,1472]){
      const t=mtuTrace(width,size,middle);
      const last=t.trace.at(-1)!;
      expect(t.budget).toBe(max);
      expect(last.failed).toBe(size>max);
      expect(last.passed).toBe(size+overhead>1500?0:size+overhead>middle?1:size>max?2:3);
      if(width===32) expect(t.packet).toBe(frameLayout(size).ip);
    }
  }
  for(const [size,middle] of [[-1,1500],[1473,1400],[1,1279],[1,1501]]) expect(()=>mtuTrace(32,size,middle)).toThrow();
});
test('выбор маршрута и адресов по двум уровням',()=>{
  const keys=(id:string)=>network.find(t=>t.id===id)!.variants.map(p=>p.answer);
  for(const p of network.find(t=>t.id==='route-prefix')!.variants){
    const model=routeTrace(Number(p.question.match(/192\.0\.2\.(\d+)/)![1]),true);
    expect(p.answer).toBe(String(model.rows[model.trace.at(-1)!.best].length));
  }
  for(const p of network.find(t=>t.id==='route-hop')!.variants){
    const last=Number(p.question.match(/192\.0\.2\.(\d+)/)![1]);
    const hop=routeTrace(last,p.question.includes('Есть также')).trace.at(-1)!.gateway;
    expect(p.answer).toBe(hop?hop.split('.').at(-1)+' '+last:'нет');
  }
  expect(keys('neighbor-target')).toEqual(['G ARP','D NS','G NS','D нет','G нет','D ARP']);
  expect(keys('neighbor-delivery')).toEqual(['02 D','09 D','нет','нет','02 D','09 D']);
});

test('пределы MTU и номер первого препятствия по модели',()=>{
  const budget=network.find(t=>t.id==='mtu-budget')!;
  expect(budget.variants.map(p=>p.answer)).toEqual(['1400 1372','1400 1352','1480 1452','1480 1432','1280 1232','1360 1332']);
  for(const {question,answer} of network.find(t=>t.id==='mtu-failure')!.variants){
    const [,middle,version,payload]=question.match(/1500, (\d+), 1480.*IPv(\d).*занимают (\d+)/)!.map(Number);
    const model=mtuTrace(version===4?32:128,payload,middle);
    const end=model.trace.at(-1)!;
    expect(answer).toBe(end.failed?[end.passed+1,payload-model.budget].join(' '):'0 0');
  }
});
test('каждый приём UDP ограничен одной доставленной датаграммой нужного порта',()=>{
  for(const n of [1,2,3]){
    for(const mode of ['ordered','mixed','other'] as const){
      const {trace}=udpTrace(n,mode);
      const inputs=mode==='ordered'?['AB','CDE','F']:mode==='mixed'?['F','AB','F']:['AB','F'];
      expect(trace.at(-1)!.received).toEqual(inputs.map(x=>x.slice(0,n)));
      expect(trace.at(-1)!.discarded).toBe(inputs.reduce((s,x)=>s+Math.max(0,x.length-n),0));
      expect(trace[0].received).toEqual([]);
      if(mode==='other') expect(trace[2].port).toBe(5301);
    }
  }
  expect(()=>udpTrace(0,'mixed')).toThrow();
});

test('пропуск, задержка и потеря ACK дают упорядоченный поток без удвоения',()=>{
  for(const mode of ['ordered','gap','late','lost-ack'] as const){
    const {trace,data,base}=tcpTrace(mode);
    expect(trace.at(-1)).toMatchObject({available:'ABCDEF',expected:106,acked:106});
    trace.forEach((s,i)=>{
      const first=s.buffer.indexOf(false);
      expect(s.expected).toBe(base+(first<0?data.length:first));
      expect(s.available.length).toBe(s.expected-base);
      expect(s.acked).toBeLessThanOrEqual(s.expected);
      if(i) expect(s.acked).toBeGreaterThanOrEqual(trace[i-1].acked);
    });
    if(mode==='gap'||mode==='late'){
      expect(trace[4]).toMatchObject({expected:102,buffer:[true,true,false,false,true,true],available:'AB'});
      expect(trace.at(-2)!.expected).toBe(106);
    }
    if(mode==='lost-ack') expect(trace[6]).toMatchObject({available:data,expected:106,acked:104});
  }
});

test('окна не складываются, остаток после уменьшения ограничен нулём',()=>{
  for(let r=0;r<=12;r++) for(let c=0;c<=12;c++) for(let f=0;f<=12;f++){
    const {remaining}=windowBudget(r,c,f);
    expect(remaining).toBeGreaterThanOrEqual(0);
    if(remaining>0){
      expect(f+remaining).toBeLessThanOrEqual(r);
      expect(f+remaining).toBeLessThanOrEqual(c);
    }
    expect(f+remaining+1>r||f+remaining+1>c).toBe(true);
  }
  expect(windowBudget(9,7,3)).toEqual({remaining:4,limit:7,bound:'сеть'});
  for(const n of [-1,13,NaN,1.5]) expect(()=>windowBudget(n,3,1)).toThrow();
});
test('порты ответа, границы приёма UDP и накопительные подтверждения TCP',()=>{
  const keys=(id:string)=>network.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(keys('udp-ports')).toEqual(['5300 41000','9000 32001','6001 57000','9011 43000','7000 23001','1200 47000']);
  expect(keys('udp-boundaries')).toEqual(['AB CD F','F A F','AB F','CD AB CD','C A','F CDE AB']);
  expect(keys('tcp-prefix')).toEqual(['102','505','11','35','45','779']);
  expect(keys('tcp-repeat')).toEqual(['104 106 6','703 709 9','152 153 3','54 62 12','66 70 6','19 23 12']);
});

test('остаток до и после изменения окна',()=>{
  const keys=(id:string)=>network.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(keys('window-bytes')).toEqual(['2','0','0','0','2','7']);
  for(const p of network.find(t=>t.id==='window-update')!.variants){
    const [r,c,f,ack,next]=p.question.match(/\d+/g)!.map(Number);
    expect(p.answer).toBe(windowBudget(r,c,f).remaining+' '+windowBudget(next,c,f-ack).remaining);
  }
});
test('кэш DNS даёт старый адрес только до истечения, повтор по TCP учитывается отдельно',()=>{
  for(const truncated of [true,false]) for(let at=10;at<=60;at++){
    const trace=dnsTrace(at,truncated);
    expect(trace.at(-1)).toMatchObject({
      time:at,remaining:at<30?30-at:30,source:'192.0.2.99',answer:at<30?'192.0.2.97':'192.0.2.99',
      queries:2+(truncated?2:1)*(at<30?1:2),
    });
    expect(trace.filter(s=>s.stage==='TCP')).toHaveLength(!truncated?0:at<30?1:2);
  }
  expect(()=>dnsTrace(9,false)).toThrow();
});

test('проверка службы завершается на первом несовпадении, совпадения имени недостаточно',()=>{
  const ends={valid:'Канал','wrong-name':'Имя',untrusted:'Доверие',expired:'Срок','invalid-proof':'Рукопожатие'};
  for(const mode of ['valid','wrong-name','expired','untrusted','invalid-proof'] as const){
    const model=tlsTrace(mode);
    expect(model.presented===model.serviceName).toBe(mode!=='wrong-name');
    expect(model.trace.at(-1)).toMatchObject({stage:ends[mode],failed:mode!=='valid',allowed:mode==='valid'});
    expect(model.trace.slice(0,-1).some(s=>s.allowed)).toBe(false);
  }
});

test('путь до крайнего срока включительно, тайм-аут не определяет исход обработки',()=>{
  for(const fault of ['none','dns','neighbor','certificate','mtu','reply'] as const) for(let d=20;d<=50;d++){
    const trace=requestTrace(fault,d);
    const traffic=fault==='none'||fault==='reply';
    expect(trace.at(-1)).toMatchObject({
      time:fault==='certificate'?13:fault==='none'&&d>=34?34:d,
      outcome:fault==='certificate'?'rejected':fault==='none'&&d>=34?'success':'timeout',
      sent:traffic||fault==='mtu',ack:traffic&&d>=22,applied:traffic&&d>=25,
    });
    expect(trace.every((s,i)=>s.time<=d&&(!i||trace[i-1].time<=s.time))).toBe(true);
  }
  expect(()=>requestTrace('none',51)).toThrow();
  expect(requestTrace('none',40).find(s=>s.stage==='Драйвер')!.message).toContain('1454 Б');
  expect(requestTrace('mtu',40).at(-2)!.stage).toBe('Путь');
});
test('проверка вопросов DNS, выводов из TLS и границ передачи в экзамене',()=>{
  const keys=(id:string)=>network.find(t=>t.id===id)!.variants.map(p=>p.answer);
  expect(keys('dns-ttl')).toEqual(['97 1','99 30','97 43','99 60','99 0','97 1']);
  expect(keys('dns-count')).toEqual(['4 2','3 0','3 1','4 0','4 2','4 0']);
  expect(keys('tls-check')).toEqual(['Имя','Доверие','Срок','Подпись','Отказа нет','Имя']);
  expect(keys('tls-scope')).toEqual(['да','нет','нет','да','нет','да']);
  for(const p of network.find(t=>t.id==='path-size')!.variants){
    const [,size,mtu]=p.question.match(/занимает (\d+) Б.*MTU (\d+) Б/)!.map(Number);
    const f=frameLayout(size+12);
    expect(p.answer).toBe([f.buffer,f.frame,f.ip<=mtu?'да':'нет'].join(' '));
  }
  expect(keys('path-deadline')).toEqual([24,25,34,21,33,40].map(deadline=>{
    const end=requestTrace('none',deadline).at(-1)!;
    return [end.ack,end.applied,end.outcome==='success'].map(s=>s?'да':'нет').join(' ');
  }));
});
