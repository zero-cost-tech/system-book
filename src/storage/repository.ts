import { emptyRecord, records, type RecordData } from './profile';

export interface Snapshot {
  items: RecordData[];
  ready: boolean;
  warning: string;
  pending: number;
}
type Subscriber = (state: Snapshot) => void;

function openDatabase() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open('system-book', 1);
    request.onupgradeneeded = () => request.result.createObjectStore('lessons', {keyPath:'id'});
    request.onerror = request.onblocked = () => reject(new Error('Хранилище недоступно'));
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

// Compare inside the write transaction so a stale tab cannot overwrite newer work.
function transaction(db: IDBDatabase, before?: RecordData[], after?: RecordData[], id?: string) {
  return new Promise<RecordData[]>((resolve,reject) => {
    const tx = db.transaction('lessons', after ? 'readwrite' : 'readonly');
    const store = tx.objectStore('lessons');
    const request = store.getAll(id);
    tx.onabort = () => reject(tx.error ?? new Error('Данные изменились в другой вкладке.'));
    request.onsuccess = () => {
      if (!after) return;
      if (JSON.stringify(request.result) !== JSON.stringify(before)) {
        tx.abort();
        return;
      }
      if (!id) store.clear();
      for (const item of after) store.put(item);
    };
    tx.oncomplete = () => resolve(after ?? request.result);
  });
}

let state: Snapshot = {items:[],ready:false,warning:'',pending:0};
let connection: Promise<IDBDatabase> | undefined;
const listeners = new Set<Subscriber>();
function publish(change: Partial<Snapshot>) {
  state = {...state,...change};
  for (const notify of listeners) notify(state);
}
const unavailable = 'Сохранение недоступно. Изменения останутся только на этой странице. Скачайте данные перед выходом.';

export function subscribe(notify: Subscriber) {
  listeners.add(notify);
  notify(state);
  if (!connection) {
    connection = openDatabase();
    connection.then(db => transaction(db)).then(items => publish({items:records(items),ready:true}))
      .catch(() => publish({warning:unavailable, ready:true}));
  }
  return () => { listeners.delete(notify); };
}

// Keep rapid note edits together, but only expose answers and hints once the writes settle.
let staged: RecordData[] | undefined;

export async function edit(id: string, change: (data: RecordData) => RecordData) {
  if (!state.ready || !connection) throw new Error('Данные загружаются');
  const current = staged ?? state.items;
  const before = current.filter(item => item.id === id);
  const updated = change(before[0] ?? emptyRecord(id));
  staged = [...current.filter(item => item.id !== id), updated];
  publish({pending:state.pending+1});
  try {
    if (!state.warning) await transaction(await connection, before, [updated], id);
  } catch {
    publish({warning:unavailable});
  } finally {
    const pending = state.pending-1;
    const items = pending ? state.items : staged;
    if (!pending) staged = undefined;
    publish({pending,items});
  }
}

export async function replace(items: RecordData[]) {
  if (!state.ready || state.pending || !connection || state.warning) throw new Error('Хранилище недоступно.');
  const before = [...state.items].sort((a,b) => a.id < b.id ? -1 : 1);
  publish({pending:1});
  try {
    await transaction(await connection,before,records(items));
    publish({items});
  } finally {
    publish({pending:0});
  }
}
