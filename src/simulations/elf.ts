export interface SymbolRow {
  file:string;
  name:string;
  binding:'local'|'global';
  section:'.text'|'.data'|null;
  offset:number;
}

export function resolve(reference:SymbolRow,rows:readonly SymbolRow[]) {
  if (reference.section!==null || reference.binding!=='global') throw new Error('Нужна внешняя ссылка');
  const matches=rows.filter(row=>row.section!==null && row.binding==='global' && row.name===reference.name);
  return {matches,status:matches.length===0?'missing':matches.length===1?'resolved':'duplicate'} as const;
}

// Учебное абсолютное 8-битное поле, без привязки к формату команд M03.
export function relocate(base:number,offset:number,addend:number) {
  if (![base,offset,addend].every(Number.isInteger) || base<0 || base>255 ||
      offset<0 || offset>255 || Math.abs(addend)>255) throw new RangeError('Вне диапазона модели');
  const symbol=base+offset;
  const value=symbol+addend;
  return {symbol,value,field:value>=0 && value<=255?value:null};
}

export const fileBytes=[0x10,0x21,0x31,0x00,0x13,0x22,0x32,0x00] as const;
export const fileOffset=16;
export const virtualAddress=64;

export function loadSegment(fileSize:number,memorySize:number,entry:number) {
  if (![fileSize,memorySize,entry].every(Number.isInteger) || fileSize<0 || fileSize>fileBytes.length ||
      memorySize<0 || memorySize>8 || entry<0 || entry>255) throw new RangeError('Вне диапазона модели');
  const valid=fileSize<=memorySize;
  const cells=Array.from({length:valid?memorySize:0},(_,i)=>({
    address:virtualAddress+i,from:i<fileSize?fileOffset+i:null,value:i<fileSize?fileBytes[i]:0,
  }));
  return {valid,cells,start:cells.find(cell=>cell.address===entry)};
}
