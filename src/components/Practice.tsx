import { createMemo, createSignal, For, Show } from 'solid-js';
import type { Task } from '../content/exercises/tasks';
import { grade, problemFor } from '../learning/grade';
import { currentAttempts, review, type Attempt } from '../learning/review';

import { useProgress } from './use-progress';
import { edit } from '../storage/repository';

interface Props {
  id: string;
  tasks: Task[];
  version: number;
}

function Question(props: {task: Task; version: number; seed: number; pending: boolean; hints: number; hint: () => void; submit: (item: Attempt) => void}) {
  const [reply, setReply] = createSignal('');
  const hints = () => props.hints;
  const [result, setResult] = createSignal<Attempt>();
  const problem = createMemo(() => problemFor(props.task, result()?.seed ?? props.seed));

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (props.pending || result() || !reply().trim()) return;
    const item = { ...grade(props.task, props.seed, reply(), hints()), at: Date.now(), lessonVersion:props.version };
    setResult(item);
    props.submit(item);
  }

  return <section class="exercise">
    <h3>{props.task.kind === 'practice' ? 'Практика' : 'Проверка знаний'}</h3>
    <p id={props.task.id}>{problem().question}</p>
    <Show when={result()} fallback={
      <form onSubmit={submit}>
        <Show when={problem().options} fallback={
          <input required maxlength={128} placeholder="Ответ" aria-labelledby={props.task.id}
            value={reply()} onInput={e => setReply(e.currentTarget.value)} />
        }>{options =>
          <fieldset aria-labelledby={props.task.id} class="choices">
            <For each={options()}>{value =>
              <label><input type="radio" name={props.task.id} required value={value}
                checked={reply() === value} onChange={() => setReply(value)} />{value}</label>}
            </For>
          </fieldset>}
        </Show>
        <div aria-live="polite">
          <For each={problem().hints.slice(0,hints())}>{hint => <p class="hint">{hint}</p>}</For>
          <Show when={hints() === 4}><p>{problem().solution}</p></Show>
        </div>
        <div class="row">
          <button type="submit" class="primary" disabled={props.pending || !reply().trim()}>Проверить</button>
          <Show when={hints() < 4}>
            <button type="button" disabled={props.pending} onClick={() => props.hint()}>
              {hints() === 3 ? 'Показать решение' : `Подсказка ${hints()+1} из 3`}
            </button>
          </Show>
        </div>
      </form>
    }>{item =>
      <Show when={!props.pending} fallback={<p>Сохраняем ответ…</p>}>
      <div role="status">
        <strong class={item().correct ? 'correct' : 'mistake'}>
          {item().independent ? 'Верно, самостоятельно' : item().correct ? 'Верно с помощью' : 'Пока неверно'}
        </strong>
        <p>Ваш ответ — {item().answer}. Правильный ответ — {problem().answer}.</p>
        <p>{problem().solution}</p>
        <button onClick={() => {setReply(''); setResult(undefined);}}>Другой вариант</button>
      </div></Show>}
    </Show>
  </section>;
}

export default function Practice(props: Props) {
  const data = useProgress();
  const record = createMemo(() => data()?.items.find(item => item.id === props.id));
  const attempts = createMemo(() => currentAttempts(record()?.attempts ?? [], props));
  const status = createMemo(() => review(attempts(), Date.now(), true));
  return <div class="interactive">
    <p>Подсказки помогают разобраться. Для самостоятельного решения после подсказки возьмите другой вариант.</p>
    <Show when={data()?.ready} fallback={<p>Загружаем задания…</p>}>
    <For each={props.tasks}>{task => {
      const seed = createMemo(() => attempts().filter(item => item.task === task.id).length);
      const hints = () => record()?.help.find(h => h.task === task.id && h.version === task.version && h.seed === seed())?.hints ?? 0;
      return <Question task={task} version={props.version}
        seed={seed()} pending={!!data()?.pending} hints={hints()}
        hint={() => edit(props.id, item => ({...item, help: [...item.help.filter(h => h.task !== task.id),
          {task:task.id, seed:seed(), version:task.version, hints:hints()+1}]}))}
        submit={result => edit(props.id,item => ({...item, attempts:[...item.attempts,result],
          help:item.help.filter(h => h.task !== task.id)}))} />;
    }}
    </For>
    <Show when={!data()?.pending} fallback={<p role="status">Сохраняем результат…</p>}>
      <p role="status">{status().status} · Попыток — {attempts().length}</p>
      <Show when={data()?.warning}><p class="mistake">{data()?.warning}</p></Show>
    </Show>
    <Show when={status().due}>
      <p>Следующее повторение — {new Date(status().due).toLocaleString('ru-RU')}. <a href="/progress/">Критерии освоения</a></p>
    </Show>
    </Show>
  </div>;
}
