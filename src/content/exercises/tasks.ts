import { capstoneTasks } from './capstones';
import { architectureTasks } from './architecture';
import { virtualTasks } from './virtualization';
import { nonblockingTasks } from './nonblocking';
import { reliabilityTasks } from './reliability';
import { securityTasks } from './security';
import { diagnostics } from './diagnostics';
import { performanceTasks } from './performance';
import { asyncIo } from './async-io';
import { network } from './network';
import { ipc } from './ipc';
import { atomic } from './atomic';
import { sync } from './sync';
import { threads } from './threads';
import { io } from './io';
import { filesystems } from './filesystems';
import { allocation } from './allocation';
import { paging } from './paging';
import { processes } from './processes';
import { kernel } from './kernel';
import { execution } from './execution';
import { algorithms } from './algorithms';
import { layout } from './layout';
import { memory } from './memory';
import { processor } from './processor';
import { logic } from "./logic";

export interface Problem {
  question: string;
  answer: string;
  options?: string[];
  hints: [string, string, string];
  solution: string;
}

export interface Task {
  id: string;
  concept: string;
  kind: 'practice' | 'assessment';
  version: number;
  variants: Problem[];
}

export const tasks: Task[] = [
  {
    id: 'count-patterns', concept: 'bits', kind: 'practice', version: 1,
    variants: [3, 5, 4, 6, 2, 7].map(n => ({
      question: `Число независимых переключателей на панели — ${n}. Сколько разных настроек получится? Введите число.`,
      answer: String(2 ** n),
      hints: ['Один переключатель даёт два выбора.', 'Каждый следующий удваивает число настроек.',
        `После первых ${n - 1} получилось ${2 ** (n - 1)}. Добавьте последний переключатель.`],
      solution: `У каждой записи есть продолжения с нулём и с единицей. Получаем ${Array(n).fill('2').join(' × ')} = ${2 ** n}. Длина записи и число настроек — разные величины.`,
    })),
  },
  {
    id: 'fit-status', concept: 'bits', kind: 'assessment', version: 1,
    variants: [9, 8, 17, 7, 16, 5].map(count => {
      const width = Math.ceil(Math.log2(count));
      return {
        question: `Число возможных показаний датчика — ${count}. Какой минимум бит нужен на одно показание, если длина кода всегда одинакова?`,
        options: ['2','3','4','5','6'], answer: String(width),
        hints: ['У разных показаний должны быть разные коды.', 'Удваивайте число кодов, пока их не хватит.',
          `При длине ${width - 1} доступно только ${2 ** (width - 1)} кодов.`],
        solution: `При длине ${width - 1} кодов слишком мало. Длина ${width} даёт ${2 ** width}, этого уже достаточно. Свободных кодов останется ${2 ** width - count}.`,
      };
    }),
  },
  {
    id: 'read-places', concept: 'binary', kind: 'practice', version: 1,
    variants: ['0110','1000','0101','1111','0000','1001'].map(bits => {
      const weights = [8,4,2,1].map((w,i) => bits[i] === '1' ? w : 0);
      const answer = weights.reduce((sum,n) => sum+n);
      return {
        question: `Счётчик без знака показывает ${bits}. Запишите число десятичными цифрами без лишних нулей слева.`,
        answer: String(answer),
        hints: ['Правый разряд весит 1.', 'Двигайтесь влево, каждый раз удваивая вес.',
          `Слева два разряда уже дают ${weights[0]+weights[1]}. Остались веса 2 и 1.`],
        solution: `Учитываем только единицы. Вклады разрядов дают ${weights.join(' + ')} = ${answer}. Ноль в середине сохраняет место, его нельзя вычёркивать.`,
      };
    }),
  },
  {
    id: 'build-places', concept: 'binary', kind: 'assessment', version: 1,
    variants: [12,7,0,15,4,10].map(n => {
      const answer = n.toString(2).padStart(4,'0');
      return {
        question: `Восстановите показание прибора для числа ${n}. Введите ровно четыре бита, старший слева.`,
        answer,
        hints: ['У прибора четыре позиции, включая нули слева.', 'По очереди сравните остаток с весами 8, 4, 2 и 1.',
          `Первые две цифры — ${answer.slice(0,2)}. Остаток — ${n%4}.`],
        solution: `Запись ${answer} даёт ${answer.split('').map((d,i)=>Number(d)*2**(3-i)).join(' + ')} = ${n}. Короткая запись не заполнила бы все позиции прибора.`,
      };
    }),
  },
  {
    id:'hex-encode', concept:'bytes', kind:'practice', version:1,
    variants:[161,15,192,255,0,94].map(n => {
      const bits = n.toString(2).padStart(8,'0');
      const answer = n.toString(16).padStart(2,'0').toUpperCase();
      return {
        question:`Запишите байт ${bits} двумя шестнадцатеричными цифрами без префикса.`, answer,
        hints:['Каждая цифра соответствует четырём битам.',`Граница проходит между ${bits.slice(0,4)} и ${bits.slice(4)}.`,
          `Слева значение ${Math.floor(n/16)}, то есть цифра ${answer[0]}.`],
        solution:`Старшая группа даёт ${answer[0]}, младшая — ${answer[1]}. Сохраняем обе цифры в исходном порядке и получаем ${answer}.`,
      };
    }),
  },
  {
    id:'hex-decode',concept:'bytes',kind:'assessment',version:1,
    variants:['0B','D2','F0','03','AA','81'].map(hex => {
      const answer = parseInt(hex,16).toString(2).padStart(8,'0');
      return {
        question:`В журнале байт 0x${hex}. Введите все восемь бит без пробелов, старший слева.`,answer,
        hints:['Префикс 0x обозначает основание.', 'Каждую цифру раскройте до четырёх бит, включая нули слева.',
          `Начало записи — ${answer.slice(0,4)}.`],
        solution:`${hex[0]} превращается в ${answer.slice(0,4)}, а ${hex[1]} — в ${answer.slice(4)}. Полная запись — ${answer}. Перестановка групп в это преобразование не входит.`,
      };
    }),
  },
  {
    id:'size-bits',concept:'units',kind:'practice',version:1,
    variants:[1,3,5,8,2,7].map(n => ({
      question:`Сколько бит в ${n} KiB? Введите целое число без пробелов.`,
      answer:String(n*1024*8),
      hints:['Начните с байтов.', 'Двоичная приставка означает 1024.',
        `После перевода в байты получаем ${n*1024}. Сколько бит в каждом?`],
      solution:`${n} × 1024 = ${n*1024} байт. Умножаем ещё на 8 и получаем ${n*8192} бит. Множитель 1000 применялся бы для kB.`,
    })),
  },
  {
    id:'buffer-gap',concept:'units',kind:'assessment',version:1,
    variants:[2,5,1,7,10,3].map(n => ({
      question:`Доступно ${n} kB. Сколько дополнительных байтов потребуется, чтобы вместить ${n} KiB? Введите число.`,
      answer:String(n*24),
      hints:['Сравните величины в байтах.', 'Вычтите вместимость из требуемого объёма.',
        `Уже доступно ${n*1000} байт. Для требуемого объёма используйте множитель 1024.`],
      solution:`${n*1024} − ${n*1000} = ${n*24} байт. Исходные числа совпадают, а множители различаются на 24.`,
    })),
  },
  {
    id:'largest-index',concept:'unsigned',kind:'practice',version:1,
    variants:[5,1,7,10,6,9].map(n => ({
      question:`Ширина поля — ${n} бит. Какой наибольший номер можно хранить без знака? Введите десятичное число.`,
      answer:String(2**n-1),
      hints:['Номера начинаются с нуля.', 'Сначала вычислите число записей.',
        `Число записей — ${2**n}. Первая уже занята нулём.`],
      solution:`Включая ноль, помещается ${2**n} значений. Номер последнего — ${2**n-1}.`,
    })),
  },
  {
    id:'count-capacity',concept:'unsigned',kind:'assessment',version:1,
    variants:[64,31,255,1,128,63].map(n => {
      const width = Math.ceil(Math.log2(n+1));
      return {
        question:`Вместимость — ${n}. Какова минимальная ширина беззнакового поля для числа занятых мест от нуля до полной вместимости? Введите число бит.`,
        answer:String(width),
        hints:['Включите обе границы.', `Требуется различить ${n+1} значений.`,
          `При ширине ${width-1} число возможных записей — ${2**(width-1)}.`],
        solution:`Нужно записать и ноль, и ${n}. Минимальная ширина — ${width}, её максимум ${2**width-1}. Сократить поле на бит нельзя.`,
      };
    }),
  },
  {
    id:'signed-reading',concept:'signed',kind:'practice',version:1,
    variants:[254,128,127,255,0,193].map(n => ({
      question:`Один байт хранит температуру в дополнительном коде. Без знака вы прочли ${n}. Введите температуру целым десятичным числом, для минуса используйте знак -.`,
      answer:String(n>=128?n-256:n),
      hints:['Определите состояние старшего бита.', 'Сравните число со 128.',
        n>=128 ? 'Значение старшего бита равно 1. Измените его вес на отрицательный.' : 'Старший бит равен нулю и ничего не добавляет.'],
      solution:n>=128 ? `Меняем вес 128 на −128. Получается ${n} − 256 = ${n-256}.` : `Старший бит равен нулю. Значение остаётся равным ${n}.`,
    })),
  },
  {
    id:'signed-writing',concept:'signed',kind:'assessment',version:1,
    variants:[-6,-1,-128,-64,-100,-17].map(n => ({
      question:`Прибор записал ${n} в дополнительном коде шириной в байт. Какое десятичное число увидит беззнаковый считыватель?`,
      answer:String(n+256),
      hints:['Биты не меняются.', 'Старший вес становится положительным.', 'Разница между весами равна 128 + 128.'],
      solution:`Вместо −128 учитываем 128. Прибавляем 256 к ${n}. Получаем ${n+256}. Изменилось толкование, а не содержимое байта.`,
    })),
  },
  {
    id:'low-four',concept:'overflow',kind:'practice',version:1,
    variants:[[14,4],[12,3],[8,8],[15,15],[0,0],[7,1]].map(([a,b]) => ({
      question:`Сложите ${a} и ${b} без знака. Сохраняются только четыре младших бита. Введите четыре цифры двоичного результата.`,
      answer:((a+b)%16).toString(2).padStart(4,'0'),
      hints:['Сначала вычислите полную сумму.', 'Пятый бит имеет вес 16.',
        `Сумма — ${a+b}. ${a+b>=16?'Уберите вклад 16.':'Переноса за пределы четырёх разрядов нет.'}`],
      solution:`Полная сумма — ${a+b}. После сохранения четырёх разрядов получаем ${(a+b)%16}. В двоичном виде — ${((a+b)%16).toString(2).padStart(4,'0')}.`,
    })),
  },
  {
    id:'carry-vs-overflow',concept:'overflow',kind:'assessment',version:1,
    variants:[[6,2],[15,1],[9,9],[3,4],[8,15],[12,4]].map(([a,b]) => {
      const options = ['Ни одного','Только перенос','Только знаковое переполнение','Оба'];
      const signed = (a>=8?a-16:a)+(b>=8?b-16:b);
      const index = Number(a+b>=16) + 2*Number(signed < -8 || signed>7);
      return {
        question:`Сложите ${a.toString(2).padStart(4,'0')} и ${b.toString(2).padStart(4,'0')} в четырёх разрядах. Какие события возникнут?`,
        options,answer:options[index],
        hints:['Разберите оба прочтения отдельно.', 'Для переноса сравните беззнаковую сумму с 15.',
          `Без знака сумма равна ${a+b}. Теперь используйте вес −8 для старших разрядов.`],
        solution:`Без знака получаем ${a+b}, предел 15. Со знаком сумма равна ${signed}, границы от −8 до 7. Сопоставьте каждую сумму со своим диапазоном.`,
      };
    }),
  },
  {
    id:'select-mask',concept:'masks',kind:'practice',version:1,
    variants:[9,7,10,5,0,15].map(n => {
      const bits = n.toString(2).padStart(4,'0');
      return {
        question:`Чему равно ${bits} И 0110? Запишите четыре бита.`,
        answer:'0'+bits.slice(1,3)+'0',
        hints:['В каждой позиции И нужны две единицы.', 'Посмотрите, где в маске нули.', 'Оба крайних разряда результата равны нулю.'],
        solution:`Края маски обнуляют края слова. Средние позиции сохраняют ${bits.slice(1,3)}. Получаем 0${bits.slice(1,3)}0.`,
      };
    }),
  },
  {
    id:'set-flag',concept:'masks',kind:'assessment',version:1,
    variants:[2,0,3,1].map(i => {
      const mask = (2**i).toString(2).padStart(4,'0');
      return {
        question:`Включите флаг номер ${i} операцией ИЛИ, сохранив остальные при любом входе. Нумерация справа с нуля. Введите четыре бита маски.`,
        answer:mask,
        hints:['Включение и переключение различаются.', 'Ноль в маске ИЛИ сохраняет исходный бит.',
          `Единственная единица должна иметь вес ${2**i}.`],
        solution:`Маска ${mask} устанавливает выбранный бит независимо от входа. Другая единица могла бы испортить соседний флаг.`,
      };
    }),
  },
  {
    id:'shift-fill',concept:'shifts',kind:'practice',version:1,
    variants:['1010','0110','1000','1111','0001','1100'].map(bits => ({
      question:`Арифметически сдвиньте ${bits} вправо на один разряд. Введите четыре бита.`,
      answer:bits[0]+bits.slice(0,3),
      hints:['Отбрасывается крайний правый бит.', 'Знак при таком сдвиге сохраняется.',
        `Освободившееся слева место займёт ${bits[0]}.`],
      solution:`К первым трём цифрам ${bits.slice(0,3)} приписываем слева прежний знаковый бит ${bits[0]}. Справа одна цифра потеряна.`,
    })),
  },
  {
    id:'extract-field',concept:'shifts',kind:'assessment',version:1,
    variants:[177,28,192,103,54,248].map(n => {
      const bits = n.toString(2).padStart(8,'0');
      return {
        question:`Байт ${bits}. Извлеките позиции от 4 до 2 включительно, отсчёт справа с нуля. Введите десятичное значение без знака.`,
        answer:String((n>>2)&7),
        hints:['Нужно оставить три позиции.', 'Сначала сдвиньте вправо на две позиции с заполнением нулями.',
          `После сдвига имеем 00${bits.slice(0,6)}. Примените маску 00000111.`],
        solution:`Выровненное поле — ${bits.slice(3,6)}. Его веса 4, 2 и 1 дают ${(n>>2)&7}. Остальные позиции в значение не входят.`,
      };
    }),
  },
  {
    id:'fraction-sum',concept:'fractions',kind:'practice',version:1,
    variants:['011','110','101','001'].map(bits => ({
      question:`Сколько восьмых в дроби 0,${bits}₂? Введите целое число.`,
      answer:String(parseInt(bits,2)),
      hints:['Вес крайнего правого бита — одна восьмая.', 'Половина равна четырём восьмым, четверть — двум.',
        `Вклад первого бита в восьмых — ${Number(bits[0])*4}.`],
      solution:`Сумма в восьмых равна ${bits.split('').map((d,i)=>Number(d)*2**(2-i)).join(' + ')}. Все разряды измерены в одной единице.`,
    })),
  },
  {
    id:'fraction-end',concept:'fractions',kind:'assessment',version:1,
    variants:[[5,20,4],[1,6,6],[9,24,8],[6,15,5]].map(([p,q,d]) => ({
      question:`Можно ли записать ${p}/${q} точно конечной двоичной дробью?`,
      options:['Да','Нет'], answer:d===4 || d===8?'Да':'Нет',
      hints:['Проверьте знаменатель после сокращения.', 'Разделите числитель и знаменатель на общий делитель.',
        `После сокращения в знаменателе ${d}.`],
      solution:`Знаменатель ${d} ${d===4 || d===8?'равен степени двойки, значит точная запись конечна':'содержит нечётный множитель больше единицы, поэтому цифры будут повторяться'}.`,
    })),
  },
  {
    id:'decode-power',concept:'float',kind:'practice',version:1,
    variants:[130,127,124,1,254].map(e => ({
      question:`Код порядка E нормального binary32 равен ${e}. Введите истинный порядок десятичным целым числом. Для минуса используйте -.`,
      answer:String(e-127),
      hints:['Порядок записан со смещением.', 'К исходному порядку прибавили 127.', 'Верните исходное число вычитанием.'],
      solution:`Код входит в диапазон от 1 до 254. Вычитаем смещение. Получаем ${e} − 127 = ${e-127}.`,
    })),
  },
  {
    id:'classify-float',concept:'float',kind:'assessment',version:1,
    variants:['7F800000','80000000','00000001','7FC00000','41000000'].map((hex,i) => {
      const options = ['Бесконечность','Ноль','Субнормальное число','NaN','Нормальное число'];
      const raw = parseInt(hex,16);
      const e = (raw>>>23)&255;
      const tail = raw%2**23 ? 'ненулевая':'нулевая';
      return {
        question:`Слово binary32 записано от старшего бита к младшему как ${hex}. Каков его класс?`,
        options,answer:options[i],
        hints:['Разделите поля на 1, 8 и 23 бита.', 'Сравните код порядка с нулём и 255.',
          `Код порядка — ${e}. Осталось проверить дробную часть.`],
        solution:`Поле E равно ${e}, дробная часть ${tail}. По сочетанию этих полей получаем класс «${options[i]}». Знак сам по себе класс не определяет.`,
      };
    }),
  },
  {
    id:'small-grid',concept:'rounding',kind:'practice',version:1,
    variants:[9,11,13,15].map((n,i) => ({
      question:`Округлите ${n} до трёх значащих двоичных цифр. Выберите ближайшее значение, при равенстве — с последним битом 0. Введите десятичное целое.`,
      answer:String(i%2 ? n+1:n-1),
      hints:['В этом интервале шаг равен 2.',`Соседи — ${n-1} и ${n+1}.`,
        `Младший сохраняемый бит у меньшего соседа равен ${i%2}.`],
      solution:`Это середина. Разделив соседей на шаг 2, получаем ${(n-1)/2} и ${(n+1)/2}. Выбираем чётный номер отметки и умножаем его на 2.`,
    })),
  },
  {
    id:'small-increment',concept:'rounding',kind:'assessment',version:1,
    variants:[16777218,16777216,16777220,16777222].map(n => ({
      question:`К ${n} прибавили 1 и округлили сумму в binary32 к ближайшему, при равенстве к чётному. На сколько изменилось сохранённое число?`,
      options:['0','1','2'],answer:n%4 ? '2':'0',
      hints:['У binary32 здесь 24 значащих бита.', 'Между соседями расстояние 2.',
        `Половина исходного значения равна ${n/2}. Проверяйте чётность этого числа.`],
      solution:`Сумма посередине между ${n} и ${n+2}. У числа ${n%4?n+2:n} младший сохраняемый бит нулевой, поэтому прибавка составляет ${n%4?2:0}.`,
    })),
  },
  {
    id:'count-points',concept:'unicode',kind:'practice',version:1,
    variants:['A🚀','🚀Я!','ё','е\u0308!🚀'].map(text => {
      const points = Array.from(text,c => 'U+'+c.codePointAt(0)!.toString(16).padStart(4,'0').toUpperCase());
      return {
        question:`Сколько кодовых позиций в записи «${text}»? Её номера — ${points.join(' ')}. Введите число.`,
        answer:String(points.length),
        hints:['Каждый номер относится к одной позиции.', 'Длина номера не влияет на количество позиций.',
          'Учитывайте каждый префикс U+ отдельно.'],
        solution:`В списке номеров ${points.length} позиций. В UTF-16 для этой же записи нужно кодовых единиц — ${text.length}. Эти два счётчика решают разные задачи.`,
      };
    }),
  },
  {
    id:'count-units',concept:'unicode',kind:'assessment',version:1,
    variants:['Я🚀','🚀🚀','е\u0308','AЯ🚀','🚀A🚀'].map(text => ({
      question:`Сколько единиц UTF-16 займёт «${text}»? Здесь позиций — ${Array.from(text).length}, из них выше U+FFFF — ${text.length-Array.from(text).length}. Введите число.`,
      answer:String(text.length),
      hints:['Позиции выше U+FFFF имеют особую запись.', 'На такую позицию нужны две кодовые единицы.',
        'К количеству позиций прибавьте количество пар.'],
      solution:`Каждая позиция требует одной единицы и ещё по одной для каждой пары. Итого ${Array.from(text).length} + ${text.length-Array.from(text).length} = ${text.length}. Подсчёт видимых знаков этого не показывает.`,
    })),
  },
  {
    id:'utf-size',concept:'utf8',kind:'practice',version:1,
    variants:['ЯЯ!','ABC','A🚀Я','🚀','Я!'].map(text => {
      const widths = Array.from(text,c => new TextEncoder().encode(c).length);
      return {
        question:`Сколько байтов займёт «${text}» в UTF-8 без кавычек, заголовка и разделителей? Введите число.`,
        answer:String(widths.reduce((sum,n) => sum+n)),
        hints:['Вспомните диапазоны первого байта.', 'Латинские буквы здесь входят в ASCII, а Я — нет.',
          'Я занимает два байта, ракета — четыре, восклицательный знак — один.'],
        solution:`Длины в байтах по порядку — ${widths.join(', ')}. Суммируем их, не добавляя отдельный байт на границу.`,
      };
    }),
  },
  {
    id:'utf-cut',concept:'utf8',kind:'assessment',version:1,
    variants:[1,2,3,5,6].map(limit => ({
      question:`Для строки «Я🚀!» с байтами D0 AF F0 9F 9A 80 21 лимит равен ${limit} байт. Какова длина самого длинного корректного префикса в байтах?`,
      answer:String(limit<2?0:limit<6?2:6),
      hints:['Срез может оказаться пустым.', 'Отметьте окончания полных последовательностей.',
        'После Я прошло два байта. Ещё четыре нужны, чтобы включить ракету.'],
      solution:`Возможные длины префикса — 0, 2, 6 и 7. Берём самую большую, которая не превышает ${limit}. Начало без нужных продолжений недопустимо.`,
    })),
  },
  {
    id:'message-length',concept:'formats',kind:'practice',version:1,
    variants:['D0 AF','41 42 21','F0 9F 9A 80','21'].map(body => ({
      question:`Восстановите пропущенный байт длины сообщения версии 1. Запись — 10 ?? ${body}. Введите две шестнадцатеричные цифры.`,
      answer:body.split(' ').length.toString(16).padStart(2,'0'),
      hints:['Длина не включает заголовок.', 'Каждая пара после ?? занимает один байт.',
        'Посчитайте пары, даже если несколько пар обозначают одну букву.'],
      solution:`После заголовка байтов — ${body.split(' ').length}. Записываем это число в одном байте, включая старшую нулевую группу.`,
    })),
  },
  {
    id:'message-check',concept:'formats',kind:'assessment',version:1,
    variants:[
      ['10 02 D0 21','Текст','После D0 нужен байт продолжения, 21 им не является.'],
      ['11 02 41','Длина','Должно быть два байта, а пришёл один.'],
      ['13 02 D0 AF','Резерв','В младшей группе 0011 установлен запрещённый бит 1.'],
      ['11 00','Принять','Версия верна, резерв чист. Пустое сообщение допустимо.'],
      ['21 02 41','Версия','Старшая группа указывает версию 2. До проверки длины разбор не доходит.'],
    ].map(([record,answer,solution]) => ({
      question:`Сообщение целиком — ${record}. Выберите первую причину отказа или «Принять», если запись допустима.`,
      answer,options:['Версия','Резерв','Длина','Текст','Принять'],solution,
      hints:['Проверяйте поля слева направо.', 'Первый байт должен быть 10 или 11 в шестнадцатеричной записи.',
        'Если заголовок допустим, сравните длину с фактической и только потом проверьте UTF-8.'],
    })),
  },
  ...logic,
  ...processor,
  ...memory,
  ...layout,
  ...algorithms,
  ...execution,
  ...kernel,
  ...processes,
  ...paging,
  ...allocation,
  ...filesystems,
  ...io,
  ...threads,
  ...sync,
  ...atomic,
  ...ipc,
  ...network,
  ...asyncIo,
  ...performanceTasks,
  ...diagnostics,
  ...securityTasks,
  ...reliabilityTasks,
  ...nonblockingTasks,
  ...virtualTasks,
  ...architectureTasks,
  ...capstoneTasks,
];
