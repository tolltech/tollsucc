const app = document.querySelector('#app');
const dialog = document.querySelector('#modal');
const notice = document.querySelector('#notification');
const compact = window.matchMedia('(max-width: 820px)');
const wide = window.matchMedia('(min-width: 1101px)');
let state = initialState();
let noticeTimer;
let draft;

function icon(name, size = 18) {
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}"><use href="#${name}"/></svg>`;
}
function button(action, label, cls = 'btn', value = '', attributes = '') {
  return `<button type="button" class="${cls}" data-do="${action}" value="${value}" ${attributes}>${label}</button>`;
}
function round(action, graphic, label, value = '') {
  return button(action, icon(graphic), 'round', value, `aria-label="${label}" title="${label}"`);
}
function choice(action, value, label, selected) {
  return button(action, label, 'choice', value, `aria-pressed="${selected}"`);
}
function options(action, labels, selected) {
  return `<div class="options">${Object.entries(labels).map(([v, label]) =>
    choice(action, v, label, String(selected) === v)).join('')}</div>`;
}
function modal(title, content, footer = '') {
  const changed = dialog.querySelector('#modal-title')?.textContent !== title;
  dialog.innerHTML = `<div class="modal-head"><h2 id="modal-title">${title}</h2>${round('close','x','Закрыть')}</div>
    <div class="modal-content">${content}</div>${footer ? `<div class="modal-foot">${footer}</div>` : ''}`;
  if (!dialog.open) dialog.showModal();
  else if (changed) {
    dialog.scrollTop = 0;
    dialog.querySelector('[data-do="close"]').focus({ preventScroll: true });
  }
}
function toast(message, action, label, value = '') {
  clearTimeout(noticeTimer);
  notice.innerHTML = `<div class="toast">${icon('circle-check',20)} <span>${message}</span>
    ${action ? button(action, label, 'text', value) : ''}${round('hide','x','Скрыть')}</div>`;
  noticeTimer = setTimeout(() => notice.replaceChildren(), 6000);
}
function navigate(page) {
  state.page = page;
  state.detail = false;
  dialog.close();
  notice.replaceChildren();
  render();
  window.scrollTo(0, 0);
}
function logo() {
  return '<span class="logo"><img src="assets/logo.svg" alt="" width="38" height="38">Лисс</span>';
}
function navigation() {
  function nav(key) {
    const [label, glyph] = pages[key];
    return button('go', `${icon(glyph,20)}<span>${label}</span>${key === 'review' ? `<b>${state.queue.length}</b>` : ''}`,
      'nav-item', key, `aria-label="${label}" title="${label}" ${state.page === key ? 'aria-current="page"' : ''}`);
  }
  return `<nav aria-label="Основное меню">${nav('review')}${nav('history')}
    ${button('feedback',icon('messages-square',20)+'<span>Обратная связь</span>', 'nav-item','','aria-label="Обратная связь" title="Обратная связь"')}
    <div class="nav-divider"></div>${nav('models')}${nav('connections')}${nav('rules')}${nav('calendar')}</nav>
    <div class="nav-bottom">
      <section class="demo-card">
        <img src="assets/flight.svg" alt="" width="196" height="78">
        <strong>Демо-режим</strong>
        <p>Данные вымышлены. Изменения не сохраняются.</p>
        ${button('reset', icon('rotate-ccw',16) + '<span>Сбросить демо</span>','text','','title="Сбросить демо" aria-label="Сбросить демо"')}
      </section>
      ${nav('about')}
    </div>`;
}
function header() {
  return `<header><h1>${pages[state.page][0]}</h1>
    <div class="header-right">
      <span class="ai compact-demo">Демо</span>
      <span class="today">${icon('calendar-days',17)}Пн, 11 января</span>
      ${button('appearance',icon('palette',18)+'<span>Оформление</span>','btn help','','aria-label="Оформление" title="Оформление"')}
      ${button('help',icon('circle-help',18) + '<span>Как это работает</span>','btn help','','aria-label="Как это работает"')}
    </div></header>`;
}
function syncPanel() {
  app.classList.toggle('collapsed',state.collapsed);
  const control = app.querySelector('[data-do="collapse"]');
  control.setAttribute('aria-expanded',String(!state.collapsed));
  const label = (state.collapsed ? 'Развернуть' : 'Свернуть') + ' панель (Ctrl+B)';
  control.title = label;
  control.setAttribute('aria-label',label);
  control.innerHTML = icon(state.collapsed ? 'panel-left-open' : 'panel-left-close');
}
function setAppearance() {
  document.documentElement.dataset.theme = state.theme;
  document.documentElement.dataset.scheme = state.scheme;
}
function appearance() {
  const group = (key, title, labels) => `<h3>${title}</h3>
    <div class="switcher" role="group" aria-label="${title}">
      ${Object.entries(labels).map(([v,label]) => {
        const selected = state[key] === v;
        const mark = key === 'theme' ? icon({light:'sun',system:'monitor',dark:'moon'}[v],20) :
          `<span class="swatch ${v}">${selected ? icon('check',15) : ''}</span>`;
        return button(key,mark + label,'choice',v,`aria-pressed="${selected}" tabindex="${selected ? 0 : -1}"`);
      }).join('')}
    </div>`;
  modal('Оформление',`
    ${group('theme','Тема',{light:'Светлая',system:'Системная',dark:'Тёмная'})}
    ${group('scheme','Цветовая схема',{orange:'Рыжая',mint:'Мятная',blue:'Синяя',violet:'Фиолетовая'})}
    <p>Системная тема следует настройкам устройства. В демо выбор действует до перезагрузки страницы.</p>`,
    button('close','Готово','btn primary'));
}
function feedback() {
  const email = 'alexandrovpe@gmail.com';
  modal('Обратная связь',`
    <p>Расскажите, чего вам не хватило в приложении «Лисс» или с какой проблемой вы столкнулись.</p>
    <div class="address callout">${email}</div>
    <p>Откроется почтовое приложение с адресом и темой. Переписка, задачи и настройки не прикладываются. Вы сами пишете и отправляете письмо.</p>`,
    button('close','Закрыть') + `<a class="btn primary" href="mailto:${email}?subject=${encodeURIComponent('Отзыв о приложении «Лисс»')}">Написать письмо ${icon('arrow-up-right',17)}</a>`);
}
function dayLabel(day) {
  return ({ 0: 'Без срока', 11: 'Сегодня', 12: 'Завтра' })[day] || day + ' января';
}
function sourceName(item) {
  return item.source === 'mm' ? folders.mm[item.topic] : item.who;
}
function visibleItems() {
  const items = state.queue.filter(item => state.filter === 'all' || item.source === state.filter);
  if (state.sort === 'due') items.sort((a,b) => (a.day || 99) - (b.day || 99));
  if (state.sort === 'old') items.reverse();
  return items;
}
const sorting = { new: 'Сначала новые', old: 'Сначала старые', due: 'По сроку' };
function filters() {
  const labels = { all: 'Все', tg: 'Telegram', mm: 'Mattermost', mail: 'Почта' };
  return `<div class="toolbar"><div class="filters" aria-label="Источники">
    ${Object.entries(labels).map(([key,label]) => {
      const count = state.queue.filter(it => key === 'all' || it.source === key).length;
      return choice('filter', key, `${key === 'all' ? '' : icon(key,18)}${label}<span>${count}</span>`, state.filter === key);
    }).join('')}</div>
    ${button('sort', icon('arrow-down-wide-narrow',17) + '<span>' + sorting[state.sort] + '</span>' + icon('chevron-down',15),
      'sort-btn', '', `aria-label="Сортировка. ${sorting[state.sort]}"`)}</div>`;
}
function card(item) {
  const { id, source, title, day, unsure, messages } = item;
  return button('select', `<span class="item-info">${icon(source,19)}<span>${sourceName(item)}</span>
      <time>${messages.at(-1)[0]}</time></span>
    <strong>${title}</strong>
    <span class="item-foot"><span class="due day-${day}">${icon('calendar',15)}${dayLabel(day)}</span>
    ${unsure ? `<span class="unsure">${icon('circle-help',14)}Уточнить</span>` : ''}</span>`,
    'item', id, `aria-pressed="${state.current === id}"`);
}
function metadata(item) {
  return `<dl class="props">
    <div><dt>${icon('calendar',17)}Срок</dt><dd>${dates[item.day]}</dd></div>
    <div><dt>${icon('user-round',17)}Исполнитель</dt><dd>Я</dd></div>
    <div><dt>${icon('inbox',17)}Назначение</dt><dd>${icon('todo',18)}Todoist <span class="slash">/</span> ${projects[item.project]}</dd></div>
  </dl>`;
}
function conversation(item, expanded = false) {
  const { source, initials, who, messages, subject } = item;
  return `<section class="conversation">
    <div class="thread-head">
      <h3>Переписка</h3>
      ${expanded ? `<span>${who}</span>` : button('thread',icon(source,17) + '<span>' + who + '</span>' + icon('expand',14),'text thread-link',item.id,'aria-label="Открыть переписку"')}
    </div>
    ${subject ? `<p class="subject">Тема письма · ${subject}</p>` : ''}
    <div class="messages">${messages.map(([time, body, mine]) => `<div class="line ${mine ? 'mine' : ''}">
      ${mine ? '' : `<span class="avatar ${item.id}">${initials}</span>`}
      <div class="bubble">${body} <small>${time}${mine ? icon('check-check',14) : ''}</small></div>
    </div>`).join('')}</div>
  </section>`;
}
function deliveryBlock(item) {
  const { source, topic } = item;
  if (state.services[source] !== 'active') return 'Возобновите подключение «' + sources[source] + '».';
  if (!state.rules[source + topic].enabled)
    return 'Включите подписку «' + folders[source][topic] + '».';
  if (source === 'mail' && !state.rules.mail1.enabled)
    return 'Для проверки ответа нужна также папка «Отправленные».';
  return state.services.todo === 'active' ? '' : 'Возобновите подключение Todoist.';
}
function detail(item) {
  const blocked = deliveryBlock(item);
  return `<article class="detail box">
    <div class="summary">
      <div class="row"><span class="ai">${icon('sparkles',17)}${item.edited ? 'Предложение изменено' : 'Предложение ИИ'}</span>
        ${button('edit',icon('pencil',15) + 'Изменить','text edit',item.id)}</div>
      <h2>${item.title}</h2>
      ${metadata(item)}
    </div>
    ${conversation(item)}
    <div class="reason ${item.unsure ? 'attention' : ''}">${icon('info',16)}${item.reason}</div>
    ${blocked ? `<p class="warning">Отправка недоступна. ${blocked}</p>` : ''}
    <footer>
      ${button('decline',icon('x') + 'Отклонить','btn',item.id)}
      ${!blocked ? button('add',icon('check') + 'Добавить в Todoist','btn primary',item.id) :
        button('go','К подключениям','btn primary','connections')}
    </footer>
  </article>`;
}
function review() {
  const items = visibleItems();
  const current = items.find(item => item.id === state.current) || items[0];
  state.current = current?.id;
  if (!current) {
    const allDone = !state.queue.length;
    return filters() + `<div class="box empty">${icon('circle-check',42)}<h2>${allDone ? 'Всё проверено' : 'Все предложения из этого источника разобраны'}</h2>
      ${allDone ? button('go','Открыть историю','btn primary','history') : button('filter','Все источники','btn','all')}
      ${button('reset',icon('rotate-ccw') + 'Сбросить демо','text')}</div>`;
  }
  if (compact.matches && state.detail) {
    return button('back',icon('arrow-left') + 'К списку','text back') + detail(current);
  }
  return filters() + `<div class="workspace"><section class="items" aria-label="Предложения">
    ${items.map(card).join('')}</section>${compact.matches ? '' : detail(current)}</div>`;
}
function editModal() {
  const original = examples.find(item => item.id === draft.id);
  const titles = [original.title, original.alternative];
  modal('Изменить задачу', `<div class="edit-form">
    <h3>Формулировка</h3>${options('title', titles, titles.indexOf(draft.title))}
    <h3>Срок</h3>${options('day',dates,draft.day)}
    <h3>Проект Todoist</h3>${options('project',projects,draft.project)}
    <p>В демо можно выбрать один из готовых вариантов.</p></div>`,
    button('close','Отмена') + button('apply','Применить','btn primary'));
}
function decide(id, added) {
  const item = state.queue.find(it => it.id === id);
  if (!item || (added && deliveryBlock(item))) return;
  const { title, day, source, project } = item;
  state.history.unshift({ id, title, day, source, project, time: 'Сегодня, 09:05',
    status: added ? 'added' : 'declined',
    reason: added ? 'Вы подтвердили задачу.' : 'Вы отклонили предложение.' });
  state.queue = state.queue.filter(it => it.id !== id);
  state.detail = false;
  state.historyFilter = 'all';
  render();
  window.scrollTo(0,0);
  toast(added ? 'Добавлено в демо Todoist' : 'Предложение отклонено', 'undo', 'Отменить', id);
}
function undo(id) {
  const result = state.history.find(it => it.id === id);
  const example = examples.find(it => it.id === id);
  if (!result || !example) return;
  state.history = state.history.filter(it => it.id !== id);
  const { title, day, project } = result;
  state.queue.push({ ...example, title, day, project, edited: title !== example.title || day !== example.day || project !== 0 });
  const order = examples.map(it => it.id);
  state.queue.sort((a,b) => order.indexOf(a.id) - order.indexOf(b.id));
  state.current = id;
  state.filter = 'all';
  navigate('review');
}
const statuses = { added: 'Добавлено', declined: 'Отклонено', failed: 'Ошибка' };
function historyView() {
  const entries = state.history.filter(it => state.historyFilter === 'all' || it.status === state.historyFilter);
  return `<div class="toolbar">${options('history-filter', { all: 'Все', ...statuses }, state.historyFilter)}</div>
    <div class="box records">${entries.map(item => button('record',
      `${icon(item.source,23)}<span class="grow"><strong>${item.title}</strong>
        <small>${item.time} · ${item.status === 'declined' ? 'Без отправки' : 'Todoist / ' + projects[item.project]}</small></span>
        <span class="badge ${item.status}">${statuses[item.status]}</span>${icon('chevron-right')}`, 'record',item.id)).join('')
      || '<p class="empty">Событий пока нет.</p>'}</div>`;
}
function recordModal(id) {
  const item = state.history.find(it => it.id === id);
  const blocked = item.status === 'failed' && deliveryBlock(item);
  let action = '';
  if (item.status === 'failed') {
    action = !blocked
      ? button('retry','Повторить отправку','btn primary',id)
      : button('go','К подключениям','btn primary','connections');
  } else if (examples.some(it => it.id === id)) {
    action = button('undo','Вернуть на проверку','btn',id);
  }
  modal(item.status === 'added' ? 'Задача в Todoist · демо' : 'Результат проверки',
    `<span class="badge ${item.status}">${statuses[item.status]}</span><h2>${item.title}</h2>
    ${metadata(item)}<p>${item.reason} ${item.time}.</p>
    ${blocked ? `<p class="warning">${blocked}</p>` : ''}`, action || button('close','Понятно'));
}
function render() {
  const views = { review, history: historyView, connections, rules, calendar, about, models: modelList };
  setAppearance();
  document.title = pages[state.page][0] + ' · Лисс · Демо';
  app.innerHTML = `<aside><div class="row brand-row">${logo()}
      ${button('collapse','','round','','aria-keyshortcuts="Control+b"')}
      </div>${navigation()}</aside>
    <div class="mobile-head">${round('menu','menu','Открыть меню')}${logo()}
      ${button('help','Демо','ai')}</div>
    <main>${header()}${views[state.page]()}</main>`;
  syncPanel();
}
function help() {
  modal('Как работает Лисс', `<p>Лисс находит ваши обещания в переписке и предлагает задачи для Todoist.</p>
    <ol class="guide"><li><strong>Выберите предложение</strong>Сверьте задачу с сообщениями. Например, Анна попросила прислать черновик на день раньше.</li>
    <li><strong>Проверьте срок и проект</strong>Нажмите «Изменить», чтобы выбрать другой вариант.</li>
    <li><strong>Добавьте или отклоните</strong>Результат появится в «Истории». Там можно отменить решение.</li></ol>
    <div class="callout">Это интерактивное демо. Все данные вымышлены. Никаких отправок или сохранения. Обновите страницу для сброса.</div>`,
    button('tour','Пройти настройку') + button('go','К предложениям','btn primary','review'));
}
function act(action, key) {
  switch (action) {
    case 'collapse': state.collapsed = !state.collapsed; return syncPanel();
    case 'appearance': return appearance();
    case 'feedback': return feedback();
    case 'theme': case 'scheme':
      state[action] = key;
      setAppearance();
      return appearance();
    case 'menu': return modal('Меню',navigation());
    case 'go': return navigate(key);
    case 'help': return help();
    case 'close': return dialog.close();
    case 'hide': return notice.replaceChildren();
    case 'reset':
      state = initialState();
      navigate('review');
      return toast('Исходные примеры восстановлены');
    case 'select':
      state.current = key;
      state.detail = true;
      if (compact.matches) window.scrollTo(0,0);
      break;
    case 'back': state.detail = false; break;
    case 'filter': state.filter = key; state.detail = false; break;
    case 'sort': return modal('Сортировка',options('sort-by', sorting,state.sort));
    case 'sort-by': state.sort = key; dialog.close(); break;
    case 'thread': {
      const item = state.queue.find(it => it.id === key);
      return modal(sources[item.source],`<p>${sourceName(item)} · 11 января 2027</p>${conversation(item,true)}`,button('close','К предложению'));
    }
    case 'edit': draft = { ...state.queue.find(it => it.id === key) }; return editModal();
    case 'title': {
      const original = examples.find(it => it.id === draft.id);
      draft.title = key === '1' ? original.alternative : original.title;
      return editModal();
    }
    case 'day': case 'project': draft[action] = Number(key); return editModal();
    case 'apply':
      Object.assign(state.queue.find(it => it.id === draft.id),draft,{edited:true});
      dialog.close();
      break;
    case 'add': case 'decline': return decide(key,action === 'add');
    case 'history-filter': state.historyFilter = key; break;
    case 'record': return recordModal(key);
    case 'undo': return undo(key);
    case 'retry': {
      const item = state.history.find(it => it.id === key);
      if (item.status !== 'failed' || deliveryBlock(item)) return;
      Object.assign(item,{status:'added',reason:'Повторная отправка прошла успешно.', time:'Сегодня, 09:05'});
      state.historyFilter = 'all';
      dialog.close();
      toast('Добавлено в демо Todoist');
      break;
    }
    default: return action.startsWith('model-') ? modelAction(action,key) : settingAction(action,key);
  }
  render();
}

// В разметку попадают только значения из набора примеров и его готовых вариантов.
document.addEventListener('click', event => {
  const target = event.target.closest('button[data-do]');
  if (!target) return;
  const { value, dataset: { do: action } } = target;
  if (event.detail > 1 && (action === 'add' || action === 'decline')) return;
  act(action,value);
  if (!target.isConnected) {
    const scope = dialog.open ? dialog : app;
    const match = Array.from(scope.querySelectorAll('button')).find(b => b.dataset.do === action && b.value === value);
    match?.focus({ preventScroll: true });
  }
});
dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const { left, right, top, bottom } = dialog.getBoundingClientRect();
  if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) dialog.close();
});
document.addEventListener('keydown', e => {
  if (e.ctrlKey && e.code === 'KeyB' && !e.altKey && !e.metaKey && !dialog.open && wide.matches) {
    e.preventDefault();
    if (!e.repeat) act('collapse');
  }
  const switcher = e.target.closest('.switcher');
  if (switcher && ['ArrowLeft','ArrowRight','Home','End'].includes(e.key)) {
    e.preventDefault();
    const items = [...switcher.querySelectorAll('button')];
    const step = e.key === 'ArrowLeft' ? -1 : 1;
    const index = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 :
      (items.indexOf(e.target) + step + items.length) % items.length;
    items[index].focus();
  }
  if (e.key === 'Escape' && !dialog.open && compact.matches && state.detail) act('back');
});
compact.addEventListener('change',render);
render();
