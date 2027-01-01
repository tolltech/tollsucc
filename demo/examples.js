// Все участники и сообщения вымышлены. Часы демо остановлены 11 января 2027 г.
const pages = {
  review: ['На проверке', 'inbox'],
  history: ['История', 'history'],
  models: ['Модели', 'bot'],
  connections: ['Подключения', 'plug'],
  rules: ['Правила', 'sliders-horizontal'],
  calendar: ['Занятость', 'calendar-days'],
  about: ['О приложении', 'info'],
};
const sources = { tg: 'Telegram', mm: 'Mattermost', mail: 'Почта Exchange' };
const services = { ...sources, calendar: 'Занятость Exchange', todo: 'Todoist' };
const folders = {
  tg: ['Анна Волкова', 'Артём Орлов', 'Велоклуб'],
  mm: ['# Дизайн', '# Разработка', '# Общий'],
  mail: ['Входящие', 'Отправленные', 'Рассылки'],
};
const projects = ['Входящие', 'Работа', 'Личное'];
const modes = ['Без ИИ', 'Внутренняя модель', 'Внешняя модель'];
const calendarSources = ['Exchange Server', 'Календарь на Mac', 'Импорт'];
const dates = {
  0: 'Без срока', 11: 'Сегодня, 11 января', 12: 'Завтра, 12 января',
  13: 'Среда, 13 января', 14: 'Четверг, 14 января', 15: 'Пятница, 15 января',
};

const examples = [
  {
    id: 'draft', source: 'tg', topic: 0, who: 'Анна Волкова', initials: 'АВ',
    title: 'Прислать черновик', alternative: 'Отправить черновик Анне', day: 14,
    reason: 'Вы согласились перенести срок с пятницы на четверг.',
    messages: [
      ['09:00', 'Пришлёшь черновик?'],
      ['09:01', 'Да, к пятнице', true],
      ['09:02', 'Лучше к четвергу'],
      ['09:03', 'Ок', true],
    ],
  },
  {
    id: 'design', source: 'mm', topic: 0, who: 'Кирилл Белов', initials: 'КБ',
    title: 'Проверить макеты лендинга', alternative: 'Дать Кириллу отзыв по макетам', day: 11,
    reason: 'Вы обещали посмотреть макеты сегодня. Точного времени в переписке нет.',
    messages: [
      ['08:45', 'Обновил макеты для лендинга. Кто сможет проверить?'],
      ['08:51', 'Я посмотрю сегодня и напишу, что стоит поправить.', true],
    ],
  },
  {
    id: 'invoice', source: 'mail', topic: 0, who: 'Мария Леонова', initials: 'МЛ',
    subject: 'Смета на съёмку', title: 'Согласовать смету', alternative: 'Согласовать смету на съёмку с Марией', day: 12,
    reason: 'Обещание найдено в ответе из папки «Отправленные». Срок указан в письме из «Входящих».',
    messages: [
      ['08:22', 'Доброе утро! Сможешь согласовать смету на февральскую съёмку к завтрашнему дню?'],
      ['08:36', 'Да, согласую и пришлю ответ в этой цепочке.', true],
    ],
  },
  {
    id: 'pass', source: 'tg', topic: 1, who: 'Артём Орлов', initials: 'АО',
    title: 'Заказать пропуск для Артёма', alternative: 'Оформить гостевой пропуск в офис', day: 0, unsure: true,
    reason: '«Попробую» не означает твёрдого обещания. Добавьте задачу, если возьмётесь за неё.',
    messages: [
      ['08:09', 'Буду у вас в офисе на неделе. Сможешь заказать мне пропуск?'],
      ['08:14', 'Попробую', true],
    ],
  },
  {
    id: 'release', source: 'mm', topic: 1, who: 'Егор Васин', initials: 'ЕВ',
    title: 'Подготовить список изменений', alternative: 'Собрать список изменений для релиза', day: 15,
    reason: 'Вы взяли на себя подготовку списка к пятнице.',
    messages: [
      ['08:00', 'К релизу в пятницу нужен список изменений. Кто возьмёт?'],
      ['08:02', 'Я соберу к пятнице.', true],
    ],
  },
];

function initialState() {
  const rules = {};
  for (const [source, names] of Object.entries(folders)) {
    names.forEach((name, i) => {
      rules[source + i] = {
        enabled: i < 2, provider: i < 2 ? 1 : 0, background: false, auto: false, project: 0,
      };
    });
  }
  return {
    theme: 'system', scheme: 'orange', collapsed: false,
    modelIds: [1, 2, 3, 4], modelFilter: 'all', preferred: 1,
    page: 'review', filter: 'all', sort: 'new', current: 'draft', detail: false,
    queue: examples.map(item => ({ ...item, project: 0, edited: false })),
    historyFilter: 'all',
    history: [
      { id: 'report', source: 'mm', topic: 1, title: 'Отправить отчёт за декабрь', status: 'failed',
        time: 'Вчера, 18:20', day: 11, project: 1, reason: 'Todoist был недоступен. Команда не отправлена, можно повторить.' },
      { id: 'book', source: 'tg', title: 'Забронировать переговорную', status: 'added',
        time: 'Вчера, 16:43', day: 12, project: 0, reason: 'Вы подтвердили задачу.' },
      { id: 'plan', source: 'mail', title: 'Разослать план встречи', status: 'declined',
        time: 'Вчера, 15:10', day: 0, project: 0, reason: 'Вы отклонили предложение.' },
    ],
    services: Object.fromEntries(Object.keys(services).map(id => [id, 'active'])),
    rules, ruleSource: 'tg', calendar: { source: 0, start: 9, end: 18, minutes: 30, fresh: true },
    updated: false, tour: { source: 'tg', topic: 0, project: 0, provider: 0 },
  };
}
