import { createMemo, createSignal, For, Show } from 'solid-js';
import { currentAttempts, review, type Attempt, type Edition } from '../learning/review';
import { examHistory } from '../learning/exam';
import { useProgress } from './use-progress';
import Transfer from './Transfer';

interface Lesson extends Edition {
  id:string;
  title:string;
  moduleTitle:string;
}
const date = (time:number) => new Date(time).toLocaleString('ru-RU');

function Answers(props:{history:Attempt[]}) {
  const [open,setOpen]=createSignal(false);
  return <details onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>Последние ответы</summary>
    <Show when={open()}>
      <For each={props.history.slice(-8).reverse()}>{a =>
        <p>{a.kind === 'assessment' ? 'Проверка' : 'Практика'} · {date(a.at)} · версия урока {a.lessonVersion}<br/>
          {a.question} Ответ — {a.answer}. {a.correct ? 'Верно' : 'Ошибка'}. Подсказок — {a.hints}.</p>}
      </For>
    </Show>
  </details>;
}

export default function Progress(props:{lessons:Lesson[]; exams:{id:string;title:string}[]}) {
  const data = useProgress();
  const items = createMemo(() => data()?.items);
  const records = createMemo(() => new Map(items()?.map(item => [item.id,item])));
  const map = createMemo(() => {
    return props.lessons.map(lesson => {
      const item = records().get(lesson.id);
      const attempts = currentAttempts(item?.attempts ?? [],lesson);
      return {...lesson, item, attempts, ...review(attempts,Date.now(),!!item?.visits)};
    });
  });
  const groups = createMemo(() => Array.from(Map.groupBy(map(),item => item.moduleTitle)));
  const due = createMemo(() => map().filter(item => item.overdue).sort((a,b) => a.due-b.due));
  const recent = createMemo(() => map().filter(l => l.item?.visited)
    .sort((a,b) => (b.item?.visited ?? 0)-(a.item?.visited ?? 0))[0]);
  const next = createMemo(() => due()[0] ?? map().find(item => !item.completed));
  return <Show when={data()?.ready && data()} fallback={<p class="interactive">Загружаем прогресс…</p>}>{state => <>
    <Show when={state().warning}><p role="alert">{state().warning}</p></Show>
    <p>Завершено уроков — {map().filter(item => item.completed).length} из {map().length} доступных.
      Освоено — {map().filter(item => item.status === 'Освоено').length}. К повторению — {due().length}.</p>
    <Show when={next()}>{lesson =>
      <a class="primary" href={`/lessons/${lesson().id}/${lesson().overdue ? '#practice' : ''}`}>
        {lesson().overdue ? 'Повторить' : 'Изучить'} · {lesson().title}
      </a>}
    </Show>
    <Show when={recent()}>{lesson =>
      <p class="recent">Последний урок · <a href={`/lessons/${lesson().id}/`}>{lesson().title}</a></p>}
    </Show>
    <details class="criteria">
      <summary>Как определяется освоение</summary>
      <p>Для завершения урока последние ответы в практике и проверке знаний должны быть верными без помощи. Для освоения нужно также верно пройти проверку знаний без подсказок в срок повторения или позже. Засчитывается не меньше 85% самостоятельных успехов среди последних восьми попыток или всех, если их меньше.</p>
      <p>Первое повторение назначаем через сутки после первой самостоятельной пары. Интервалы в сутках — 1, 3, 7, 14, 30 и далее по 60. После ошибки или решения с помощью вернитесь через сутки. Пропущенные интервалы не накапливаются. Старые версии сохраняются в истории отдельно от текущей оценки.</p>
    </details>
    <nav class="row" aria-label="Разделы прогресса">
      <a href="#exams">Экзамены</a>
      <a href="#map">Карта знаний</a>
      <a href="#transfer">Перенос данных</a>
    </nav>
    <h2 id="exams">Экзамены</h2>
    <For each={props.exams}>{subject => {
      const history = createMemo(() => examHistory(records().get(subject.id+'/exam')?.attempts ?? []));
      return <section aria-label={`Экзамен · ${subject.title}`}>
        <h3>{subject.title}</h3>
        <a href={`/exams/${subject.id}/`}>Перейти к экзамену →</a>
        <Show when={history().length} fallback={<p>Завершённых попыток пока нет.</p>}>
          <p>Последние результаты</p>
          <ol>
            <For each={history().slice(-5).reverse()}>{exam =>
              <li>{date(exam.at)} · Вариант {exam.seed} · Верно — {exam.correct} из {exam.total}</li>}
            </For>
          </ol>
        </Show>
      </section>;
    }}</For>
    <h2 id="map">Карта знаний</h2>
    <For each={groups()}>{([title,items]) =>
      <section>
        <h3>{title} · {items.filter(l => l.completed).length} из {items.length}</h3>
        <For each={items}>{lesson =>
          <div class="record">
            <div class="row"><a href={`/lessons/${lesson.id}/`}>{lesson.title}</a>
              <strong>{lesson.status}</strong>
            </div>
            <Show when={lesson.item?.bookmark}>В закладках</Show>
            <Show when={lesson.item?.note}><p class="note">{lesson.item?.note}</p></Show>
            <Show when={lesson.failedRecall}><p class="mistake">Последнее повторение потребовало помощи или закончилось ошибкой.</p></Show>
            <Show when={lesson.due}>
              <p>{lesson.overdue ? 'Срок наступил' : 'Повторение'} · {date(lesson.due)} · <a href={`/lessons/${lesson.id}/#practice`}>К заданиям</a></p>
            </Show>
            <Show when={lesson.attempts.length}>
              <small>Самостоятельно верно — {lesson.attempts.filter(a => a.independent).length} из {lesson.attempts.length}. Успешных повторений подряд — {lesson.recalls}.</small>
            </Show>
            <Show when={lesson.item?.attempts.length ? lesson.item.attempts : undefined}>
              {history => <Answers history={history()}/>}
            </Show>
          </div>}
        </For>
      </section>}
    </For>
    <Transfer state={state()} known={[...props.lessons.map(l => l.id),...props.exams.map(exam=>exam.id+'/exam')]} />
  </>}</Show>;
}
