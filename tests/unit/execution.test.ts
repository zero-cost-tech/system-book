import { execution } from '../../src/content/exercises/execution';
import { expect,test } from 'vitest';
import { decode, mnemonic, runProgram } from '../../src/simulations/cpu';
import { encode,translated,work } from '../../src/simulations/execution';

test('кодирование и обратный разбор допустимых операндов, отказ при переносе в поле операции',()=>{
  for (const op of ['LD','ADD','ST','JZ'] as const) {
    const limit=op==='LD'||op==='ST'?4:16;
    for (let i=0;i<limit;i++) {
      expect(decode(encode(op,i))).toEqual({op,arg:i});
      expect(mnemonic(encode(op,i))).toBe(op+' '+i);
    }
    for (const i of [-1,limit,0.5,NaN]) expect(()=>encode(op,i)).toThrow();
  }
});
test('удаление промежуточного ST для всех входов, включая неизменный байт при записи',()=>{
  for (let x=0;x<256;x++) for (let n=0;n<16;n++) {
    const expected=(x+n+1)%256;
    const dest=x%4;
    const before=translated(x,n,dest,true).steps.at(-1)!;
    const after=translated(x,n,dest).steps.at(-1)!;
    if (before.value!==expected || after.value!==expected || before.stores.join()!==[(x+n)%256,expected].join() ||
        after.stores.join()!==String(expected)) throw new Error('Вход '+x+' и прибавка '+n);
  }
  expect(translated(255,1,1).code).toEqual([0x10,0x21,0x21,0x31,0]);
  expect(()=>translated(1,16,2)).toThrow();
  expect(()=>translated(1,2,4)).toThrow();
});
test('стоимость прогрева, порог без оплаты и отдельный первый скомпилированный вызов',()=>{
  for (const threshold of [0,1,3,20]) for (const cost of [0,20,40]) {
    let total=0;
    for (let n=0;n<=20;n++) {
      if (n>0) total+=n<=threshold?6:2+(n===threshold+1?cost:0);
      expect(work(n,threshold,cost)).toMatchObject({total,baseline:6*n});
    }
  }
  for (const x of [-1,1.1,41]) {
    expect(()=>work(x,3,20)).toThrow();
    expect(()=>work(4,x,20)).toThrow();
    expect(()=>work(4,3,x)).toThrow();
  }
});
test('байты, изменение места записи, наблюдатель и первая строгая экономия в M07',()=>{
  for (const {id,variants} of execution.filter(t=>['assembly','optimizer','jit'].includes(t.concept))) for (const {question,answer} of variants) {
    const nums=question.match(/\d+/g)!.map(Number);
    if (id==='assemble-add') {
      const expected=question.split('Соберите ')[1].split(' на машине')[0];
      expect(answer.split(' ').map(b=>mnemonic(parseInt(b,16))).join(', ')).toBe(expected);
    }
    if (id==='patch-target') {
      const code=question.split(' — ')[1].split(' в hex')[0].split(' ').map(b=>parseInt(b,16));
      const [address,byte,result]=answer.split(' ');
      expect(mnemonic(code[Number(address)])).toMatch(/^ST /);
      code[Number(address)]=parseInt(byte,16);
      const dest=Number(question.match(/в M\[(\d)\]/)![1]);
      const input=Number(question.match(/ = (\d+)/)![1]);
      expect(runProgram(code,input).at(-1)?.memory[dest]).toBe(Number(result));
      expect(code[3]).toBe(encode('ST',dest));
    }
    if (id==='store-log') {
      const [,x,,,,k]=nums;
      const before=translated(x,k,1,true).steps.at(-1)!;
      expect(answer).toBe([...before.stores,translated(x,k,1).steps.at(-1)?.value].join(' '));
    }
    if (id==='store-proof') {
      const code=question.split(' — ')[1].split('.')[0].split(', ').map(line=>{
        if (line==='HALT') return 0;
        const [op,n]=line.split(' ');
        if (op!=='LD' && op!=='ST' && op!=='ADD') throw new Error(line);
        return encode(op,Number(n));
      });
      const observe=(bytes:number[],x:number)=>{
        const trace=runProgram(bytes,x);
        return question.includes('все записи')?trace.filter(f=>f.phase==='execute' && bytes[f.address]===0x31)
          .map(f=>f.memory[1]).join():trace.at(-1)?.memory[1];
      };
      expect(Array.from({length:256},(_,x)=>x).every(x=>observe(code,x)===observe(code.toSpliced(2,1),x))).toBe(answer==='Да');
    }
    if (id==='jit-charge') {
      const b=work(nums[0],nums[1],nums[3]);
      expect(answer).toBe([b.interpreted,b.compilation,b.native].join(' '));
    }
    if (id==='jit-crossing') {
      const n=Array.from({length:21},(_,i)=>work(i,nums[0],nums[2])).findIndex(b=>b.total<b.baseline);
      expect(answer).toBe(String(n));
    }
  }
});
