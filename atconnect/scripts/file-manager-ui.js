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
    controls.append(primary, quickActions, selection, menus);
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
