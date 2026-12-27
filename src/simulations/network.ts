// Один кадр Ethernet II без тега VLAN. Обычный IPv4 без опций, без фрагментации.
export function frameLayout(payload:number){
  if(!Number.isInteger(payload)||payload<0||payload>1472) throw new RangeError('От 0 до 1472 Б данных');
  const udp=8+payload;
  const ip=20+udp;
  const pad=Math.max(0,46-ip);
  const buffer=14+ip;
  const frame=buffer+pad+4;
  return {payload,udp,ip,pad,buffer,frame};
}

export type TransmitMode='normal'|'early'|'drop';

export function transmitTrace(payload:number,mode:TransmitMode){
  const layout=frameLayout(payload);
  if(!payload) throw new RangeError('Нужен хотя бы один байт с меткой');
  let writable=true,buffer='A',adapter='',wire='',received='',posted=false,complete=false;
  function snapshot(message:string){
    return {writable,buffer,adapter,wire,received,posted,complete,message};
  }
  const trace=[snapshot('Драйвер подготовил кадр с меткой A, пока без заполнения и контрольного поля.')];
  writable=false;
  posted=true;
  trace.push(snapshot('Драйвер опубликовал описание буфера. Адаптеру доступно для чтения '+layout.buffer+' Б.'));
  if(mode==='early') buffer='B';
  trace.push(snapshot(mode==='early'?'Ошибка драйвера. Он начал следующий кадр и заменил метку, пока адаптер ещё не прочитал буфер.':'Драйвер ждёт освобождения буфера и сохраняет метку A.'));
  adapter=buffer;
  trace.push(snapshot('Адаптер прочитал буфер через DMA. Полученная метка — '+adapter+'.'));
  wire=adapter;
  trace.push(snapshot('Адаптер добавил заполнение ('+layout.pad+' Б) и контрольное поле (4 Б). В линию отправлен кадр длиной '+layout.frame+' Б.'));
  complete=true;
  trace.push(snapshot('Адаптер отметил передачу завершённой. Драйвер ещё не проверил результат.'));
  posted=false;
  writable=true;
  trace.push(snapshot('Драйвер проверил завершение и вернул буфер. Теперь его можно изменять.'));
  if(mode!=='drop') received=wire;
  trace.push(snapshot(received?'Сосед принял кадр с меткой '+received+'. Проверка целостности успешна.':'Кадр потерян дальше по пути к соседу. У отправителя прежний результат передачи.'));
  return trace;
}
export type AddressWidth=32|128;

export function networkBase(address:bigint,width:AddressWidth,length:number){
  if(address<0n||address>=1n<<BigInt(width)) throw new RangeError('Адрес вне диапазона');
  if(!Number.isInteger(length)||length<0||length>width) throw new RangeError('Недопустимая длина префикса');
  const suffix=BigInt(width-length);
  return (address>>suffix)<<suffix;
}

export function ipText(address:bigint,width:AddressWidth){
  const bits=networkBase(address,width,width).toString(2).padStart(width,'0');
  const size=width===32?8:16;
  const parts=[];
  for(let i=0;i<width;i+=size){
    parts.push(parseInt(bits.slice(i,i+size),2).toString(width===32?10:16));
  }
  return parts.join(width===32?'.':':');
}

export const addressPairs={
  32:[0xc0000241n,0xc0000261n],
  128:[0x20010db8000000018000000000000001n,0x20010db800000001c000000000000001n],
} as const;
const routes=[
  {base:0n,length:0,gateway:'198.51.100.254'},
  {base:0xc0000240n,length:26,gateway:'198.51.100.2'},
  {base:0xc0000200n,length:25,gateway:'198.51.100.3'},
  {base:0xc0000260n,length:27,gateway:'198.51.100.1'},
];

export function routeTrace(last:number,fallback:boolean){
  if(!Number.isInteger(last)||last<1||last>254) throw new RangeError('Последний байт от 1 до 254');
  const destination=0xc0000200n+BigInt(last);
  const rows=routes.filter(r=>fallback||r.length!==0).map(r=>({
    prefix:ipText(r.base,32)+'/'+r.length,gateway:r.gateway,length:r.length,
    matches:networkBase(destination,32,r.length)===r.base,
  }));
  let best=-1;
  function snapshot(active:number,message:string){
    return {active,best,gateway:rows[best]?.gateway??null,message};
  }
  const trace=[snapshot(-1,'Сравним префиксы с адресом назначения. Пока кандидатов нет.')];
  for(const [index,row] of rows.entries()){
    if(!row.matches){
      trace.push(snapshot(index,'Указанные биты не совпали. Строка не подходит.'));
    }else if(best<0||row.length>rows[best].length){
      best=index;
      trace.push(snapshot(index,'Подходит. Пока это самый длинный совпавший префикс.'));
    }else{
      trace.push(snapshot(index,'Подходит, но уже найден более длинный префикс.'));
    }
  }
  trace.push(snapshot(-1,best<0?'Совпадений нет. В этой таблице пути не нашлось.':'Отправляем следующему узлу через '+rows[best].gateway+'. Адрес IP назначения сохраняем.'));
  return {rows,trace,destination:ipText(destination,32)};
}

export type NeighborMode='lookup'|'cached'|'timeout';
export function neighborTrace(width:AddressWidth,local:boolean,mode:NeighborMode){
  const ipv4=width===32;
  const destination=ipv4?(local?'198.51.100.9':'192.0.2.97'):(local?'2001:db8:1::9':'2001:db8:2::61');
  const hop=local?destination:ipv4?'198.51.100.1':'fe80::1';
  const address=local?'02:00:00:00:00:09':'02:00:00:00:00:01';
  let target='',mac='',request='',sent=false;
  function snapshot(message:string){
    return {destination,target,mac,request,sent,message};
  }
  const trace=[snapshot('Пакет готов. Нужен следующий узел на выбранном интерфейсе.')];
  target=hop;
  trace.push(snapshot(local?'Адрес назначения доступен напрямую. Ищем сам узел.':'Маршрут ведёт через шлюз. Ищем адрес шлюза на этом участке.'));
  if(mode==='cached'){
    mac=address;
    trace.push(snapshot('В кэше есть пригодная запись. Запрос не нужен.'));
  }else{
    request=ipv4?'ARP · всем':'NS · группе';
    trace.push(snapshot(ipv4?'Широковещательный запрос ARP. Пакет данных ждёт.':'Запрос Neighbor Solicitation группе, соответствующей цели. Пакет данных ждёт.'));
    if(mode==='timeout'){
      trace.push(snapshot('Попытки исчерпаны. Адрес не получен. Кадр с данными не отправлен.'));
      return trace;
    }
    mac=address;
    trace.push(snapshot((ipv4?'Ответ ARP':'Объявление Neighbor Advertisement')+' сообщает MAC. Обновляем кэш.'));
  }
  sent=true;
  trace.push(snapshot('В кадре указан MAC следующего узла. IP назначения внутри пакета не изменён.'));
  return trace;
}

export function mtuTrace(width:AddressWidth,payload:number,middle:number){
  if(!Number.isInteger(middle)||middle<1280||middle>1500) throw new RangeError('MTU от 1280 до 1500 Б');
  if(!Number.isInteger(payload)||payload<0||payload>1472) throw new RangeError('От 0 до 1472 Б данных');
  const links=[1500,middle,1480];
  const overhead=(width===32?20:40)+8;
  const packet=payload+overhead;
  const budget=Math.min(...links)-overhead;
  const trace=[{passed:0,failed:false,message:'Пакет готов. На каждом участке сравниваем с MTU полную длину IP.'}];
  for(const [index,limit] of links.entries()){
    if(packet>limit){
      const reason=index===0?'Отправитель видит местный предел.':width===32?'Маршрутизатор отбрасывает пакет с DF.':'Маршрутизатор IPv6 отбрасывает слишком большой пакет.';
      trace.push({passed:index,failed:true,message:reason+' Превышение на '+(packet-limit)+' Б.'});
      break;
    }
    trace.push({passed:index+1,failed:false,message:'Участок '+(index+1)+' пройден. Запас '+(limit-packet)+' Б.'});
  }
  return {links,overhead,packet,budget,trace};
}
export type DatagramMode='ordered'|'mixed'|'other';
const datagrams=['AB','CDE','F'] as const;

export function udpTrace(limit:number,mode:DatagramMode){
  if(!Number.isInteger(limit)||limit<1||limit>3) throw new RangeError('Размер буфера от 1 до 3 Б');
  const received:string[]=[];
  let discarded=0;
  function snapshot(active:number,port:number,message:string){
    return {active,port,message,received:[...received],discarded};
  }
  const trace=[snapshot(-1,5300,'Отправлены три отдельные датаграммы. На этом IP служба слушает порт UDP 5300.')];
  const order=mode==='mixed'?[2,0,2]:[0,1,2];
  for(const index of order){
    const data=datagrams[index];
    const port=mode==='other'&&index===1?5301:5300;
    if(port!==5300){
      trace.push(snapshot(index,port,'Другая служба получила CDE на порту 5301. В очередь 5300 оно не попало.'));
      continue;
    }
    const chunk=data.slice(0,limit);
    const lost=data.length-chunk.length;
    discarded+=lost;
    received.push(chunk);
    trace.push(snapshot(index,port,'Вызов приёма вернул '+chunk+'. '+(lost?'Не поместилось байтов — '+lost+'. Остаток отброшен.':'Датаграмма получена полностью.')));
  }
  trace.push(snapshot(-1,5300,mode==='mixed'?'Вторая датаграмма потеряна, третья пришла дважды и опередила первую.':'Завершён выбранный опыт. Дальнейших датаграмм пока нет.'));
  return {datagrams,trace};
}

export type TcpMode='gap'|'late'|'lost-ack'|'ordered';
export function tcpTrace(mode:TcpMode){
  const data='ABCDEF';
  const base=100;
  const buffer=Array.from(data,()=>false);
  let contiguous=0,acked=base;
  function snapshot(message:string){
    return {message,buffer:[...buffer],expected:base+contiguous,acked,available:data.slice(0,contiguous)};
  }
  const trace=[snapshot('Соединение установлено. Отправлены три сегмента по 2 Б. Получатель ждёт байт 100.')];
  function receive(offset:number,loseAck=false){
    const duplicate=buffer[offset];
    buffer.fill(true,offset,offset+2);
    while(buffer[contiguous]) contiguous++;
    const chunk=data.slice(offset,offset+2);
    const number=base+contiguous;
    trace.push(snapshot(duplicate?'Повтор '+chunk+' распознан по номерам. Данные не добавляются второй раз.':
      'Получены '+chunk+'. '+(number<base+offset?'Впереди пропуск.':'Префикс продвинулся.')+' Отвечаем ACK '+number+'.'));
    if(!loseAck) acked=number;
    trace.push(snapshot(loseAck?'Подтверждение потеряно. Отправитель пока не знает о приёме этих байтов.':'Отправитель получил ACK '+number+'.'));
  }
  receive(0);
  if(mode==='gap'||mode==='late'){
    trace.push(snapshot(mode==='gap'?'Сегмент CD потерян.':'Сегмент CD задержался в пути.'));
    receive(4);
    if(mode==='gap') trace.push(snapshot('Истёк таймер отправителя. Первые неподтверждённые байты CD отправлены снова.'));
    receive(2);
  }else{
    receive(2);
    receive(4,mode==='lost-ack');
    if(mode==='lost-ack'){
      trace.push(snapshot('Истёк таймер. Отправитель повторяет EF с теми же номерами.'));
      receive(4);
    }
  }
  return {data,base,trace};
}

export function windowBudget(receiver:number,congestion:number,flight:number){
  for(const n of [receiver,congestion,flight]){
    if(!Number.isInteger(n)||n<0||n>12) throw new RangeError('От 0 до 12 КиБ');
  }
  const limit=Math.min(receiver,congestion);
  const remaining=Math.max(0,limit-flight);
  const bound=receiver===congestion?'оба окна':receiver<congestion?'приёмник':'сеть';
  return {limit,remaining,bound};
}
const serviceName='api.example.org';
const originalIp='192.0.2.97';
const updatedIp='192.0.2.99';

export function dnsTrace(at:number,truncated:boolean){
  if(!Number.isInteger(at)||at<10||at>60) throw new RangeError('Повтор между 10 и 60 с');
  let source=originalIp,answer='',expires=0,queries=0,time=0;
  function snapshot(stage:string,message:string){
    return {stage,message,time,source,answer,queries,remaining:Math.max(0,expires-time)};
  }
  const trace=[snapshot('Клиент','Нужна запись A для '+serviceName+'. В кэше ничего нет.')];
  queries++;
  trace.push(snapshot('Корень','Получили направление к серверам зоны org.'));
  queries++;
  trace.push(snapshot('Зона org','Получили направление к серверам зоны example.org.'));
  function resolve(){
    queries++;
    if(truncated){
      trace.push(snapshot('UDP','Ответ усечён. Не используем его как полный, повторим вопрос по TCP.'));
      queries++;
    }
    answer=source;
    expires=time+30;
    trace.push(snapshot(truncated?'TCP':'UDP','Ответ сервера зоны example.org получен. Кэшируем на 30 с.'));
  }
  resolve();
  time=10;
  source=updatedIp;
  trace.push(snapshot('Изменение','У источника теперь другой адрес. Старая запись осталась в кэше.'));
  time=at;
  if(time<expires){
    trace.push(snapshot('Кэш','Срок ещё не истёк. Возвращаем сохранённый адрес без внешнего запроса.'));
  }else{
    answer='';
    trace.push(snapshot('Кэш','Срок истёк. Адрес сервера зоны ещё известен. Спрашиваем его заново.'));
    resolve();
  }
  return trace;
}

export type TlsCase='valid'|'wrong-name'|'untrusted'|'expired'|'invalid-proof';
export function tlsTrace(mode:TlsCase){
  const presented=mode==='wrong-name'?'files.example.org':serviceName;
  let allowed=false;
  function snapshot(stage:string,message:string,failed=false){
    return {stage,message,failed,allowed};
  }
  const trace=[snapshot('TCP','Есть соединение по IP. Ожидаем службу '+serviceName+'.')];
  const checks=[
    {stage:'Доверие',ok:mode!=='untrusted',pass:'Путь ведёт к доверенному центру.',fail:'Нет допустимого пути к доверенному центру.'},
    {stage:'Срок',ok:mode!=='expired',pass:'Сертификаты действуют на момент проверки.',fail:'Истёк срок сертификата службы.'},
    {stage:'Имя',ok:serviceName===presented,pass:'DNS-имя в сертификате совпадает с исходным именем.',fail:'Предъявлено имя другой службы.'},
    {stage:'Рукопожатие',ok:mode!=='invalid-proof',pass:'Проверены доказательство владения ключом и завершение рукопожатия.',fail:'Проверка доказательства владения ключом не прошла.'},
  ];
  for(const check of checks){
    trace.push(snapshot(check.stage,check.ok?check.pass:check.fail,!check.ok));
    if(!check.ok) return {serviceName,presented,trace};
  }
  allowed=true;
  trace.push(snapshot('Канал','Можно передать данные приложения. Обработка запроса сервером ещё не подтверждена.'));
  return {serviceName,presented,trace};
}

export type PathFault='none'|'dns'|'neighbor'|'certificate'|'mtu'|'reply';
type Outcome='pending'|'timeout'|'rejected'|'success';

export function requestTrace(fault:PathFault,deadline:number){
  if(!Number.isInteger(deadline)||deadline<20||deadline>50) throw new RangeError('Срок от 20 до 50 мс');
  let sent=false,ack=false,applied=false;
  function snapshot(time:number,stage:string,message:string,outcome:Outcome='pending'){
    return {time,stage,message,sent,ack,applied,outcome};
  }
  const trace=[snapshot(0,'DNS','Спросили адрес '+serviceName+'. Начали отсчёт общего срока.')];
  function timeout(){
    trace.push(snapshot(deadline,'Срок','Время ожидания истекло. Клиент не получил результата к сроку.','timeout'));
    return trace;
  }
  if(fault==='dns') return timeout();
  trace.push(snapshot(2,'Сокет','DNS вернул '+originalIp+'. Клиент начал соединение TCP с портом 443.'));
  const hop=routeTrace(97,true).trace.at(-1)!.gateway;
  trace.push(snapshot(4,'Сосед','Выбран шлюз '+hop+'. Отправлен запрос ARP.'));
  if(fault==='neighbor') return timeout();
  trace.push(snapshot(6,'Линия','Адрес шлюза известен. SYN отправлен через сетевую карту.'));
  trace.push(snapshot(9,'TCP','Соединение установлено. Проверяем службу через TLS.'));
  if(fault==='certificate'){
    trace.push(snapshot(13,'TLS','Сертификат другого имени. Клиент прекратил обмен до отправки команды.','rejected'));
    return trace;
  }
  trace.push(snapshot(13,'TLS','Служба проверена. Защищённая запись занимает 1400 Б.'));
  trace.push(snapshot(14,'Сокет','TCP принял запись. Оба окна позволяют передачу целиком.'));
  trace.push(snapshot(16,'Драйвер','Один сегмент. Пакет IPv4 с DF занимает 1440 Б. Буфер для DMA с заголовком Ethernet — 1454 Б.'));
  sent=true;
  trace.push(snapshot(18,'Линия','Адаптер передал кадр длиной 1458 Б с FCS. Локальная передача завершена.'));
  if(fault==='mtu'){
    trace.push(snapshot(19,'Путь','На втором участке MTU 1400 Б. Пакет отброшен. Уведомление до клиента не дошло.'));
    return timeout();
  }
  if(deadline<22) return timeout();
  ack=true;
  trace.push(snapshot(22,'TCP','Клиент получил подтверждение всех байтов запроса от TCP сервера.'));
  if(deadline<25) return timeout();
  applied=true;
  trace.push(snapshot(25,'Служба','Служба проверила запрос, применила команду и отправила ответ.'));
  if(fault==='reply'||deadline<34) return timeout();
  trace.push(snapshot(34,'Клиент','Ответ получен и проверен в пределах срока.','success'));
  return trace;
}
