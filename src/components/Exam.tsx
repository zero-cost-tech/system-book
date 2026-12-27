import { createMemo, createSignal, For, Show } from 'solid-js';
import { problemFor } from '../learning/grade';
import { examHistory, finishExam, type ExamItem } from '../learning/exam';
import type { Attempt } from '../learning/review';
import { edit } from '../storage/repository';
import { useProgress } from './use-progress';
import Backup from './Backup';

export default function Exam(props:{id:string; items:ExamItem[]}) {
  const data = useProgress();
  const [results,setResults] = createSignal<Attempt[]>();
  const [message,setMessage] = createSignal('');
  const history = createMemo(() => examHistory(data()?.items.find(item => item.id === props.id)?.attempts ?? []));
  const seed = createMemo(() => results()?.[0].seed ?? (history().at(-1)?.seed ?? 0)+1);
  const correct = createMemo(() => results()?.filter(item => item.independent).length ?? 0);

  function submit(form: HTMLFormElement) {
    if (results()) return;
    const values = new FormData(form);
    const answers = props.items.map(({task}) => String(values.get(task.id) ?? '').trim());
    if (answers.some(answer => !answer)) {
      setMessage('Заполните все ответы. Пробелов недостаточно.');
      return;
    }
    const group = finishExam(props.items, seed(), answers, Date.now());
    setResults(group);
    setMessage('');
    void edit(props.id, item => ({...item,attempts:[...item.attempts,...group]}));
    document.getElementById('exam-start')?.focus();
  }

  return <Show when={data()?.ready && data()} fallback={<p class="interactive">Загружаем задания…</p>}>{state => <>
    <Show when={state().warning}>
      <p role="alert">{state().warning}</p>
      <Backup items={state().items}/>
    </Show>
    <div id="exam-start" tabindex="-1">
      <Show when={results()} fallback={<p class="label">Вариант {seed()}</p>}>
        <p role="status">{state().pending ? 'Сохраняем результат…' : `Верно — ${correct()} из ${props.items.length}`}</p>
        <p>Ниже приведён разбор каждого ответа. <a href="/progress/">Мой прогресс →</a></p>
        <button disabled={!!state().pending} onClick={() => setResults(undefined)}>Новый вариант</button>
      </Show>
    </div>
    <form onSubmit={event => {event.preventDefault(); submit(event.currentTarget);}}>
      <For each={props.items}>{(item,i) => {
        const problem = createMemo(() => problemFor(item.task,seed()));
        return <section class="exercise">
          <h2>{item.integration ? 'Связи между темами' : 'Задание'} {i()+1}</h2>
          <p id={item.task.id}>{problem().question}</p>
          <Show when={results()?.[i()]} fallback={
            <Show when={problem().options} fallback={
              <input required maxlength={128} name={item.task.id} aria-labelledby={item.task.id} placeholder="Ответ" />
            }>{options =>
              <fieldset class="choices" aria-labelledby={item.task.id}>
                <For each={options()}>{option =>
                  <label><input required type="radio" name={item.task.id} value={option}/>{option}</label>}
                </For>
              </fieldset>}
            </Show>
          }>{answer => <>
            <strong class={answer().correct?'correct':'mistake'}>{answer().correct?'Верно':'Ошибка'}</strong>
            <p>Ваш ответ — {answer().answer}. Правильный ответ — {problem().answer}.</p>
            <p>{problem().solution}</p>
            <a href={`/lessons/${item.lessonId}/`}>Повторить тему →</a>
          </>}</Show>
        </section>;
      }}</For>
      <Show when={!results()}>
        <p role="alert">{message()}</p>
        <button type="submit" class="primary">Проверить экзамен</button>
      </Show>
    </form>
  </>}</Show>;
}
