// Профили для демонстрации интерфейса. У них нет ключей или сетевых адресов.
const modelCatalog = {
  1: { name: 'Личная модель', initials: 'ЛМ', provider: 'Локальный сервер', location: 'На устройстве', mode: 1 },
  2: { name: 'Рабочая модель', initials: 'РМ', provider: 'Сервер компании', location: 'Внутри компании', mode: 1 },
  3: { name: 'ChatGPT', initials: 'CG', provider: 'Подписка ChatGPT', location: 'В облаке OpenAI', mode: 2, manual: true },
  4: { name: 'OpenAI API', initials: 'OA', provider: 'API OpenAI', location: 'В облаке OpenAI', mode: 2 },
  5: { name: 'Лёгкая модель', initials: 'ЛМ', provider: 'Локальный сервер', location: 'На устройстве', mode: 1 },
  6: { name: 'Быстрый разбор', initials: 'БР', provider: 'API OpenAI', location: 'В облаке OpenAI', mode: 2 },
};
const modelFilters = { all: 'Все', 1: 'Внутренние', 2: 'Внешние' };
function mode(id) {
  return id === 0 ? 0 : modelCatalog[id].mode;
}
function modelsFor(group) {
  return state.modelIds.filter(id => group === 'all' || mode(id) === Number(group));
}
function modelRow(id, action) {
  const m = modelCatalog[id];
  const badge = state.preferred === id ? '<span class="badge added">По умолчанию</span>' : '';
  return button(action, `<span class="model-icon mark-${id}">${m.initials}</span>
    <span class="grow"><span class="model-title"><strong>${m.name}</strong>${badge}</span>
    <small>${m.provider} · ${m.mode === 1 ? 'Внутренняя' : 'Внешняя'}</small></span>
    ${icon('chevron-right')}`, 'record model-row',id);
}
function availableExamples() {
  return Object.keys(modelCatalog).map(Number).filter(id => !state.modelIds.includes(id));
}
function modelList() {
  const filters = ['all',1,2].map(key => choice('model-filter',key,modelFilters[key],
    state.modelFilter === String(key))).join('');
  return `<section class="catalog">
    <div class="toolbar">
      <div class="options" role="group" aria-label="Где работает модель">${filters}</div>
      ${availableExamples().length ? button('model-add',icon('plus')+'Добавить модель','btn primary') : ''}
    </div>
    <div class="model-rows">${modelsFor(state.modelFilter).map(id => modelRow(id,'model-info')).join('')}</div>
    <p class="footnote">Модель по умолчанию предлагается при выборе подходящего режима. Доступ к сообщениям вы разрешаете отдельно для каждой подписки.</p>
    ${button('go','К правилам ' + icon('arrow-up-right',16),'text','rules')}
  </section>`;
}
function modelWarning(id) {
  const m = modelCatalog[id];
  const external = m.mode === 2;
  const message = external ? 'Текст выйдет за пределы устройства или компании.' :
    'Данные останутся внутри устройства или компании.';
  return `<div class="callout model-warning ${external ? 'attention' : ''}">
    ${icon(external ? 'shield-alert' : 'shield-check',20)}
    <div><strong>${m.location}</strong>${message}</div></div>`;
}
function modelInfo(id, adding = false) {
  const m = modelCatalog[id];
  const count = Object.values(state.rules).filter(r => r.enabled && r.provider === id).length;
  const action = adding ? button('model-confirm','Добавить в демо','btn primary',id) :
    state.preferred !== id ? button('model-prefer','Выбрать по умолчанию','btn primary',id) :
    button('go','К правилам','btn primary','rules');
  modal(m.name, `<dl class="props model-props">
    <div><dt>Провайдер</dt><dd>${m.provider}</dd></div>
    <div><dt>Тип</dt><dd>${modes[m.mode]}</dd></div>
    <div><dt>Подписок</dt><dd>${count}</dd></div></dl>
    ${modelWarning(id)}
    <p>${m.manual ? 'Личная подписка поддерживает разбор по запросу. ' : ''}
    ${adding ? 'Это готовый пример без подключения к провайдеру.' :
      'Предпочтение не изменит правила действующих подписок.'} Доступ к переписке можно дать только в правилах или мастере настройки.</p>`,
    (adding ? button('model-add','Назад') : button('close','Закрыть')) + action);
}
function modelAction(action, key) {
  const id = Number(key);
  switch (action) {
    case 'model-filter': state.modelFilter = key; return render();
    case 'model-info': return modelInfo(id);
    case 'model-add':
      return modal('Добавить модель',`<p>Выберите готовый пример. Ключи и вход в аккаунт не нужны.</p>
        <div class="model-rows">${availableExamples().map(n => modelRow(n,'model-preview')).join('')}</div>`);
    case 'model-preview': return modelInfo(id,true);
    case 'model-confirm':
      if (!availableExamples().includes(id)) return;
      state.modelIds.push(id);
      state.modelFilter = 'all';
      break;
    case 'model-prefer':
      if (!state.modelIds.includes(id)) return;
      state.preferred = id;
      break;
    default: return;
  }
  dialog.close();
  render();
  toast(modelCatalog[id].name + (action === 'model-confirm' ? ' · добавлено в демо' : ' · по умолчанию'));
}

// Выбор предпочтительной модели не назначает её подпискам и не разрешает анализ.
function selectMode(rule, value) {
  const group = Number(value);
  if (mode(rule.provider) === group) return;
  if (!group) return selectModel(rule,0);
  const matching = modelsFor(group);
  selectModel(rule, matching.includes(state.preferred) ? state.preferred : matching[0]);
}
function selectModel(rule, id) {
  rule.provider = id;
  if (!id || modelCatalog[id].manual) rule.background = false;
  if (!id) rule.auto = false;
}
function modelChoices(id, action) {
  const variants = modelsFor(mode(id)).map(n => {
    const suffix = n === state.preferred ? ' · по умолчанию' : '';
    return choice(action,n,modelCatalog[n].name + suffix,n === id);
  });
  return `<h3>Модель</h3><div class="options">${variants.join('')}</div>`;
}
