export function contextTrace(value:number,skipRegister=false) {
  if (!Number.isInteger(value) || value<0 || value>99) throw new RangeError('Число от 0 до 99');
  const a={pc:20,sp:112,r:value,map:'A'};
  const b={pc:60,sp:96,r:3,map:'B'};
  const first={...a,pc:24,r:value+1};
  const second={...b,pc:64,r:b.r+2};
  const restored={...first,r:skipRegister?second.r:first.r};
  return [
    {cpu:a,savedA:null,savedB:b,message:'На процессоре A. Значения B ждут в памяти ядра.'},
    {cpu:first,savedA:null,savedB:b,message:'A прибавляет 1 и переходит к 24.'},
    {cpu:null,savedA:first,savedB:b,message:'Вход в ядро. Состояние A сохранено.'},
    {cpu:b,savedA:first,savedB:null,message:'Восстановлены карта и регистры B.'},
    {cpu:second,savedA:first,savedB:null,message:'B прибавляет 2 и переходит к 64.'},
    {cpu:null,savedA:first,savedB:second,message:'Ядро сохраняет B перед выбором A.'},
    {cpu:restored,savedA:null,savedB:second,message:skipRegister?'Ошибка восстановления. R остался от B.':'A продолжает с 24. Восстановлены карта, SP и R.'},
    {cpu:{...restored,pc:28,r:restored.r+1},savedA:null,savedB:second,message:'A снова прибавляет 1. Ожидалось '+(value+2)+', получено '+(restored.r+1)+'.'},
  ];
}

export const jobs=['A','B','C'] as const;
type Job=typeof jobs[number];
type Slice=Job|'switch'|'idle';

export function schedule(demands:readonly number[],quantum:number,overhead:boolean,delay=0) {
  if (demands.length<2 || demands.length>3 || !demands.every(n=>Number.isInteger(n) && n>=1 && n<=5)
    || !Number.isInteger(quantum) || quantum<1 || quantum>5 || !Number.isInteger(delay)
    || delay<0 || delay>6 || (delay>0 && demands[0]===1)) throw new RangeError('Проверьте объём работы, квант и ожидание');
  const left=demands.slice();
  const ready=left.map((_,i)=>i);
  let wake=-1;
  let previous:number|null=null;
  let work=0,switches=0,idle=0,waiting=0;
  function snapshot(slice:Slice|null,message:string) {
    return {slice,ready:ready.map(i=>jobs[i]),left:left.slice(),work,switches,idle,waiting,message};
  }
  const frames=[snapshot(null,'Задачи готовы в исходном порядке.')];
  function advance() {
    // К моменту добавления кадра длина трассы равна правой границе интервала.
    if (wake!==-1) waiting++;
    if (wake!==frames.length) return '';
    ready.push(0);
    wake=-1;
    return ' Ввод завершён, A в хвосте очереди.';
  }
  while (ready.length || wake!==-1) {
    if (!ready.length) {
      idle++;
      previous=null;
      frames.push(snapshot('idle','Очередь пуста. Процессор простаивает.'+advance()));
      continue;
    }
    const selected=ready.shift()!;
    const name=jobs[selected];
    if (overhead && previous!==null && previous!==selected) {
      switches++;
      frames.push(snapshot('switch','Переключение на '+name+'.'+advance()));
    }
    previous=selected;
    for (let n=1;n<=quantum;n++) {
      left[selected]--;
      work++;
      const sleep=selected===0 && delay>0 && left[selected]===demands[0]-1;
      let message=name+' отработал единицу.'+advance();
      if (sleep) {
        wake=frames.length+delay;
        message+=' A ожидает ввод до t = '+wake+'.';
      } else if (left[selected]===0) message+=' Задача завершилась.';
      else if (n===quantum) {
        ready.push(selected);
        message+=' Квант истёк, '+name+' в хвосте очереди.';
      } else message+=' Квант продолжается.';
      frames.push(snapshot(name,message));
      if (sleep || !left[selected]) break;
    }
  }
  return frames;
}
