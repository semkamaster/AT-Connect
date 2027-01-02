// AT-Connect file manager: rearrange the native controls and rows, without
// intercepting file operations or changing the server's permissions/selection.
(() => {
  // CreateAgentRedirect exposes uppercase State, not the lowercase property.
  function fileSessionConnected(session) { return session != null && session.State === 3; }
  function countFileEntries(entries) {
    let folders = 0, files = 0, selected = 0;
    for (const entry of entries) {
      if (String(entry.kind) === '999') folders++;
      else files++;
      if (entry.checked) selected++;
    }
    return { folders, files, selected, total: folders + files };
  }
  if (typeof document === 'undefined' && typeof module === 'object' && module.exports) {
    module.exports = { countFileEntries, fileSessionConnected };
    return;
  }
  function install() {
    const byId = id => document.getElementById(id);
    const page = byId('p13'), toolbar = byId('p13toolbar'), list = byId('p13files');
    const filetable = byId('p13filetable'), pathRow = byId('p13pathrow');
    const crumbs = byId('p13currentpath'), pathInput = byId('p13currentpathinput');
    const status = byId('p13Status'), up = byId('p13FolderUp'), selectAll = byId('p13SelectAllButton');
    const size = byId('p13sizedropdown'), sorting = byId('p13sortdropdown');
    const goTo = byId('p13GoToFolderButton'), refreshButton = byId('p13RefreshButton');
    const folder = byId('p13NewFolderButton'), upload = byId('p13UploadButton'), download = byId('p13DownloadButton');
    const controls = up?.parentElement, pathCell = pathRow?.closest('td');
    if (!page || !toolbar || !list || !filetable || !pathRow || !crumbs || !pathInput || !status ||
        !up || !selectAll || !size || !sorting || !goTo || !refreshButton || !folder || !upload ||
        !download || !controls || !pathCell || page.classList.contains('at-files-ready')) return;
    const element = (tag, cls, label) => {
      const el = document.createElement(tag);
      if (cls) el.className = cls;
      if (label) el.textContent = label;
      return el;
    };
    const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
    const labelControl = (node, label, title = label) => {
      if (!node) return;
      if (node.tagName === 'INPUT') node.value = label;
      else node.textContent = label;
      node.title = title;
      node.setAttribute('aria-label', title);
    };
    const nativeControl = (id, label, title) => {
      const node = byId(id);
      if (!node) return null;
      node.classList.remove('desktopFileAction');
      node.classList.add('at-file-control');
      labelControl(node, label, title);
      return node;
    };
    page.classList.add('at-files-ready');
    // Keep every original ID, handler and disabled/visibility state. The original mobile
    // duplicates remain in the DOM because native p13setActions still updates them.
    const nativeMore = controls.querySelector('.mobileFileActionDropdown');
    if (nativeMore) nativeMore.classList.add('at-files-native-more');
    controls.classList.add('at-file-controls');
    const primary = element('div', 'at-file-primary');
    primary.append(
      nativeControl('p13FolderUp', '← Назад', 'Вернуться на уровень выше'),
      nativeControl('p13NewFolderButton', '+ Папка', 'Создать папку'),
      nativeControl('p13UploadButton', '↑ Загрузить', 'Загрузить файлы на устройство'),
      nativeControl('p13DownloadButton', '↓ Скачать', 'Скачать выбранные файлы')
    );
    const quickActions = element('div', 'at-file-primary at-file-quick-actions');
    for (const [id, label, title] of [
      ['p13CopyButton', 'Копировать', 'Копировать выбранные файлы'],
      ['p13PasteButton', 'Вставить', 'Вставить в текущую папку'],
      ['p13ZipButton', 'Сжать (ZIP)', 'Сжать выбранные файлы или папки в ZIP'],
      ['p13UnzipButton', 'Распаковать', 'Распаковать выбранный архив']
    ]) {
      const node = nativeControl(id, label, title);
      if (node) quickActions.append(node);
    }
    const selection = element('div', 'at-file-selection');
    const count = element('span', 'at-file-count');
    count.setAttribute('role', 'status');
    selection.append(count, nativeControl('p13SelectAllButton', 'Выбрать всё'));
    const menus = element('div', 'at-file-menus');
    const actionMenu = element('details', 'at-file-menu');
    const actionSummary = element('summary', '', 'Ещё действия');
    const actionGrid = element('div', 'at-file-action-grid');
    for (const [id, label, title] of [
      ['p13NewFileButton', 'Создать файл'],
      ['p13RenameFileButton', 'Переименовать'],
      ['p13ViewFileButton', 'Редактировать'],
      ['p13OpenButton', 'Открыть на ПК', 'Открыть файл или папку на удалённом ПК'],
      ['p13CutButton', 'Вырезать'],
      ['p13FindButton', 'Найти файлы', 'Поиск файлов на устройстве'],
      ['p13DeleteFileButton', 'Удалить']
    ]) {
      const node = nativeControl(id, label, title);
      if (node) {
        if (id === 'p13DeleteFileButton') node.classList.add('at-file-danger');
        actionGrid.append(node);
      }
    }
    actionMenu.append(actionSummary, actionGrid);
    actionGrid.addEventListener('click', event => {
      if (event.target.matches('.at-file-control:not(:disabled)')) actionMenu.open = false;
    });
    const viewMenu = element('details', 'at-file-menu at-file-view-menu');
    const viewSummary = element('summary', '', 'Вид и сортировка');
    const viewGrid = element('div', 'at-file-view-grid');
    const sortLabel = element('label', '', 'Сортировка');
    const sizeLabel = element('label', '', 'Размер');
    const sortNames = ['По имени ↑', 'По размеру ↑', 'По дате ↑', 'По имени ↓', 'По размеру ↓', 'По дате ↓'];
    for (let i = 0; i < sorting.options.length; i++) {
      const n = Number(sorting.options[i].value) - 1;
      if (sortNames[n]) sorting.options[i].textContent = sortNames[n];
    }
    const sizeNames = { '0': 'Автоматически', '1': 'Байты', '10': 'КБ', '20': 'МБ', '30': 'ГБ' };
    for (const option of size.options) {
      if (sizeNames[option.value]) option.textContent = sizeNames[option.value];
    }
    // Size option titles are used by native size formatting; leave them intact.
    sortLabel.append(sorting); sizeLabel.append(size);
    viewGrid.append(sortLabel, sizeLabel); viewMenu.append(viewSummary, viewGrid);
    menus.append(actionMenu, viewMenu);
    actionGrid.prepend(...quickActions.children);
    controls.append(primary, selection, menus);
    const panes = element('div', 'at-file-panes');
    const device = element('section', 'at-device-pane');
    function columns() {
      const head = element('div', 'at-file-columns');
      for (const label of ['', 'Имя', 'Размер', 'Изменён']) head.append(element('span', '', label));
      return head;
    }
    toolbar.before(panes);
    panes.append(device);
    device.append(element('h2', '', 'Устройство'), toolbar, columns(), filetable);
    const bottom = byId('p13toolbarBottom');
    if (bottom) device.append(bottom);
    function transferContext() {
      const node = window.currentNode, session = window.files;
      if (Number(window.xxcurrentView) !== 13 || !node || !session || !fileSessionConnected(session) ||
          session.contype === 2 || window.filesNode?._id !== node._id || !(node.conn & 1) ||
          node.mtype !== 2 || upload.disabled || !window.p13filetree ||
          !(window.userinfo?.siteadmin & 8) || (window.features & 8)) return null;
      const parts = window.p13filetreelocation;
      if (!Array.isArray(parts)) return null;
      const win = window.isWindowsNode?.(node);
      const folder = win ? (parts.join('\\') + '\\') : ('/' + parts.join('/'));
      if (win && !/^[a-z]:\\/i.test(folder)) return null;
      return { id: node._id, name: node.name || node._id, folder };
    }

    function createLibrary() {
      let context = null, visible = false;
      const pane = element('section', 'at-server-pane');
      pane.setAttribute('data-at-no-brand', '');
      const heading = element('h2', '', 'Сервер');
      const target = element('p', 'at-library-target');
      const toolbar = element('div', 'at-library-toolbar');
      const upButton = element('button', '', '↑ Выше');
      const refresh = element('button', '', '↻ Обновить');
      const breadcrumb = element('div', 'at-library-breadcrumb');
      const rows = element('div', 'at-library-list');
      rows.setAttribute('aria-label', 'Файлы на сервере');
      const selectionHint = element('p', 'at-library-selection', 'Выберите один файл.');
      const overwriteLabel = element('label', 'at-library-overwrite');
      const overwrite = element('input');
      overwrite.type = 'checkbox';
      overwriteLabel.append(overwrite, document.createTextNode(' Заменить файл, если он уже существует'));
      const feedback = element('div', 'at-library-feedback');
      feedback.setAttribute('role', 'status');
      feedback.setAttribute('aria-live', 'polite');
      const actions = element('div', 'at-library-actions');
      const send = element('button', 'at-library-send', '← На устройство');
      for (const button of [upButton, refresh, send]) button.type = 'button';
      toolbar.append(upButton, refresh);
      actions.append(overwriteLabel, send);
      pane.append(heading, toolbar, breadcrumb, actions, target, selectionHint, feedback, columns(), rows);
      panes.append(pane);

      let segments = [], selected = null, sending = false, tree = window.filetree;
      function getFolder() {
        let current = tree;
        const valid = [];
        for (const key of segments) {
          if (!Object.hasOwn(current?.f || {}, key)) break;
          current = current.f[key];
          valid.push(key);
        }
        segments = valid;
        return current;
      }
      function sizeLabel(bytes) {
        if (!Number.isFinite(bytes)) return '';
        if (bytes < 1024) return bytes + ' Б';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' КБ';
        if (bytes < 1073741824) return (bytes / 1048576).toFixed(1) + ' МБ';
        return (bytes / 1073741824).toFixed(2) + ' ГБ';
      }
      function render() {
        rows.replaceChildren();
        const current = getFolder();
        let parent = tree, labels = [];
        for (const key of segments) {
          parent = parent.f[key];
          labels.push(parent.t === 1 ? 'Мои файлы' : (parent.n || key));
        }
        breadcrumb.textContent = ['Хранилище', ...labels].join(' / ');
        upButton.disabled = segments.length === 0 || sending;
        const entries = Object.entries(current?.f || {}).filter(([, item]) => item && [1, 2, 3, 4].includes(item.t));
        entries.sort((a, b) => Number(a[1].t === 3) - Number(b[1].t === 3) || String(a[1].n || a[0]).localeCompare(String(b[1].n || b[0]), 'ru'));
        if (selected && !entries.some(([key, item]) => item.t === 3 && [...segments, key].join('/') === selected.path)) selected = null;
        for (const [key, item] of entries) {
          const label = item.t === 1 ? 'Мои файлы' : (item.n || key);
          const row = element('button', 'at-library-row');
          row.type = 'button';
          const icon = element('i', 'fa-solid at-library-icon ' + (item.t === 3 ? 'fa-file' : 'fa-folder'));
          icon.setAttribute('aria-hidden', 'true');
          const name = element('span', 'at-library-name', label);
          const meta = element('span', 'at-library-size', item.t === 3 ? sizeLabel(item.s) : '›');
          const date = item.t === 3 && Number.isFinite(item.d) ? new Date(item.d).toLocaleString('ru-RU') : '';
          row.append(icon, name, meta, element('span', 'at-library-date', date));
          row.disabled = sending;
          if (item.t === 3) {
            const path = [...segments, key].join('/');
            row.setAttribute('aria-pressed', String(selected?.path === path));
            row.addEventListener('click', () => {
              overwrite.checked = false;
              selected = { path, label, size: item.s };
              feedback.textContent = '';
              render();
              rows.querySelector('[aria-pressed="true"]')?.focus();
            });
          } else {
            row.addEventListener('click', () => { segments.push(key); selected = null; feedback.textContent = ''; render(); });
          }
          rows.append(row);
        }
        if (!selected) overwrite.checked = false;
        if (!entries.length) rows.append(element('p', 'at-library-empty', 'Нет доступных файлов или папок.'));
        selectionHint.textContent = selected ? ('Выбран: ' + selected.label + ' · ' + sizeLabel(selected.size)) : 'Выберите один файл.';
        send.disabled = !selected || sending || !context;
      }
      upButton.addEventListener('click', () => { segments.pop(); selected = null; feedback.textContent = ''; render(); });
      refresh.addEventListener('click', () => {
        if (window.meshserver?.State === 2) window.meshserver.send({ action: 'files' });
        feedback.textContent = 'Запрошен актуальный список файлов.';
      });
      send.addEventListener('click', async () => {
        if (!selected || sending || !context) return;
        const now = transferContext();
        if (!now || now.id !== context.id || now.folder !== context.folder) {
          feedback.textContent = 'Устройство или папка изменились. Проверьте назначение.';
          return;
        }
        sending = true;
        refresh.disabled = overwrite.disabled = true;
        feedback.textContent = 'Отправляю запрос серверу…'; render();
        try {
          const response = await fetch((window.domainUrl || '/') + 'atconnect-server-file.ashx', {
            method: 'POST', credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ auth: window.authCookie, nodeid: context.id, folder: context.folder,
              source: selected.path, overwrite: overwrite.checked })
          });
          if (response.status !== 202) {
            const messages = { 400: 'Недопустимый путь или файл.', 401: 'Сессия истекла. Обновите страницу.',
              403: 'Нет прав на источник или устройство.', 404: 'Файл не найден. Обновите список.',
              409: 'Агент не подключён или файл изменился.', 412: 'Требуется уведомление или согласие пользователя. Используйте обычную загрузку.',
              422: 'Этот тип агента не поддерживает прямую загрузку.', 503: 'Сервер не готов к защищённой передаче.' };
            feedback.textContent = messages[response.status] || 'Сервер не принял запрос.';
          } else {
            const result = await response.json();
            if (result.queued !== true) throw new Error('Invalid response');
            feedback.textContent = 'Запрос отправлен агенту. После завершения обновите список файлов на устройстве. Установка не запускается.';
            selected = null;
            overwrite.checked = false;
          }
        } catch {
          feedback.textContent = 'Не удалось получить подтверждение от сервера. Проверьте папку перед повтором.';
        } finally {
          sending = false;
          refresh.disabled = overwrite.disabled = false;
          render();
        }
      });
      return function syncLibrary() {
        const allowed = Number(window.xxcurrentView) === 13 && !!(window.userinfo?.siteadmin & 8) && !(window.features & 8);
        if (pane.hidden === allowed) pane.hidden = !allowed;
        panes.classList.toggle('at-split', allowed);
        if (!allowed) {
          visible = false;
          context = null;
          selected = null;
          overwrite.checked = false;
          return;
        }
        if (sending) return;
        const next = transferContext();
        const changed = next?.id !== context?.id || next?.folder !== context?.folder;
        if (!visible || changed) {
          if (context?.id !== next?.id) selected = null;
          overwrite.checked = false;
          feedback.textContent = '';
          context = next;
          setText(target, next ? 'Куда: ' + next.name + ' · ' + next.folder : 'Откройте папку на устройстве для передачи');
        }
        if (!visible && window.meshserver?.State === 2) window.meshserver.send({ action: 'files' });
        if (!visible || changed || tree !== window.filetree) {
          tree = window.filetree;
          render();
        }
        visible = true;
      };
    }
    const syncLibrary = createLibrary();
    setInterval(() => { if (Number(window.xxcurrentView) === 13) syncLibrary(); }, 500);
    const pathGroup = element('div', 'at-file-path-group');
    const pathHeading = element('div', 'at-file-path-heading', 'Текущая папка');
    const pathTools = element('div', 'at-file-path-tools');
    pathTools.append(nativeControl('p13GoToFolderButton', 'Путь…', 'Перейти к указанной папке'),
      nativeControl('p13RefreshButton', '↻', 'Обновить список файлов'));
    // Keep the existing breadcrumb nodes and native path editing and navigation handlers.
    for (const node of Array.from(pathRow.childNodes)) {
      if (node.nodeType === Node.TEXT_NODE && !node.nodeValue.trim()) node.remove();
    }
    const oldSettings = pathCell.querySelector('.toright2');
    pathGroup.append(pathHeading, pathRow, pathTools);
    pathCell.append(pathGroup);
    if (oldSettings && !oldSettings.children.length) oldSettings.hidden = true;
    const pathTableRow = pathCell.closest('tr'), actionsTableRow = controls.closest('tr');
    if (pathTableRow && actionsTableRow && pathTableRow.parentNode === actionsTableRow.parentNode) {
      actionsTableRow.before(pathTableRow);
    }
    pathInput.setAttribute('aria-label', 'Путь к папке');
    crumbs.setAttribute('aria-label', 'Текущая папка');
    labelControl(byId('p13Connect'), 'Подключить', 'Подключить файловый менеджер');
    labelControl(byId('p13Disconnect'), 'Отключить', 'Отключить файловый менеджер');
    labelControl(byId('p13Connects'), 'SFTP', 'Подключить по SFTP');
    const empty = element('div', 'at-file-empty');
    empty.setAttribute('role', 'status');
    filetable.append(empty);

    function decorateRow(row) {
      const children = [...row.children];
      const checkbox = children.find(child => child.matches('input[name="fd"]'));
      const date = children.find(child => child.classList.contains('fsize'));
      const name = children.find(child => child.tagName === 'SPAN' && child.hasAttribute('title'));
      const sizeText = children.find(child => child.tagName === 'SPAN' && child !== date && child !== name);
      if (!checkbox || !name || !date || !sizeText) return;
      row.classList.add('at-file-row');
      checkbox.classList.add('at-file-checkbox');
      checkbox.setAttribute('aria-label', 'Выбрать: ' + (name.textContent.trim() || name.getAttribute('title')));
      date.classList.add('at-file-date'); date.classList.toggle('at-file-no-date', !date.textContent.trim());
      name.classList.add('at-file-name');
      sizeText.classList.add('at-file-size');
      if (row.getAttribute('file') === '999' && sizeText.textContent.trim() === 'n/a') sizeText.textContent = '—';
      // Native HTML inserts a non-breaking space between checkbox and metadata;
      // drop that purely decorative text to avoid an anonymous CSS grid item.
      for (const node of Array.from(row.childNodes)) {
        if (node.nodeType === Node.TEXT_NODE && !node.nodeValue.trim()) node.remove();
      }
      const link = name.querySelector('a');
      if (link && !link.hasAttribute('href') && !link.hasAttribute('tabindex')) {
        link.tabIndex = 0;
        link.setAttribute('role', 'button');
        link.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); link.click(); }
        });
      }
    }
    let pending = false;
    function update() {
      pending = false;
      const active = Number(window.xxcurrentView) === 13;
      document.body.classList.toggle('at-files-view', active);
      const connected = pathRow.style.display !== 'none' && fileSessionConnected(window.files);
      page.classList.toggle('at-files-connected', connected);
      status.dataset.atFilesOnline = connected ? 'true' : 'false';
      syncLibrary();
      controls.hidden = !connected;
      pathGroup.hidden = !connected;
      if (!connected) { actionMenu.open = false; viewMenu.open = false; }
      const root = crumbs.querySelector('a');
      if (root) setText(root, 'Корень');
      const rows = Array.from(list.querySelectorAll('.filelist'));
      for (const row of rows) if (!row.classList.contains('at-file-row')) decorateRow(row);
      const entries = Array.from(list.querySelectorAll('input[name="fd"]'), box => {
        box.closest('.filelist')?.classList.toggle('at-file-selected', box.checked);
        return { kind: box.getAttribute('file'), checked: box.checked };
      });
      const n = countFileEntries(entries);
      setText(count, n.selected ? ('Выбрано ' + n.selected + ' из ' + n.total) :
        ('Папки и диски: ' + n.folders + ' · Файлы: ' + n.files));
      const selectionLabel = n.selected ? 'Снять выбор' : 'Выбрать всё';
      if (selectAll.value !== selectionLabel) labelControl(selectAll, selectionLabel);
      empty.hidden = rows.length > 0;
      if (!rows.length) setText(empty, !connected ? 'Подключитесь, чтобы просмотреть файлы.' :
        window.p13filetree == null ? 'Загрузка списка файлов…' : 'В этой папке пока нет файлов.');
    }
    function schedule() {
      if (pending) return;
      pending = true;
      requestAnimationFrame(update);
    }
    const observer = new MutationObserver(schedule);
    observer.observe(list, { childList: true });
    observer.observe(crumbs, { childList: true });
    observer.observe(pathRow, { attributes: true, attributeFilter: ['style'] });
    observer.observe(status, { childList: true, characterData: true, subtree: true });
    observer.observe(upload, { attributes: true, attributeFilter: ['disabled'] });
    observer.observe(page, { attributes: true, attributeFilter: ['style'] });
    // Native selects, checkbox controls and native select-all still own the selection.
    list.addEventListener('change', schedule);
    selectAll.addEventListener('click', schedule);
    toolbar.addEventListener('click', schedule);
    sorting.addEventListener('change', schedule);
    size.addEventListener('change', schedule);
    update();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
