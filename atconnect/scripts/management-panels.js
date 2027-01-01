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
  function init() {
    setupStorage(); setupServer();
    const panels = [q('p5'),q('p6')].filter(Boolean);
    const sync = () => document.body.classList.toggle('at-management-view',panels.some(el => (el.classList.contains('at-storage-ready') || el.classList.contains('at-server-ready')) && el.style.display !== 'none'));
    panels.forEach(el => new MutationObserver(sync).observe(el,{attributes:true,attributeFilter:['style']}));
    sync();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
