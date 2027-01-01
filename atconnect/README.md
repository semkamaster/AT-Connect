# AT-Connect

Оформление и обновление форка MeshCentral. Рабочий репозиторий — `semkamaster/AT-Connect`, ветка `master`. Исходники MeshCentral находятся в корне, оформление и инструменты — в `atconnect/`.

## Локальная работа

Из корня репозитория запустите `node --test atconnect/test/setup.test.js`. Изменения отправляйте в отдельную ветку и проверяйте через pull request в `master`. После слияния сервер сможет получить обновление. Для разработки используйте Node.js версии, указанной в корневом `package.json`.

Для проверки прокрутки файлового менеджера на компьютере разработчика (не на рабочем сервере) установите Playwright: `npm install --no-save --package-lock=false playwright`, затем `npx playwright install chromium webkit`. Запустите `node atconnect/test/file-manager-scroll.browser.cjs` и `ATCONNECT_BROWSER=webkit node atconnect/test/file-manager-scroll.browser.cjs`. Тест проверяет длинный список на реальной нативной мобильной разметке и не подключается к кассам.

Для существующего сервера используйте процедуру ниже. Она сохраняет `config.json` и применяет тему только к копии веб-файлов новой версии. Команда `node atconnect/scripts/setup.js --root /opt/meshcentral` меняет название и параметры агента. Для подключения существующего сервера она не нужна.

В интерфейсе AT-Connect используются собственные названия платформы, агента и ядра. Это только слой отображения: идентификаторы протокола, имена файлов и служб, команды, необработанные журналы и сведения об исходном проекте/лицензии остаются без изменений. Названия сторонних инструментов и форматов сохраняются там, где они нужны для совместимости.

## Новогодняя тема

Тема автоматически включается с 20 декабря по 14 января по местной дате браузера. В меню профиля её можно отключить и снова включить. Настройка действует только в этом браузере и текущем сезоне; начиная с 15 января возвращается обычное оформление. Тема не меняет параметры сервера, права и управление устройствами.

## Ubuntu

Схема использует `/opt/atconnect/repo` для Git, `/opt/atconnect/releases` для версий и `/opt/atconnect/current` для активной версии. Данные остаются в `/opt/meshcentral`. Скрипт рассчитан на systemd, Bash, Git, tar, flock и доступные в PATH Node.js и npm. Сервис обновления запускается от root. Серверу нужен доступ к GitHub и реестру npm.

### Первичная настройка

1. Сделайте полную резервную копию `/opt/meshcentral` и внешней БД, если она используется. Проверьте `systemctl cat atconnect` или `systemctl cat meshcentral`, владельцев файлов, параметры запуска и пути к Node.js. Если конфигурация задаёт собственные `datapath` или `filespath`, проверьте доступность этих путей из новой версии.
2. После публикации изменений в `master` клонируйте репозиторий и установите скрипт. Команды ниже выполняются в root shell.

```bash
mkdir -p /opt/atconnect
git clone --branch master https://github.com/semkamaster/AT-Connect.git /opt/atconnect/repo
install -m 755 /opt/atconnect/repo/atconnect/deploy/deploy.sh /usr/local/sbin/atconnect-deploy
/usr/local/sbin/atconnect-deploy prepare
sha=$(git -C /opt/atconnect/repo rev-parse origin/master)
ln -s "/opt/atconnect/releases/$sha" /opt/atconnect/current
```

3. Остановите действующий сервис. Настройте сервис `atconnect` на запуск `/opt/atconnect/current/meshcentral/meshcentral.js` через установленный Node.js. Сохраните параметры запуска, пользователя, окружение и права существующей службы. Для systemd можно использовать drop-in с очисткой `ExecStart=` и новой командой `ExecStart=`. Если служба называется `meshcentral`, сначала подготовьте службу `atconnect` с теми же параметрами и отключите старую, чтобы избежать одновременного запуска. Проверьте вход и удалённый рабочий стол. Файлы данных и конфигурацию не заменяйте.
4. Установите таймер после проверки работы сервиса.

```bash
install -m 644 /opt/atconnect/repo/atconnect/deploy/atconnect-update.service /etc/systemd/system/
install -m 644 /opt/atconnect/repo/atconnect/deploy/atconnect-update.timer /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now atconnect-update.timer
```

Перед включением таймера ограничьте прямую запись в `master` и проверяйте изменения через pull request. Обновление выполняет установку зависимостей от root, поэтому доступ к изменению этой ветки должен быть только у доверенных участников.

### Обновления и восстановление

Таймер проверяет `master` каждые 15 минут. Скрипт собирает новую версию отдельно, останавливает сервис, архивирует `meshcentral-data`, переключает версию и запускает сервис. При неудачном запуске он возвращает предыдущую версию. Проверяется состояние systemd спустя 5 секунд. Проверку интерфейса и совместимости БД выполняйте отдельно.

Журнал доступен через `journalctl -u atconnect-update.service` и `journalctl -u atconnect`. Архивы находятся в `/opt/atconnect/backups`. Откат кода не восстанавливает БД. При миграциях схемы остановите сервис и восстановите данные из резервной копии по процедуре вашей БД. Для внешней БД настройте отдельное резервное копирование до включения таймера. Файлы пользователей и записи остаются в существующих каталогах и в архив данных не входят.

Обновления самого скрипта и unit-файлов устанавливаются вручную после проверки. Для отключения автоматического обновления выполните `systemctl disable --now atconnect-update.timer`.

## Перенос дистрибутивов на устройство

1. В «Моих файлах» создайте папку для дистрибутивов и загрузите туда нужные версии. Можно использовать и серверную папку группы устройств, если у учётной записи есть соответствующие права.
2. Откройте файловый менеджер нужной кассы, установите соединение через агент (не SFTP) и перейдите в каталог назначения.
3. Нажмите «Из хранилища сервера», выберите один файл и отправьте его. По умолчанию существующий файл не заменяется; для замены есть отдельный флажок.

Сервер передаёт агенту одноразовый краткоживущий закрытый токен, а агент скачивает файл напрямую по HTTPS с проверкой сертификата. Публичный раздел или доступ по общедоступной ссылке не нужны. Права на источник и устройство проверяются при отправке запроса и при скачивании. Для устройств, где требуется уведомление или согласие пользователя на передачу файлов, используется обычная интерактивная загрузка; закрытая прямая загрузка таких политик не обходит.

Ответ «Запрос отправлен» означает только передачу команды агенту, не подтверждение записи файла. После скачивания обновите список файлов на кассе и проверьте размер. Установка ПО автоматически не запускается. Прерванную загрузку нужно проверить перед повторной отправкой.

### Management panels

The **Мои файлы** page distinguishes personal and device-group server storage, preserves the native file tree and permission-aware actions, and shows clickable breadcrumbs, selection counts, and a scrollable list. **Мой сервер** shows native resource charts and grouped server metrics above the permission-filtered maintenance actions. Both panels follow the AT-Connect palette (including the seasonal theme); no new server actions or data collection are added.

Optional browser regression against the original template and CSS (fixture file tree and server statistics):

```sh
npm install --no-save --ignore-scripts playwright
npx playwright install chromium webkit
node atconnect/test/management-panels.browser.cjs
ATCONNECT_BROWSER=webkit node atconnect/test/management-panels.browser.cjs
```

**Мои пользователи** and **Мои события** restyle native account permissions, selection, audit filters, event details and export. The profile control uses one responsive layout across tabs, including long usernames, notifications and session-timeout warnings. Browser regression with actual markup/renderers and fixture data: `node atconnect/test/users-events.browser.cjs` or `ATCONNECT_BROWSER=webkit node atconnect/test/users-events.browser.cjs`.

**Моя учётная запись** uses the same responsive palette, with a compact profile, native security indicators, account actions, token list and device-group cards. The original visibility and action handlers are retained. Optional fixture browser regression: `node atconnect/test/account-panel.browser.cjs` (or `ATCONNECT_BROWSER=webkit node atconnect/test/account-panel.browser.cjs`).
