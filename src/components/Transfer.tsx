import { createSignal, Show } from 'solid-js';
import { fromJSON, type RecordData } from '../storage/profile';
import { replace, type Snapshot } from '../storage/repository';
import Backup from './Backup';

export default function Transfer(props:{state:Snapshot; known:string[]}) {
  const [preview,setPreview] = createSignal<RecordData[]>();
  const [message,setMessage] = createSignal('');
  const [reading,setReading] = createSignal(false);

  async function load(file: File) {
    setPreview(undefined);
    setMessage('');
    setReading(true);
    try {
      setPreview(fromJSON(await file.text(),props.known));
    } catch (error) {
      setMessage(error instanceof SyntaxError ? 'Файл не является корректным JSON.' :
        error instanceof Error ? error.message : 'Не удалось прочитать файл.');
    } finally { setReading(false); }
  }
  async function confirm() {
    const items = preview();
    if (!items) return;
    try {
      await replace(items);
      setMessage(items.length ? 'Данные восстановлены.' : 'Личные данные учебника удалены.');
      setPreview(undefined);
    } catch {
      setMessage('Замена отменена. Проверьте доступ к хранилищу и изменения в других вкладках.');
    }
  }
  return <section class="transfer">
    <h2 id="transfer">Перенос данных</h2>
    <p>В файле будут и личные заметки. Храните его в надёжном месте.</p>
    <Backup items={props.state.items} />
    <Show when={!props.state.warning}>
      <label>Восстановить из файла JSON
        <input type="file" accept=".json,application/json" disabled={reading() || !!props.state.pending}
          onChange={e => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (file) void load(file);
          }} />
      </label>
      <button disabled={reading() || !!props.state.pending} onClick={() => {setMessage(''); setPreview([]);}}>Сбросить прогресс</button>
      <Show when={reading()}> Читаем файл…</Show>
      <Show when={preview()}>{items =>
        <div class="exercise">
          <h3>{items().length ? 'Заменить текущие данные?' : 'Удалить все данные учебника?'}</h3>
          <p>Записей об уроках сейчас — {props.state.items.length}. После замены — {items().length}.
            Попыток в новой копии — {items().reduce((n,r) => n+r.attempts.length,0)}.
            Заметок — {items().filter(item => item.note.trim()).length}. Закладок — {items().filter(item => item.bookmark).length}.</p>
          <p>Все текущие записи будут заменены. Отменить замену без копии нельзя.</p>
          <div class="row">
            <button disabled={!!props.state.pending} onClick={() => setPreview(undefined)}>Отмена</button>
            <button disabled={!!props.state.pending} onClick={confirm}>{items().length ? 'Подтвердить замену' : 'Подтвердить удаление'}</button>
          </div>
        </div>}
      </Show>
    </Show>
    <p role="status">{message()}</p>
  </section>;
}
