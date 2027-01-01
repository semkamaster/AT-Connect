(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const q = id => document.getElementById(id);
  const element = (tag, className, text) => {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text != null) el.textContent = text;
    return el;
  };
  function title(id, heading, description) {
    const root = q(id), label = root?.querySelector('.fs-4');
    if (!label) return;
    label.textContent = heading;
    root.append(element('div', 'at-management-subtitle', description));
  }
  function setupStorage() {
    const panel = q('p5'), list = q('p5files'), path = q('p5currentpath'), toolbar = q('p5filehead');
    if (!panel || !list || !path || !toolbar || panel.classList.contains('at-storage-ready')) return;
    const ids = ['FolderUp','NewFolderButton','UploadButton','PasteButton','SelectAllButton','DownloadButton','CopyButton','CutButton','RenameFileButton','ViewFileButton','DeleteFileButton'];
    if (ids.some(id => !q('p5' + id))) return;
    const primary = element('div','at-storage-primary'), selection = element('div','at-storage-selection'), controls = element('details','at-storage-more');
    const summary = element('summary','', 'Действия с выбранными');
    const secondary = element('div','at-storage-secondary');
    const selectionCount = element('span','at-storage-count');
    selectionCount.setAttribute('aria-live','polite');
    controls.append(summary, secondary);
    selection.append(selectionCount, controls);
    const labels = ['← Назад','＋ Папка','↑ Загрузить','Вставить','Выбрать всё','↓ Скачать','Копировать','Вырезать','Переименовать','Редактировать','Удалить'];
    ids.forEach((id,i) => {
      const input = q('p5' + id);
      input.value = labels[i];
      input.classList.add('at-storage-action');
      if (id === 'UploadButton') input.classList.add('at-storage-upload');
      if (id === 'DeleteFileButton') input.classList.add('at-storage-danger');
      (i < 4 ? primary : secondary).append(input);
    });
    toolbar.append(primary, selection);
    const quota = q('p5rightOfButtons');
    path.parentElement.classList.add('at-storage-path');
    path.setAttribute('aria-label','Текущий путь в хранилище');
    const info = element('div','at-storage-location','');
    q('p5filesubhead').prepend(info);
    const header = element('div', 'at-storage-list-header');
    const listTitle = element('strong','', 'Хранилища');
    const totals = element('span','at-storage-count');
    header.append(listTitle, totals);
    q('p5filetable').insertBefore(header, list);
    const empty = element('div','at-storage-empty','');
    q('p5filetable').append(empty);
    title('p5title','Мои файлы','Файлы на сервере AT-Connect, а не на удалённом устройстве.');
    function refreshSelection() {
      const boxes = [...list.querySelectorAll('input[name="fc"]')];
      let n = 0;
      for (const box of boxes) {
        if (box.checked) n++;
        box.closest('.filelist')?.classList.toggle('at-storage-selected', box.checked);
      }
      const count = boxes.length;
      selectionCount.textContent = n ? 'Выбрано: ' + n + ' из ' + count : 'Ничего не выбрано';
      const label = n ? 'Снять выбор' : 'Выбрать всё';
      if (q('p5SelectAllButton').value !== label) q('p5SelectAllButton').value = label;
      summary.textContent = n ? 'Действия (' + n + ')' : 'Действия с файлами';
    }
    let previousPath;
    function refreshPath() {
      const links = [...path.querySelectorAll('a')];
      const root = links.length < 2;
      if (links[0]) links[0].textContent = 'Хранилища';
      const location = Array.isArray(window.filetreelocation) ? window.filetreelocation : [];
      const scope = window.filetree?.f?.[location[0]];
      if (scope?.t === 1 && links[1]) links[1].textContent = 'Личные файлы';
      links.forEach((link,i) => {
        if (i === links.length - 1) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
      });
      info.textContent = root ? 'Выберите хранилище' : scope?.t === 1 ? 'Личное хранилище' : 'Хранилище группы устройств';
      listTitle.textContent = root ? 'Доступные хранилища' : 'Содержимое папки';
      panel.classList.toggle('at-storage-root',root);
      quota.hidden = root;
      const currentPath = JSON.stringify(location);
      if (currentPath !== previousPath) controls.open = false;
      previousPath = currentPath;
    }
    function refreshRows() {
      const rows = [...list.querySelectorAll(':scope > .filelist')];
      let folders = 0, files = 0;
      rows.forEach(row => {
        const box = row.querySelector('input[name="fc"]');
        const icon = row.querySelector('[class^="fileIcon"]');
        if (!box || !icon) return;
        const folder = row.getAttribute('file') === '999';
        if (folder) folders++; else files++;
        if (row.classList.contains('at-storage-row')) return;
        const parts = [...row.children];
        const name = icon.parentElement;
        const date = row.querySelector('.fsize');
        const meta = parts.find(el => el !== box && el !== name && el !== date && el.tagName === 'SPAN');
        row.classList.add('at-storage-row');
        row.classList.toggle('at-storage-folder', folder);
        name.classList.add('at-storage-name');
        box.setAttribute('aria-label','Выбрать: ' + (name.title || box.value));
        if (date) date.classList.add('at-storage-date');
        if (meta) meta.classList.add('at-storage-meta');
        const personal = icon.classList.contains('fileIcon1');
        const group = icon.classList.contains('fileIcon4');
        if (personal || group) {
          row.classList.add('at-storage-scope');
          if (personal) {
            const link = name.querySelector('a');
            if (link) link.textContent = 'Личные файлы';
          }
          name.append(element('span','at-storage-kind',personal ? 'Личное хранилище' : 'Общие файлы группы устройств'));
        } else if (folder && icon.classList.contains('fileIcon2')) {
          name.append(element('span','at-storage-kind','Папка'));
        }
      });
      totals.textContent = 'Папок: ' + folders + ' · Файлов: ' + files;
      empty.hidden = rows.length > 0;
      empty.textContent = path.querySelectorAll('a').length < 2 ? 'Нет доступных хранилищ' : 'В этой папке пока нет файлов';
      refreshSelection();
    }
    // Native controls, links, checkboxes, permissions and actions remain authoritative.
    new MutationObserver(() => { refreshPath(); refreshRows(); }).observe(list,{childList:true});
    new MutationObserver(refreshPath).observe(path,{childList:true});
    new MutationObserver(refreshSelection).observe(q('p5SelectAllButton'),{attributes:true,attributeFilter:['disabled','value']});
    list.addEventListener('change',refreshSelection);
    q('p5SelectAllButton').addEventListener('click',refreshSelection);
    panel.classList.add('at-storage-ready');
    refreshPath(); refreshRows();
  }

  function setupServer() {
    const panel = q('p6'), info = q('p6info'), stats = q('serverStats'), table = q('serverStatsTable'), actions = q('p2ServerActions');
    if (!panel || !info || !stats || !table || !actions || panel.classList.contains('at-server-ready')) return;
    const nativeHeading = [...info.children].find(node => node.tagName === 'STRONG');
    if (nativeHeading) nativeHeading.remove();
    title('p6title','Мой сервер','Мониторинг ресурсов, подключений и обслуживание AT-Connect.');
    const section = element('section','at-server-section');
    section.append(element('h2','at-management-heading','Ресурсы и состояние'));
    info.insertBefore(section,actions);
    section.append(stats);
    const resources = element('div','at-server-resources');
    stats.prepend(resources);
    for (const id of ['serverCpuChartView','serverMemoryChartView']) {
      const chart = q(id);
      if (chart) resources.append(chart);
    }
    const explanation = element('div','at-server-explanation','Загрузка CPU: средняя нагрузка за 1, 5 и 15 минут (не проценты).');
    resources.after(explanation);
    // Remove only obsolete spacing nodes from the native stats container.
    for (const br of stats.querySelectorAll(':scope > br')) br.remove();
    const actionHeading = actions.querySelector('p strong');
    if (actionHeading) actionHeading.textContent = 'Обслуживание сервера';
    const actionLabels = {
      p2ServerActionsBackup: 'Скачать резервную копию',
      p2ServerActionsRestore: 'Восстановить из копии',
      p2ServerActionsGoogleBackup: 'Облачное резервирование',
      p2ServerActionsVersion: 'Проверить обновления',
      p2ServerActionsErrors: 'Журнал ошибок сервера',
      p2ServerActionsAgentIssues: 'Проблемы агентов',
      p2ServerActionsConfig: 'Конфигурация сервера'
    };
    for (const [id,label] of Object.entries(actionLabels)) {
      const row = q(id), link = row?.querySelector('a');
      if (!link) continue;
      link.textContent = label;
      row.classList.add('at-server-action');
      if (id === 'p2ServerActionsRestore') row.classList.add('at-server-sensitive');
    }
    function groupStats() {
      const wrapper = table.firstElementChild;
      if (!wrapper || wrapper.classList.contains('at-server-groups')) return;
      const groups = [];
      let group = null;
      for (const child of [...wrapper.children]) {
        if (child.classList.contains('userTableHeader')) {
          group = element('section','at-server-group');
          const heading = element('h3','',child.textContent);
          group.append(heading);
          groups.push(group);
        } else if (group && child.querySelector('.serverStateTableCell')) {
          child.classList.add('at-server-metric');
          group.append(child);
        }
      }
      // Leave unfamiliar native markup intact.
      if (!groups.length) return;
      for (const old of [...wrapper.children]) if (old.classList.contains('userTableHeader')) old.remove();
      wrapper.classList.add('at-server-groups');
      wrapper.append(...groups);
    }
    new MutationObserver(groupStats).observe(table,{childList:true});
    panel.classList.add('at-server-ready');
    groupStats();
  }
  function setupUsers() {
    const panel = q('p4'), list = q('p3users'), toolbar = q('p4toolbarActions');
    const selectAll = q('UsersSelectAllButton'), groupAction = q('UsersGroupActionButton'), create = q('UserNewAccountButton'), search = q('UserSearchInput');
    if (!panel || !list || !toolbar || !selectAll || !groupAction || !create || !search || panel.classList.contains('at-users-ready')) return;
    const nativeMore = toolbar.querySelector('.mobileActionDropdown');
    const nativeMenu = nativeMore?.querySelector('.dropdown-menu');
    if (!nativeMenu || nativeMenu.children.length !== 4) return;
    title('p4title','Мои пользователи','Учётные записи, активные сеансы и права доступа.');
    const tools = element('div','at-users-tools');
    const inputWrap = element('div','at-users-search');
    const searchLabel = element('label','','Поиск по имени или email');
    searchLabel.htmlFor = search.id;
    search.placeholder = 'Имя или email';
    // Native search listens on keyup and change. Blur after typing must not
    // rebuild the list underneath the user's first tap on a search result.
    let lastSearchValue = search.value;
    const nativeSearch = search.onkeyup || search.onchange;
    if (nativeSearch) {
      const applySearch = function (event) {
        if (search.value === lastSearchValue) return;
        lastSearchValue = search.value;
        return nativeSearch.call(search,event);
      };
      search.onkeyup = applySearch;
      search.onchange = applySearch;
      search.addEventListener('input',applySearch);
    }
    inputWrap.append(searchLabel,search);
    const actionRow = element('div','at-users-action-row');
    const more = element('details','at-users-more');
    more.append(element('summary','','Ещё действия'));
    const moreItems = element('div','at-users-more-items');
    const moreLabels = ['Рассылка','Экспорт пользователей','Создать несколько аккаунтов','Настройки списка'];
    [...nativeMenu.children].forEach((button,i) => {
      button.textContent = moreLabels[i];
      moreItems.append(button);
    });
    more.append(moreItems);
    moreItems.addEventListener('click',e => { if (e.target.closest('button') && !e.target.closest('button').disabled) more.open = false; });
    create.value = '＋ Новый пользователь';
    groupAction.value = 'Групповое действие';
    actionRow.append(create,selectAll,groupAction,more);
    const counts = element('div','at-users-counts');
    const total = element('span','at-users-count');
    const online = element('span','at-users-count at-users-count-online');
    const selected = element('span','at-users-count');
    selected.setAttribute('aria-live','polite');
    counts.append(total,online,selected);
    tools.append(inputWrap,actionRow,counts);
    toolbar.append(tools);
    function refreshSelection() {
      const boxes = [...list.querySelectorAll('input.UserCheckbox')];
      let count=0, active=0;
      for (const box of boxes) {
        if (box.checked) count++;
        const row = box.closest('tr');
        if (row?.classList.contains('at-user-online')) active++;
        row?.classList.toggle('at-user-selected',box.checked);
      }
      total.textContent = 'Показано: ' + boxes.length;
      online.textContent = 'В сети: ' + active;
      selected.textContent = 'Выбрано: ' + count;
      const label = count ? 'Снять выбор' : 'Выбрать всё';
      if (selectAll.value !== label) selectAll.value = label;
    }
    function refreshRows() {
      lastSearchValue = search.value;
      const table = list.querySelector(':scope > table');
      if (!table) { refreshSelection(); return; }
      table.classList.add('at-users-table');
      for (const row of table.querySelectorAll('tr')) {
        const header = row.querySelector('.userTableHeader');
        if (header) {
          row.classList.add('at-user-group');
          continue;
        }
        const box = row.querySelector('input.UserCheckbox');
        if (!box || row.cells.length !== 4) continue;
        row.classList.add('at-user-row');
        // The native session map determines online state; do not infer it from access time.
        let id;
        try { id = decodeURIComponent(box.value); } catch (_) { id = null; }
        const isOnline = id != null && window.wssessions != null && Object.prototype.hasOwnProperty.call(window.wssessions,id) && window.wssessions[id] != null;
        row.classList.toggle('at-user-online',isOnline);
        row.classList.toggle('at-user-self',box.disabled);
        const [identity,groups,access,role] = row.cells;
        identity.classList.add('at-user-identity');
        groups.classList.add('at-user-groups');
        access.classList.add('at-user-access');
        role.classList.add('at-user-role');
        box.setAttribute('aria-label','Выбрать учётную запись: ' + (identity.querySelector('span[style*="line-height"]')?.textContent || ''));
        if (box.disabled && !identity.querySelector('.at-user-self-tag')) {
          identity.append(element('span','at-user-self-tag','Ваш аккаунт'));
        }
        const clickable = identity.firstElementChild?.children[1];
        if (clickable) {
          clickable.classList.add('at-user-profile');
          const avatar = clickable.firstElementChild;
          const username = clickable.querySelector('span[style*="line-height"]');
          if (avatar && username && !avatar.querySelector('img')) {
            avatar.dataset.atUserInitial = Array.from(username.textContent.trim())[0]?.toLocaleUpperCase() || '·';
          }
          const inline = username?.parentElement;
          // Reuse the actual native chat/notify anchors rather than recreating handlers.
          if (inline && !inline.querySelector('.at-user-quick-actions')) {
            const actions = [...inline.children].filter(el => el !== username && el.querySelector('a[onclick]'));
            if (actions.length) {
              const quick = element('div','at-user-quick-actions');
              actions.forEach(action => {
                const link = action.querySelector('a');
                const handler = link.getAttribute('onclick') || '';
                const text = handler.includes('userChat(') ? 'Чат' : handler.includes('showUserAlertDialog(') ? 'Уведомить' : null;
                if (text) { link.setAttribute('aria-label',text); link.append(element('span','at-user-action-label',text)); }
                quick.append(action);
              });
              inline.append(quick);
            }
          }
        }
      }
      refreshSelection();
    }
    new MutationObserver(refreshRows).observe(list,{childList:true});
    new MutationObserver(refreshSelection).observe(selectAll,{attributes:true,attributeFilter:['value']});
    list.addEventListener('change',refreshSelection);
    selectAll.addEventListener('click',refreshSelection);
    panel.classList.add('at-users-ready');
    refreshRows();
  }

  function setupEvents() {
    const panel = q('p3'), list = q('p3events'), filter = q('p3filterevents'), limit = q('p3limitdropdown');
    if (!panel || !list || !filter || !limit || panel.classList.contains('at-events-ready')) return;
    const toolbar = filter.closest('td'), controls = filter.parentElement, exportLink = controls.querySelector('a[onclick*="p3showDownloadEventsDialog"]');
    if (!toolbar || !exportLink) return;
    title('p3title','Мои события','Журнал подключений, действий пользователей и устройств.');
    toolbar.classList.add('at-events-toolbar');
    controls.classList.add('at-events-controls');
    function field(input,label) {
      const wrapper = element('div','at-events-field');
      const nativeLabel = controls.querySelector('label[for="' + input.id + '"]');
      if (nativeLabel) { nativeLabel.textContent = label; wrapper.append(nativeLabel); }
      wrapper.append(input);
      return wrapper;
    }
    controls.prepend(field(filter,'Тип события'),field(limit,'Количество'));
    const commands = element('div','at-events-commands');
    const refresh = element('button','at-events-button','Обновить');
    refresh.type = 'button';
    refresh.addEventListener('click',() => { if (typeof window.refreshEvents === 'function') window.refreshEvents(); });
    exportLink.classList.add('at-events-button');
    exportLink.replaceChildren(element('span','','↓ Экспорт'));
    commands.append(refresh,exportLink);
    controls.append(commands);
    const count = element('div','at-events-count');
    const hint = element('span','','Нажмите на событие, чтобы открыть подробности');
    const amount = element('span','');
    amount.setAttribute('aria-live','polite');
    count.append(hint,amount);
    toolbar.append(count);
    function refreshRows() {
      const tables = [...list.querySelectorAll(':scope > .p3eventsTable')];
      let entries=0;
      tables.forEach(table => {
        table.classList.add('at-events-table');
        for (const row of table.querySelectorAll('tr')) {
          if (row.querySelector('.DevSt')) { row.classList.add('at-event-day'); continue; }
          if (!row.cells.length) { row.classList.add('at-event-spacer'); continue; }
          if (row.cells.length !== 3 || !row.matches('tr[onclick]')) continue;
          entries++;
          if (row.classList.contains('at-event-entry')) continue;
          row.classList.add('at-event-entry');
          row.tabIndex = 0;
          // Keep native row and all original linked content. Split only the rendered time prefix.
          const cell = row.cells[2], first = cell.firstChild;
          if (first && first.nodeType === Node.TEXT_NODE) {
            const boundary = first.data.indexOf(' - ');
            if (boundary > 0 && boundary < 32) {
              const when = element('span','at-event-time',first.data.slice(0,boundary));
              first.data = first.data.slice(boundary+3);
              const message = element('span','at-event-message');
              while (cell.firstChild) message.append(cell.firstChild);
              cell.append(when,message);
            }
          }
        }
      });
      amount.textContent = 'Показано: ' + entries;
    }
    list.addEventListener('keydown',e => {
      if (e.target.matches('tr.at-event-entry') && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault(); e.target.click();
      }
    });
    new MutationObserver(refreshRows).observe(list,{childList:true});
    panel.classList.add('at-events-ready');
    refreshRows();
  }

  function setupAccount() {
    const panel = q('p2'), info = q('p2info'), profile = q('p2AccountImageFrame'),
      security = q('p2AccountSecurity'), actions = q('p2AccountActions'), groups = q('p2meshes'),
      tokens = q('p2logintokens'), createGroup = info?.querySelector(':scope > #p2createMeshLink1'), noGroups = q('p2noMeshFound');
    if (!panel || !info || !profile || !security || !actions || !groups || !tokens || !createGroup || !noGroups || panel.classList.contains('at-account-ready')) return;
    const securityBody = security.querySelector(':scope > div');
    const actionBody = actions.querySelector('.mL');
    const groupHeading = [...info.children].find(el => el.tagName === 'STRONG');
    if (!securityBody || !actionBody || !groupHeading) return;
    title('p2title','Моя учётная запись','Управляйте профилем, безопасностью и доступными группами устройств.');

    // Keep the server-controlled visibility of the original profile frame.
    const name = element('strong','at-account-name','Мой профиль');
    const profileLabel = element('div','at-account-profile-label');
    profileLabel.append(name,element('span','at-management-subtitle','Персональные настройки'));
    const image = q('p2AccountImage');
    const avatar = element('div','at-account-avatar');
    if (image) {
      image.alt = 'Изображение профиля';
      profile.insertBefore(avatar,image);
      avatar.append(image);
      profile.insertBefore(profileLabel,avatar.nextSibling);
      const markDefault = () => {
        const src = image.getAttribute('src') || '';
        avatar.classList.toggle('at-account-avatar-fallback',!src || /(?:^|\/)user-256\.png(?:[?#]|$)/.test(src) || (image.complete && image.naturalWidth === 0));
      };
      image.addEventListener('error',markDefault);
      image.addEventListener('load',markDefault);
      new MutationObserver(markDefault).observe(image,{attributes:true,attributeFilter:['src']});
      markDefault();
    }
    avatar.dataset.initial = '•';
    const nativeName = q('userDropdownName');
    if (nativeName) {
      const syncName = () => {
        const value = nativeName.textContent.trim();
        name.textContent = value || 'Мой профиль';
        avatar.dataset.initial = Array.from(value)[0]?.toLocaleUpperCase() || '•';
      };
      new MutationObserver(syncName).observe(nativeName,{childList:true,characterData:true,subtree:true});
      syncName();
    }
    const imageLink = profile.querySelector('a');
    if (imageLink) imageLink.textContent = 'Изменить фото';

    // Restyle existing security rows and their real native check marks.
    const securityTitle = security.querySelector('p strong');
    if (securityTitle) securityTitle.textContent = 'Безопасность';
    securityBody.classList.add('at-account-security-grid');
    for (const row of [...securityBody.children]) {
      if (row.tagName === 'DIV' && row.querySelector('a')) row.classList.add('at-account-security-row');
    }
    const looseLogin = [...securityBody.children].find(el => el.tagName === 'SPAN' && el.querySelector('a[onclick*="account_viewPreviousLogins"]'));
    if (looseLogin) {
      const marker = looseLogin.previousElementSibling;
      const row = element('div','at-account-security-row');
      securityBody.insertBefore(row,looseLogin);
      if (marker?.classList.contains('p2AccountActions')) row.append(marker);
      row.append(looseLogin);
    }
    const labels = {
      account_managePhone: 'Номер телефона',
      account_manageAuthEmail: 'Двухфакторная защита по email',
      account_manageAuthApp: 'Приложение-аутентификатор',
      account_manageAuthDuo: 'Аутентификация Duo',
      account_manageHardwareOtp: 'Ключи безопасности',
      account_managePushAuthDev: 'Push-аутентификация',
      account_manageMessaging: 'Мессенджеры',
      account_manageOtp: 'Резервные коды',
      account_viewPreviousLogins: 'История входов',
      account_showVerifyEmail: 'Подтвердить email',
      account_enableNotifications: 'Включить веб-уведомления',
      account_showLocalizationSettings: 'Язык и регион',
      account_showAccountNotifySettings: 'Настройки уведомлений',
      account_showChangeEmail: 'Изменить email',
      account_showChangePassword: 'Изменить пароль',
      account_showDeleteAccount: 'Удалить учётную запись',
      account_createLoginToken: 'Создать токен входа',
      account_showThemesSwitcher: 'Тема оформления',
      showIconCustomization: 'Настройка значков'
    };
    for (const link of [...security.querySelectorAll('a[onclick]'),...actions.querySelectorAll('a[onclick]')]) {
      const handler = link.getAttribute('onclick') || '';
      const label = Object.entries(labels).find(([key]) => handler.includes(key + '('));
      if (label) link.textContent = label[1];
      link.classList.add('at-account-link');
      if (handler.includes('account_showDeleteAccount(')) link.classList.add('at-account-danger');
    }
    for (const br of [...securityBody.querySelectorAll('br'),...actionBody.querySelectorAll('br')]) br.remove();

    // Move complete native action containers, never an action out of its permission-controlled ancestor.
    const settingsGroup = element('section','at-account-action-group');
    const settingsGrid = element('div','at-account-action-grid');
    settingsGroup.append(element('h3','','Настройки профиля'),settingsGrid);
    const accessGroup = element('section','at-account-action-group');
    const accessGrid = element('div','at-account-action-grid');
    accessGroup.append(element('h3','','Пароль и доступ'),accessGrid);
    for (const node of [...actionBody.children]) {
      const access = ['verifyEmailId','p2AccountPassActions','accountCreateLoginTokenSpan'].includes(node.id);
      (access ? accessGrid : settingsGrid).append(node);
    }
    const passActions = q('p2AccountPassActions');
    if (passActions) {
      const password = passActions.querySelector('a[onclick*="account_showChangePassword"]');
      const deadline = q('p2nextPasswordUpdateTime');
      if (password && deadline) {
        const passwordRow = element('span','at-account-password-row');
        passActions.insertBefore(passwordRow,password);
        passwordRow.append(password,deadline);
      }
    }
    const actionTitle = actions.querySelector('p strong');
    if (actionTitle) actionTitle.textContent = 'Управление аккаунтом';
    actionBody.replaceWith(settingsGroup,accessGroup);
    const settings = element('div','at-account-settings');
    info.insertBefore(settings,security);
    settings.append(security,actions);

    // Preserve actual native group's create button, links, counts, and rights labels.
    const groupSection = element('section','at-account-groups');
    const groupHead = element('div','at-account-group-head');
    groupHeading.textContent = 'Группы устройств';
    groupHeading.classList.add('at-management-heading');
    const count = element('span','at-account-count');
    count.setAttribute('aria-live','polite');
    const groupTitle = element('div','at-account-group-title');
    groupTitle.append(groupHeading,count);
    const createButton = createGroup.querySelector('button');
    if (createButton) {
      for (const n of [...createGroup.childNodes]) if (n.nodeType === Node.TEXT_NODE) n.remove();
      const icon = createButton.querySelector('i');
      createButton.replaceChildren(...(icon ? [icon] : []),document.createTextNode(' Создать группу'));
    }
    groupHead.append(groupTitle,createGroup);
    // Remove only the obsolete spacing between native sections.
    const oldBreaks = [...info.children].filter(el => el.tagName === 'BR');
    info.insertBefore(groupSection,groups);
    groupSection.append(groupHead,groups,noGroups);
    oldBreaks.forEach(br => br.remove());
    function refreshGroups() {
      const cards = [...groups.querySelectorAll(':scope > .row > div > .card')];
      count.textContent = 'Групп: ' + cards.length;
      for (const card of cards) {
        card.parentElement.classList.add('at-account-group-cell');
        card.classList.add('at-account-group-card');
      }
    }
    new MutationObserver(refreshGroups).observe(groups,{childList:true});
    refreshGroups();

    // Native token table remains authoritative; avoid duplicate ID shared with the group-create control.
    function refreshTokens() {
      const duplicate = tokens.querySelector('[id="p2createMeshLink1"]');
      if (duplicate) duplicate.removeAttribute('id');
      for (const wrap of tokens.querySelectorAll(':scope > div')) wrap.classList.add('at-account-token-list');
      const heading = tokens.querySelector(':scope > p > strong');
      if (heading) heading.textContent = 'Активные токены входа';
      const newToken = tokens.querySelector('button[onclick*="account_createLoginToken"]');
      if (newToken) {
        const icon = newToken.querySelector('i,svg');
        newToken.replaceChildren(...(icon ? [icon] : []),document.createTextNode(' Создать токен'));
      }
      for (const link of tokens.querySelectorAll('a[onclick*="p2removeLoginToken"]')) {
        if (!link.querySelector('.at-account-token-label')) {
          link.setAttribute('aria-label','Отозвать токен входа');
          link.append(element('span','at-account-token-label','Отозвать'));
        }
      }
    }
    new MutationObserver(refreshTokens).observe(tokens,{childList:true});
    refreshTokens();
    panel.classList.add('at-account-ready');
  }

  function init() {
    setupStorage(); setupServer(); setupUsers(); setupEvents(); setupAccount();
    const panels = [q('p2'),q('p3'),q('p4'),q('p5'),q('p6')].filter(Boolean);
    const sync = () => document.body.classList.toggle('at-management-view',panels.some(el => (el.classList.contains('at-storage-ready') || el.classList.contains('at-server-ready') || el.classList.contains('at-users-ready') || el.classList.contains('at-events-ready') || el.classList.contains('at-account-ready')) && el.style.display !== 'none'));
    panels.forEach(el => new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:['style']}));
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
