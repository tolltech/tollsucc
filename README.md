# tollsucc

**[Открыть интерактивное демо](https://tolltech.github.io/tollsucc/)**

tollsucc помогает превращать договорённости из Telegram, Mattermost и почты Exchange в задачи Todoist. Сейчас доступен кликабельный интерфейс на вымышленных примерах. Установка и аккаунты не нужны.

## Что попробовать

1. Откройте «Прислать черновик». В переписке Анна просит перенести срок с пятницы на четверг. Проверьте дату и выберите проект через «Изменить».
2. Нажмите «Добавить в Todoist». Откройте «Историю» и верните задачу на проверку. В настоящем Todoist ничего не появится.
3. В «Правилах» выберите папку почты и посмотрите, как даётся согласие на обработку сообщений. В «Подключениях» отключите почту и убедитесь, что «Занятость» по-прежнему показывает свободное время.
4. На телефоне откройте меню слева вверху. Мастер первоначальной настройки доступен в разделе «О приложении».

В демо работают только клики по готовым вариантам. Сайт не подключается к сервисам и моделям. Действия остаются в памяти вкладки до перезагрузки. Чтобы начать сначала, нажмите «Сбросить демо».

## Разработка

[План](PLAN.md) · [Спецификация](tollsucc-spec.md) · [Интерфейс и следующий этап M0](docs/superpowers/plans/2027-01-01-demo.md)

Исходники сайта находятся в [demo/](demo/). После изменений в этой папке или в [процессе публикации](.github/workflows/pages.yml) в ветке `master` GitHub Actions проверяет синтаксис JavaScript и публикует только содержимое `demo/`. Запустить публикацию вручную можно в [Actions](https://github.com/tolltech/tollsucc/actions/workflows/pages.yml).

Для локального просмотра запустите в корне репозитория и откройте [127.0.0.1:8000](http://127.0.0.1:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory demo
```

### Проверка интерфейса

Скрипт [check-demo.cjs](scripts/check-demo.cjs) проверяет основные сценарии в Chromium, работу двух вкладок, сброс, размеры экрана, отсутствие запросов при кликах и записей в хранилищах. В другом терминале из корня проекта установите Playwright во временную папку. Нужны Node.js и npm.

```sh
tools_dir=$(mktemp -d)
npm install --prefix "$tools_dir" --no-save playwright@1.66.1
export NODE_PATH="$tools_dir/node_modules"
export PLAYWRIGHT_BROWSERS_PATH="$tools_dir/browsers"
"$tools_dir/node_modules/.bin/playwright" install chromium --only-shell
node scripts/check-demo.cjs
node scripts/check-demo.cjs https://tolltech.github.io/tollsucc/
```

Шрифт [Inter](demo/assets/inter.LICENSE.txt) и значки [Lucide](demo/assets/lucide.LICENSE.txt) поставляются вместе со страницей.
