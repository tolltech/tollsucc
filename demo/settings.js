// Настройки влияют на примеры в этой вкладке. Здесь нет клиентов внешних сервисов.
const health = { active: 'Подключено', paused: 'На паузе', off: 'Отключено' };
function serviceName(id) {
  return id === 'calendar' && state.calendar.source ? calendarSources[state.calendar.source] : services[id];
}
function connectionInfo(id) {
  if (id === 'calendar') return 'Только интервалы занятости';
  if (id === 'todo') return 'Входящие, Работа и Личное';
  return folders[id].filter((_,i) => state.rules[id+i].enabled).join(', ') || 'Ничего не выбрано';
}
function connections() {
  const section = (title, ids) => `<h3 class="section-title">${title}</h3><div class="box records">${ids.map(id => {
    const status = state.services[id];
    return button('connection',`${icon(id === 'calendar' ? 'calendar-days' : id,26)}
      <span class="grow"><strong>${serviceName(id)}</strong><small>${status === 'off' ? 'Нет доступа' : connectionInfo(id)}</small></span>
      <span class="badge ${status}">${health[status]}</span>${icon('chevron-right')}`, 'record',id);
  }).join('')}</div>`;
  return `<p class="lead">Выберите сервис, чтобы посмотреть доступ и управлять синхронизацией.</p>
    ${section('Сообщения', Object.keys(sources))}
    ${section('Календарь', ['calendar'])}
    ${section('Трекер задач', ['todo'])}
    <p class="footnote">Все подключения в демо вымышлены. Пауза действует только на выбранный сервис.</p>`;
}
function toggle(action, key, title, checked, text = '') {
  return button(action, `<span class="grow">${title}${text ? `<small>${text}</small>` : ''}</span><span class="switch"></span>`,
    'toggle', key, `role="switch" aria-checked="${checked}"`);
}
function connectionModal(id) {
  const status = state.services[id];
  const off = status === 'off';
  const details = {
    tg: 'Чтение выбранных диалогов. Отправка сообщений отключена.',
    mm: 'Чтение выбранных каналов и веток команды «Студия».',
    mail: 'Чтение выбранных папок без вложений. Письма остаются непрочитанными. Доступ к календарю задаётся отдельно.',
    calendar: 'Только время начала и окончания занятых интервалов. Календарь не даёт доступа к письмам.',
    todo: 'Добавление подтверждённых задач в выбранный проект.',
  };
  const choices = off || !folders[id] ? '' : `<h3>Читать в приложении</h3>
    ${folders[id].map((name,i) => toggle('subscription',id+i,name,state.rules[id+i].enabled)).join('')}
    <p>Новые подписки включаются без ИИ. Снятие выбора сбрасывает разрешения на анализ.</p>`;
  modal(serviceName(id), `<span class="badge ${status}">${health[status]}</span>
    <p>${off ? 'Подключите демонстрационный аккаунт. Логин и пароль не нужны.' : 'Илья Соколов · Демо · Последняя сверка в 09:04'}</p>
    <div class="callout">${details[id]}</div>${choices}
    ${id === 'calendar' ? button('go', 'Настроить занятость', 'text', 'calendar') : ''}
    ${folders[id] && !off ? button('source-rules', 'Правила анализа', 'text', id) : ''}`,
    (off ? '' : button('disconnect','Отключить','btn danger',id)) +
    button('service',off ? 'Подключить в демо' : status === 'active' ? 'Приостановить' : 'Возобновить','btn primary',id));
}
function disconnect(id) {
  state.services[id] = 'off';
  if (id === 'calendar') state.calendar.fresh = false;
  folders[id]?.forEach((_,i) => {
    Object.assign(state.rules[id+i], { enabled: false, provider: 0, background: false, auto: false });
  });
}
function mode(provider) {
  return provider === 0 ? 0 : provider < 3 ? 1 : 2;
}
function rules() {
  const id = state.ruleSource;
  const active = state.services[id] === 'active';
  const rows = folders[id].map((name,i) => {
    const key = id+i;
    const rule = state.rules[key];
    if (!rule.enabled) return '';
    return button('rule',`${icon(id,23)}<span class="grow"><strong>${name}</strong>
      <small>${modes[mode(rule.provider)]} · ${rule.background ? 'В фоне' : 'Вручную'} · ${rule.auto ? 'Автодобавление' : 'С проверкой'}</small>
      <small>Todoist / ${projects[rule.project]}</small></span>${icon('chevron-right')}`,'record',key);
  }).join('');
  return `<p class="lead">Настройте, как разбирать новые сообщения. Задачи на проверке сохранят свои параметры.</p>
    ${options('source-rules', sources,id)}
    <div class="box records rule-list">${active && rows ? rows :
      `<div class="empty">${active ? 'Выберите хотя бы одну подписку.' : health[state.services[id]]}
       ${button('connection', 'Настроить подключение', 'btn',id)}</div>`}</div>
    ${button('connection',icon('settings-2',17) + 'Управлять подписками','text',id)}
    <p class="footnote">Для каждого чата, канала и папки действует своё разрешение. Данные календаря не передаются модели.</p>`;
}
let pendingRule;
function ruleModal() {
  const r = pendingRule;
  const model = mode(r.provider);
  const variants = model === 1 ? { 1: providers[1], 2: providers[2] } : { 3: providers[3], 4: providers[4] };
  modal(r.name, `<div class="edit-form">
    <h3>Способ анализа</h3>${options('mode',modes,model)}
    ${model ? `<h3>Где обрабатывать сообщения</h3>${options('provider',variants,r.provider)}
      ${toggle('rule-toggle','background','Фоновый анализ',r.background,'Разбирать новые сообщения автоматически.')}
      ${toggle('rule-toggle','auto','Автодобавление',r.auto,'Только для однозначных обещаний.')}` :
      '<p>Задачи можно создать вручную. Текст сообщений остаётся в приложении.</p>'}
    <h3>Новые задачи в Todoist</h3>${options('rule-project',projects,r.project)}
    <div class="callout">${!model ? 'Ручное создание' : r.background ? 'Фоновый разбор' : 'Разбор по запросу'} → ${r.auto ? 'Автоматически' : 'После проверки'} → ${projects[r.project]}</div>
  </div>`,button('close','Отмена') + button('rule-next',model ? 'Проверить доступ' : 'Применить','btn primary'));
}
function consentText(name, rule) {
  const external = mode(rule.provider) === 2;
  return `<strong>${name} → ${providers[rule.provider]}</strong>
    <p>Модель получит текст выбранных сообщений, авторство и время, для писем также тему. Вложения и расписание исключены.</p>
    <div class="callout ${external ? 'attention' : ''}">${external ?
      'Текст выйдет за пределы устройства или компании. Возможны расходы по тарифу провайдера.' :
      'Анализ внутри устройства или компании. Автоматический переход на внешний сервис запрещён.'}</div>
    <p>${rule.background ? 'Разбор в фоне' : 'Разбор по запросу'}. ${rule.auto ? 'Ясные обещания добавляются автоматически.' : 'Каждая задача требует проверки.'}</p>
    <p>Разрешение действует до отзыва. В демо нет отправки и списаний.</p>`;
}
function calendarReady() {
  return state.services.calendar === 'active' && state.calendar.fresh;
}
function timeOf(minutes) {
  return String(Math.floor(minutes / 60)).padStart(2,'0') + ':' + String(minutes % 60).padStart(2,'0');
}
function freeSlot() {
  const c = state.calendar;
  const intervals = [[540,570], [560,600], [660,720], [780,840], [930,990]];
  let start = c.start * 60;
  for (const [from,to] of intervals) {
    if (start + c.minutes <= from) break;
    start = Math.max(start,to);
  }
  return start + c.minutes <= c.end * 60 ? timeOf(start) + ' – ' + timeOf(start + c.minutes) : 'Окон нет';
}
function calendar() {
  const c = state.calendar;
  const status = state.services.calendar;
  const ready = calendarReady();
  return `<p class="lead">Подберите свободное время на сегодня. Срок задачи останется прежним.</p>
    <div class="calendar-grid">
      <section class="box settings">
        <h3>Источник занятости</h3>${options('calendar-source',calendarSources,c.source)}
        <p>Только занятые интервалы. Названия встреч, участники и письма недоступны планировщику. Модель не видит календарь.</p>
        <h3>Начало рабочего дня</h3>${options('start',{9:'09:00',10:'10:00',11:'11:00'},c.start)}
        <h3>Конец рабочего дня</h3>${options('end',{16:'16:00',17:'17:00',18:'18:00'},c.end)}
        <h3>Длительность задачи</h3>${options('minutes',{15:'15 мин',30:'30 мин',60:'1 час',90:'1 ч 30 мин'},c.minutes)}
      </section>
      <section class="box settings">
        <div class="row"><h3>11 января</h3><span class="badge ${ready ? 'active' : 'paused'}">${ready ? 'Актуально' : status === 'active' ? 'Нет свежих данных' : health[status]}</span></div>
        <p>Самара · UTC+4 ${ready ? '· Сверено в 09:04' : ''}</p>
        <div class="result"><span>Ближайшее свободное окно</span><strong>${ready ? freeSlot() : 'Нет данных'}</strong></div>
        ${ready ? `<h3>Занято</h3><div class="busy">09:00 – 10:00 · 11:00 – 12:00<br>13:00 – 14:00 · 15:30 – 16:30</div>
          <p>Пересекающиеся встречи с 09:00 и с 09:20 объединены.</p>` :
          '<p>Подбор времени приостановлен. Задачи по-прежнему можно добавлять без времени.</p>'}
        <div class="buttons">
          ${button('verify', status !== 'active' ? 'Включить и проверить' : c.source === 2 ? 'Импортировать пример' : 'Проверить', 'btn primary')}
          ${ready ? button('expire','Устаревший снимок','btn') : ''}
        </div>
        ${status !== 'off' ? button('disconnect','Отключить и удалить снимок','text danger','calendar') : ''}
      </section>
    </div>`;
}
function about() {
  return `<section class="box settings about">${logo()}
    <p>Интерактивное демо · ${state.updated ? '0.2' : '0.1'}</p>
    <p>Проверьте, как из договорённости получается задача. Все сервисы и данные вымышлены. При перезагрузке страницы демо начинается заново.</p>
    <div class="buttons">${button('tour','Мастер настройки','btn primary')}${button('help','Как это работает')}</div>
    <hr><h3>Установка и обновления</h3>
    <p>Здесь можно примерить обновление приложения. Сайт ничего не устанавливает. Чтобы показать демо друзьям, отправьте им адрес страницы.</p>
    <div class="buttons">${button('share',icon('share-2',17)+'Поделиться tollsucc')}
      ${button('updates',icon('refresh-cw',17)+'Проверить обновления')}</div>
    <hr>${button('reset', icon('rotate-ccw',16)+'Сбросить демо','text')}</section>`;
}
function tour(step) {
  const t = state.tour;
  const name = folders[t.source][t.topic];
  const content = [
    `<h3>Источник сообщений</h3>${options('tour-source', sources, t.source)}
     <h3>Что читать</h3>${options('tour-topic',folders[t.source],t.topic)}
     <p>Пример подключения в режиме чтения. Вход в аккаунт не требуется.</p>`,
    `<h3>Анализ · ${name}</h3>${options('tour-mode',modes,mode(t.provider))}
     ${t.provider ? consentText(name,t) : '<p>Задачи создаются вручную. Модель не получает сообщения.</p>'}`,
    `<h3>Куда добавлять задачи</h3>${options('tour-project',projects,t.project)}
     <p>Todoist · Илья Соколов · Самара, UTC+4</p>
     <div class="callout">${sources[t.source]} · ${name} → ${modes[mode(t.provider)]} → Проверка → ${projects[t.project]}</div>
     <p>Мастер включит ${sources[t.source]} и Todoist в демо и применит правило к новым сообщениям выбранной подписки. Текущая очередь останется прежней.</p>`,
  ];
  modal('Настройка · ' + (step+1) + ' из 3', `<div class="edit-form">${content[step]}</div>`,
    (step ? button('tour-step','Назад','btn',step-1) : button('close','Отмена')) +
    (step === 2 ? button('tour-done','Применить в демо','btn primary') :
      button('tour-step',step === 1 && t.provider ? 'Разрешить в демо' : 'Далее','btn primary',step+1)));
}
function settingAction(action, key) {
  const c = state.calendar;
  const t = state.tour;
  switch (action) {
    case 'connection': return connectionModal(key);
    case 'subscription': {
      const rule = state.rules[key];
      rule.enabled = !rule.enabled;
      if (!rule.enabled) Object.assign(rule,{provider:0, background:false, auto:false});
      render();
      return connectionModal(key.slice(0,-1));
    }
    case 'disconnect':
      disconnect(key);
      dialog.close();
      render();
      return toast(serviceName(key) + ' · отключено');
    case 'service':
      state.services[key] = state.services[key] === 'active' ? 'paused' : 'active';
      if (key === 'calendar') c.fresh = false;
      dialog.close();
      render();
      return toast(serviceName(key) + ' · ' + health[state.services[key]]);
    case 'source-rules': state.ruleSource = key; return navigate('rules');
    case 'rule':
      pendingRule = { ...state.rules[key], key, name: folders[state.ruleSource][key.slice(-1)] };
      return ruleModal();
    case 'mode':
      pendingRule.provider = [0,1,3][key];
      if (!pendingRule.provider) Object.assign(pendingRule,{background:false,auto:false});
      return ruleModal();
    case 'provider': pendingRule.provider = Number(key); return ruleModal();
    case 'rule-project': pendingRule.project = Number(key); return ruleModal();
    case 'rule-toggle': pendingRule[key] = !pendingRule[key]; return ruleModal();
    case 'rule-back': return ruleModal();
    case 'rule-next':
      if (pendingRule.provider) return modal('Доступ к сообщениям', consentText(pendingRule.name,pendingRule),
        button('rule-back','Назад') + button('allow','Разрешить в демо','btn primary'));
      return applyRule();
    case 'allow': return applyRule();
    case 'calendar-source':
      if (c.source === Number(key)) return;
      c.source = Number(key);
      c.fresh = false;
      state.services.calendar = 'off';
      break;
    case 'start': case 'end': case 'minutes': c[action] = Number(key); break;
    case 'expire': c.fresh = false; break;
    case 'verify':
      state.services.calendar = 'active';
      c.fresh = true;
      toast('Снимок обновлён · ' + calendarSources[c.source]);
      break;
    case 'share':
      return modal('Поделиться tollsucc', `<p>Публичная ссылка на демо без данных профиля. Выделите адрес, чтобы скопировать его.</p>
        <div class="callout address">https://tolltech.github.io/tollsucc/</div>`,button('close','Готово','btn primary'));
    case 'updates':
      return state.updated ? modal('Обновлений нет','<p>Вы используете последнюю версию демо.</p>',button('close','Готово')) :
        modal('Демо · версия 0.2','<p>В этом примере обновления появился выбор длительности задачи. После обновления очередь останется на месте.</p>',
          button('close','Позже') + button('update','Обновить в демо','btn primary'));
    case 'update': state.updated = true; dialog.close(); toast('Демо обновлено до версии 0.2'); break;
    case 'tour': state.tour = initialState().tour; return tour(0);
    case 'tour-source': t.source = key; t.topic = 0; t.provider = 0; return tour(0);
    case 'tour-topic': t.topic = Number(key); t.provider = 0; return tour(0);
    case 'tour-mode': t.provider = [0,1,3][key]; return tour(1);
    case 'tour-project': t.project = Number(key); return tour(2);
    case 'tour-step': return tour(Number(key));
    case 'tour-done':
      state.services[t.source] = state.services.todo = 'active';
      state.rules[t.source+t.topic] = { enabled:true, provider:t.provider, background:false, auto:false, project:t.project };
      state.ruleSource = t.source;
      navigate('rules');
      return toast('Настройка завершена');
  }
  render();
}
function applyRule() {
  const { key, name, ...rule } = pendingRule;
  state.rules[key] = rule;
  dialog.close();
  render();
  toast('Правило применено · ' + name);
}
