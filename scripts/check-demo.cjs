// Запуск описан в README. Проверяем сайт как гость в чистом профиле Chromium.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const url = process.argv[2] || 'http://127.0.0.1:8000/';

async function check(browser) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  const requests = [];
  const page = await context.newPage();
  const second = await context.newPage();
  page.setDefaultTimeout(5000);
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
  page.on('request', r => requests.push([r.method(), r.url()]));

  async function checkLayout() {
    const overflow = await page.evaluate(() => {
      const nodes = [document.documentElement, ...document.querySelectorAll('dialog[open],.modal-content,.box,.item')];
      return nodes.filter(el => el.scrollWidth > el.clientWidth + 2).map(el => el.className || el.tagName);
    });
    assert.deepEqual(overflow, [], 'Горизонтальная прокрутка при ширине ' + page.viewportSize().width);
    assert.deepEqual(errors, []);
  }
  async function click(action, value) {
    const root = await page.locator('dialog[open]').count() ? page.locator('dialog') : page;
    const match = value === undefined ? '' : `[value="${value}"]`;
    await root.locator(`button[data-do="${action}"]${match}:visible`).first().click();
    await checkLayout();
  }
  async function expect(text, selector = 'body') {
    assert.ok((await page.locator(selector).innerText()).includes(text), 'Ожидалось «' + text + '»');
  }
  async function checkStorage(tab) {
    assert.equal(await tab.locator('input,textarea,form,[contenteditable]').count(), 0);
    const entries = await tab.evaluate(async () => [
      localStorage.length, sessionStorage.length, document.cookie, (await indexedDB.databases()).length,
      (await caches.keys()).length, (await navigator.serviceWorker.getRegistrations()).length,
    ]);
    assert.deepEqual(entries, [0, 0, '', 0, 0, 0]);
  }
  async function start() {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.title(), 'На проверке · Лисс · Демо');
    await expect('Лисс', 'aside .logo');
    assert(await page.locator('aside .logo img').evaluate(img => img.naturalWidth > 0));
    assert.equal(await page.locator('.item').count(), 5);
    assert.ok(requests.every(([method, path]) => method === 'GET' && path.startsWith(url)));
    requests.length = 0;
  }

  async function checkAppearance() {
    const root = page.locator('html');
    const panel = page.getByRole('button', { name: /панель \(Ctrl\+B\)/ });
    const open = page.getByRole('button', { name: 'Оформление' });
    const background = () => root.evaluate(el => getComputedStyle(el).backgroundColor);
    const action = () => page.locator('[data-do="add"]').evaluate(el => getComputedStyle(el).backgroundColor);
    await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
    assert.equal(await root.getAttribute('data-scheme'), 'orange');
    assert.equal(await action(), 'rgb(252, 118, 48)');
    const light = await background();
    await page.emulateMedia({ colorScheme: 'dark' });
    const dark = await background();
    assert.notEqual(dark, light);
    await open.click();
    await expect('Рыжая', '[data-do="scheme"][aria-pressed="true"]');
    let active = 'orange';
    for (const theme of ['system', 'dark', 'light']) {
      await click('theme', theme);
      assert.equal(await root.getAttribute('data-scheme'), active);
      const colorSet = new Set();
      for (const scheme of ['orange', 'mint', 'blue', 'violet']) {
        await click('scheme', scheme);
        active = scheme;
        assert.equal(await root.getAttribute('data-scheme'), scheme);
        assert.equal(await background(), theme === 'light' ? light : dark);
        colorSet.add(await action());
      }
      assert.equal(colorSet.size, 4);
    }
    assert.equal(await second.locator('html').getAttribute('data-scheme'), 'orange');
    await page.getByRole('button', { name: 'Светлая', exact: true }).focus();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    assert.equal(await root.getAttribute('data-theme'), 'system');
    await page.keyboard.press('Escape');
    assert(await open.evaluate(el => document.activeElement === el));
    await page.keyboard.press('Control+b');
    assert.equal(await panel.getAttribute('aria-expanded'), 'false');
    await click('collapse');
    assert.equal(await panel.getAttribute('aria-expanded'), 'true');
    await click('reset');
    assert.equal(await root.getAttribute('data-scheme'), 'orange');
    await click('hide');
  }

  async function checkFeedback() {
    await click('feedback');
    const mail = page.getByRole('link', { name: 'Написать письмо' });
    // Проверяем переход, не открывая реальное почтовое приложение.
    const href = await mail.evaluate(el => {
      let destination;
      el.addEventListener('click', event => {
        event.preventDefault();
        destination = el.href;
      }, { once: true });
      el.click();
      return destination;
    });
    const target = new URL(href);
    assert.equal(target.protocol, 'mailto:');
    assert.equal(target.pathname, 'alexandrovpe@gmail.com');
    assert.deepEqual([...target.searchParams], [['subject', 'Отзыв о приложении «Лисс»']]);
    await click('close');
  }

  async function checkModels() {
    await click('go', 'connections');
    await click('connection', 'mail');
    await click('subscription', 'mail2');
    await click('source-rules', 'mail');
    const before = await page.locator('.rule-list').innerText();
    assert(before.includes('Без ИИ'));
    await click('go', 'models');
    const rows = page.locator('.catalog .model-row');
    assert.equal(await rows.count(), 4);
    await click('model-filter', 1);
    assert.equal(await rows.count(), 2);
    await expect('Внутренняя', '.model-rows');
    await click('model-filter', 2);
    await expect('Внешняя', '.model-rows');
    await click('model-filter', 'all');
    await click('model-add');
    await click('model-preview', 6);
    await expect('В облаке OpenAI', 'dialog');
    await click('model-confirm', 6);
    assert.equal(await rows.count(), 5);
    await click('model-info', 6);
    await click('model-prefer', 6);
    await expect('По умолчанию', '[data-do="model-info"][value="6"]');
    await click('go', 'rules');
    assert.equal(await page.locator('.rule-list').innerText(), before);
    await click('rule', 'mail2');
    await click('mode', 2);
    await expect('Быстрый разбор', '[data-do="provider"][aria-pressed="true"]');
    await expect('пределы устройства', 'dialog');
    await click('provider', 3);
    assert.equal(await page.locator('dialog [value="background"]').count(), 0);
    await click('rule-next');
    await click('close');
    assert.equal(await page.locator('.rule-list').innerText(), before);
    await click('help');
    await click('tour');
    await click('tour-step', 1);
    await expect('Без ИИ', '[data-do="tour-mode"][aria-pressed="true"]');
    await click('tour-mode', 2);
    await expect('Быстрый разбор', '[data-do="tour-provider"][aria-pressed="true"]');
    await click('tour-provider', 4);
    await expect('пределы устройства', 'dialog');
    await click('close');
    await click('reset');
    await click('hide');
  }

  await start();
  await second.goto(url);
  await checkAppearance();
  await checkFeedback();
  await checkModels();
  await expect('Четверг, 14 января');
  await click('thread');
  await click('close');
  await click('edit');
  await click('title', 1);
  await click('day', 12);
  await click('project', 1);
  await click('apply');
  await expect('Отправить черновик Анне');
  await click('add');
  await expect('Добавлено в демо Todoist');
  assert.equal(await second.locator('.item').count(), 5);
  assert.equal(await page.locator('.item').count(), 4);
  await click('go', 'history');
  await click('history-filter', 'added');
  await click('record', 'draft');
  await expect('Работа', 'dialog');
  await expect('Завтра', 'dialog');
  await click('undo', 'draft');
  await click('decline');
  await click('undo');
  await click('reset');
  await click('hide');
  await click('sort');
  await click('sort-by', 'due');
  await expect('Проверить макеты', '.item:first-child');
  await click('filter', 'mm');
  await click('select', 'release');
  await click('filter', 'mail');
  await expect('Смета на съёмку');
  await click('decline');
  await click('filter', 'all');
  await click('select', 'pass');
  await expect('твёрдого обещания');

  // Приостановка источника блокирует повтор. Пауза Todoist блокирует добавление.
  await click('go', 'connections');
  await click('connection', 'mm');
  await click('service', 'mm');
  await click('go', 'history');
  await click('record', 'report');
  await expect('Возобновите подключение «Mattermost»', 'dialog');
  await click('go', 'connections');
  await click('connection', 'mm');
  await click('service', 'mm');
  await click('go', 'history');
  await click('record', 'report');
  await click('retry');
  await click('record', 'report');
  await expect('Повторная отправка прошла успешно.', 'dialog');
  await click('close');
  await click('go', 'connections');
  await click('connection', 'todo');
  await click('service', 'todo');
  await click('go', 'review');
  await expect('Отправка недоступна');
  await click('go', 'connections');
  await click('connection', 'todo');
  await click('service', 'todo');

  // Отзыв почты оставляет календарь доступным.
  await click('connection', 'mail');
  await click('subscription', 'mail2');
  await click('source-rules', 'mail');
  await click('rule', 'mail2');
  await click('mode', 2);
  await click('provider', 4);
  await click('rule-toggle', 'auto');
  await click('rule-toggle', 'background');
  await click('rule-project', 1);
  await click('rule-next');
  await expect('пределы устройства', 'dialog');
  await click('rule-back');
  await click('rule-next');
  await click('allow');
  await expect('Внешняя модель · В фоне · Автодобавление');
  await click('rule', 'mail2');
  await click('mode', 0);
  await click('rule-next');
  await expect('Без ИИ');
  await click('connection', 'mail');
  await click('disconnect', 'mail');
  await expect('Отключено');
  await click('go', 'calendar');
  await expect('10:00 – 10:30');
  await click('minutes', 90);
  await expect('14:00 – 15:30');
  await click('start', 11);
  await click('end', 16);
  await click('expire');
  await expect('Нет данных');
  await click('verify');
  await click('calendar-source', 2);
  await click('verify');
  await click('minutes', 30);
  await expect('12:00 – 12:30');
  await click('disconnect', 'calendar');
  await click('go', 'about');
  await expect('Поделиться ссылкой', '[data-do="share"]');
  await click('share');
  await expect('https://tolltech.github.io/tollsucc/', 'dialog .address');
  await click('close');
  await click('updates');
  await click('update');
  await click('updates');
  await expect('Обновлений нет');
  await click('close');
  await click('help');
  await click('tour');
  await click('tour-source', 'mail');
  await click('tour-topic', 1);
  await click('tour-step', 1);
  await click('tour-mode', 1);
  await click('tour-step', 2);
  await click('tour-project', 2);
  await click('tour-done');
  await expect('Внутренняя модель');
  await expect('Личное');
  await click('go', 'review');
  await click('reset');
  for (let i = 0; i < 5; i++) await click('add');
  await expect('Всё проверено');
  await click('appearance');
  await click('theme', 'light');
  await click('scheme', 'blue');
  await click('close');
  await checkStorage(page);
  await checkStorage(second);
  assert.deepEqual(requests, []);

  await page.reload();
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'system');
  assert.equal(await page.locator('html').getAttribute('data-scheme'), 'orange');
  assert.equal(await page.locator('.item').count(), 5);
  requests.length = 0;
  for (const width of [1440, 1280, 1171, 1101, 1050, 821, 820, 736, 621, 431, 390, 360, 320, 375]) {
    await page.setViewportSize({ width, height: 760 });
    await checkLayout();
  }
  await click('select', 'draft');
  await click('back');
  await click('select', 'invoice');
  await click('edit');
  await click('day', 15);
  await click('apply');
  await click('add');
  await click('hide');
  await click('appearance');
  await click('scheme', 'violet');
  await click('close');
  await click('menu');
  await checkFeedback();
  for (const section of ['history', 'connections', 'models', 'rules', 'calendar', 'about', 'review']) {
    await click('menu');
    await click('go', section);
    if (section === 'models') {
      await click('model-info', 1);
      await click('close');
    }
    if (section === 'rules') {
      await click('source-rules', 'mm');
      await click('rule', 'mm0');
      await click('mode', 2);
      await click('rule-toggle', 'auto');
      await click('rule-next');
      await click('allow');
      await click('hide');
    }
    if (section === 'calendar') {
      await click('expire');
      await click('verify');
      await click('hide');
    }
  }
  await click('menu');
  await click('reset');
  await click('hide');
  assert.equal(await page.locator('.item').count(), 5);
  await checkStorage(page);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  console.log('OK', url, '· переходы, сброс, изоляция вкладок, сеть и хранилища');
}

(async () => {
  const browser = await chromium.launch();
  try {
    await check(browser);
  } finally {
    await browser.close();
  }
})().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
