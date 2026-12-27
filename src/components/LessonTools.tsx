import { createMemo, Show } from 'solid-js';
import { edit } from '../storage/repository';
import { useProgress } from './use-progress';
import Backup from './Backup';

export default function LessonTools(props:{id:string}) {
  const data = useProgress(() => {
    void edit(props.id, item => ({...item,visited:Date.now(),visits:Math.min(Number.MAX_SAFE_INTEGER,item.visits+1)}));
  });
  const lesson = createMemo(() => data()?.items.find(item => item.id === props.id));
  return <div class="tools interactive">
    <Show when={lesson()} fallback={<small>Загружаем заметки…</small>}>{record => <>
      <div class="row">
        <button aria-pressed={record().bookmark ? 'true':'false'}
          onClick={() => edit(props.id, item => ({...item, bookmark:!item.bookmark}))}>
          {record().bookmark ? 'Убрать закладку' : 'В закладки'}
        </button>
        <a href="/progress/">Мой прогресс →</a>
      </div>
      <details>
        <summary>Заметка к уроку</summary>
        <textarea rows={4} maxlength={10000} aria-label="Заметка к уроку" value={record().note}
          onInput={e => {
            const note = e.currentTarget.value;
            void edit(props.id,item => ({...item,note}));
          }} />
        <small role="status">{data()?.warning ? 'Только на этой странице' : data()?.pending ? 'Сохраняем…' : 'Сохранено в браузере'}</small>
      </details>
      <Show when={data()?.warning}>
        <p role="alert">{data()?.warning}</p>
        <Backup items={data()?.items ?? []} />
      </Show>
    </>}</Show>
  </div>;
}
