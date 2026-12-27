import { createSignal, Show } from 'solid-js';
import { toJSON, type RecordData } from '../storage/profile';

export default function Backup(props:{items:RecordData[]}) {
  const [failed,setFailed] = createSignal(false);
  function download() {
    try {
      const file = new Blob([toJSON(props.items)],{type:'application/json'});
      const link = document.createElement('a');
      link.download = 'system-book.json';
      link.href = URL.createObjectURL(file);
      try { link.click(); }
      finally { setTimeout(() => URL.revokeObjectURL(link.href),1000); }
      setFailed(false);
    } catch { setFailed(true); }
  }
  return <>
    <button onClick={download}>Скачать данные</button>
    <Show when={failed()}><p role="alert">Скачать файл не удалось. Скопируйте содержимое в файл JSON.</p>
      <textarea readonly aria-label="Резервная копия" value={toJSON(props.items)} />
    </Show>
  </>;
}
