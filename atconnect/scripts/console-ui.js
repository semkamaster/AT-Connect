// AT-Connect agent console: native output, explicit maintenance actions and command reference.
(() => {
  // Keep the action rules independently testable without simulating a device.
  function agentConsoleCapabilities(view, node, consoleNode, rights, serverState, channel, inputDisabled) {
    const active = Number(view) === 15 && !!node?._id && consoleNode?._id === node._id;
    const mask = active ? rights >>> 0 : 0;
    const online = !!(active && (node.conn & 1));
    const connected = serverState === 2;
    const permitted = !!(mask & 16);
    return { node, active, rights: mask, online, connected, permitted,
      agentChannel: online && connected && permitted && String(channel) === '1' && !inputDisabled,
      canRestart: online && connected && permitted,
      canUpdate: online && connected && permitted && mask === 0xFFFFFFFF };
  }
  function agentConsoleAction(kind, before, now) {
    if (!before?.node?._id || now?.node?._id !== before.node._id) return null;
    if (kind === 'update' && before.canUpdate && now.canUpdate) return { action: 'updateAgents', nodeids: [now.node._id] };
    if (kind === 'restart' && before.canRestart && now.canRestart) return { action: 'msg', type: 'console', nodeid: now.node._id, value: 'service restart' };
    return null;
  }
  if (typeof document === 'undefined' && typeof module === 'object' && module.exports) {
    module.exports = { agentConsoleCapabilities, agentConsoleAction };
    return;
  }
  function applyTheme() {
    document.documentElement.setAttribute('data-bs-theme', 'dark');
    document.body.classList.add('night');
    if (typeof window.nightMode !== 'undefined') window.nightMode = true;
  }
  function installConsoleReference() {
    const table = document.getElementById('consoleTable');
    const input = document.getElementById('p15consoleText');
    const page = document.getElementById('p15');
    const output = document.getElementById('p15agentConsoleText');
    const channel = document.getElementById('p15outputselect');
    const state = document.getElementById('p15statetext');
    const advanced = document.getElementById('p15uploadCore');
    const clear = document.getElementById('id_p15consoleClear');
    if (!table || !input || !page || !output || !channel || !state || !advanced || !clear || document.getElementById('at-console-layout')) return;

    const make = (tag, cls, label) => {
      const element = document.createElement(tag);
      if (cls) element.className = cls;
      if (label) element.textContent = label;
      return element;
    };
    const button = (label, cls) => {
      const b = make('button', cls, label);
      b.type = 'button';
      return b;
    };
    const layout = make('div');
    layout.id = 'at-console-layout';
    const actions = make('section', 'at-console-actions');
    actions.setAttribute('aria-label', 'Управление агентом');
    const actionHeading = make('div', 'at-console-action-heading');
    const title = make('strong', '', 'Управление агентом');
    const connection = make('span', 'at-console-connection');
    actionHeading.append(title, connection);
    const actionButtons = make('div', 'at-console-action-buttons');
    const update = button('↑ Обновить агент', 'at-console-action at-console-primary');
    const restart = button('↻ Перезапустить агент', 'at-console-action');
    actionButtons.append(update, restart);
    const message = make('p', 'at-console-message');
    message.setAttribute('role', 'status');
    actions.append(actionHeading, actionButtons, message);

    // Keep the native console submission, history, channel rules and server-side authorization.
    const inputCell = input.closest('td');
    const inputRow = inputCell?.closest('tr');
    if (!inputRow) return;
    inputRow.classList.add('at-console-entry-row');
    inputCell.classList.add('at-console-input-cell');
    inputCell.nextElementSibling?.classList.add('at-console-spacer');
    clear.closest('td')?.classList.add('at-console-clear-cell');
    const sendCell = make('td', 'at-console-send-cell');
    const send = button('Отправить', 'at-console-send');
    sendCell.append(send);
    inputCell.after(sendCell);
    input.placeholder = 'Введите команду…';
    input.setAttribute('aria-label', 'Команда консоли');
    clear.value = 'Очистить';
    advanced.value = 'Другие действия';
    send.addEventListener('click', () => {
      if (!input.disabled && input.value.trim() && typeof window.p15consoleSend === 'function') window.p15consoleSend();
    });

    const headerTools = advanced.parentElement;
    headerTools?.classList.add('at-console-header-tools');
    const download = button('Скачать лог', 'at-console-tool');
    download.addEventListener('click', () => window.p15downloadConsoleText?.());
    const nativeDownload = headerTools?.querySelector('.fa-download');
    if (nativeDownload) nativeDownload.hidden = true;
    headerTools?.append(download);

    const reference = make('details');
    reference.id = 'at-console-reference';
    reference.open = window.matchMedia('(min-width: 801px)').matches;
    const summary = make('summary', 'at-reference-heading');
    const count = make('span', 'at-reference-count');
    summary.append(make('strong', '', 'Диагностика и команды'), count);
    const search = make('input');
    search.id = 'at-reference-search';
    search.type = 'search';
    search.placeholder = 'Поиск команды';
    search.setAttribute('aria-label', 'Поиск команды');
    const hint = make('p', 'at-reference-note', 'Выбор команды заполняет строку ввода. Нажмите «Отправить», чтобы выполнить.');
    const list = make('div', 'at-reference-list');
    reference.append(summary, search, hint, list);
    const quick = make('div', 'at-console-quick');
    quick.append(make('span', 'at-console-quick-label', 'Диагностика:'));
    const groups = [
      ['Сведения', [
        ['info', 'Сведения об агенте'],
        ['versions', 'Версии компонентов'],
        ['service status', 'Состояние службы агента'],
        ['osinfo', 'Информация об ОС'],
        ['cpuinfo', 'Информация о процессоре'],
        ['sysinfo', 'Сведения о системе'],
        ['av', 'Сведения об антивирусах (Windows)']
      ]],
      ['Диагностика', [
        ['errorlog', 'Журнал ошибок агента'],
        ['netinfo', 'Информация о сетевых интерфейсах'],
        ['dnsinfo', 'Сведения о DNS (при поддержке)'],
        ['coreinfo', 'Сведения о ядре агента'],
        ['timerinfo', 'Сведения о таймерах'],
        ['fdcount', 'Число открытых дескрипторов'],
        ['fdsnapshot', 'Снимок дескрипторов'],
        ['help', 'Поддерживаемые команды']
      ]],
      ['Локальная база', [
        ['dbget', 'Чтение значения по ключу', 'dbget '],
        ['dbkeys', 'Список ключей базы агента'],
        ['dbset', 'Изменение значения по ключу', 'dbset ']
      ]],
      ['Окружение', [
        ['getclip', 'Чтение буфера обмена']
      ]],
      ['JavaScript', [
        ['eval', 'Ввод скрипта агента', 'eval ']
      ]]
    ];
    const entries = [];
    const fill = (value) => {
      if (input.disabled || !context().agentChannel) return;
      input.value = value;
      input.focus();
    };
    for (const [label, command] of [['Сведения', 'info'], ['Служба', 'service status'], ['Версии', 'versions'], ['Ошибки', 'errorlog'], ['Сеть', 'netinfo']]) {
      const b = button(label, 'at-console-chip');
      b.addEventListener('click', () => fill(command));
      b.dataset.agentCommand = command;
      quick.append(b);
    }
    const quickButtons = Array.from(quick.querySelectorAll('button'));
    for (const [label, commands] of groups) {
      const group = make('div', 'at-reference-group', label);
      list.append(group);
      const buttons = [];
      for (const [command, description, inputValue] of commands) {
        const b = button('', 'at-reference-item');
        b.append(make('span', 'at-reference-name', command), make('span', 'at-reference-description', description));
        b.addEventListener('click', () => fill(inputValue ?? command));
        list.append(b);
        buttons.push(b);
        entries.push({ button: b, group, buttons, searchText: (command + ' ' + description).toLowerCase() });
      }
    }
    function filter() {
      const query = search.value.trim().toLowerCase();
      let visible = 0;
      for (const entry of entries) {
        const show = entry.searchText.includes(query);
        entry.button.hidden = !show;
        if (show) visible++;
      }
      for (const entry of entries) entry.group.hidden = entry.buttons.every(b => b.hidden);
      count.textContent = visible + ' команд';
    }
    search.addEventListener('input', filter);
    filter();
    reference.insertBefore(quick, search);
    table.parentNode.insertBefore(layout, table);
    layout.append(actions, table, reference);

    // The device console and server console share p15. Never offer device actions for the server.
    function context() {
      const node = window.currentNode;
      const active = Number(window.xxcurrentView) === 15 && node && node._id && window.consoleNode?._id === node._id;
      const rights = active && typeof window.GetNodeRights === 'function' ? window.GetNodeRights(node) : 0;
      return agentConsoleCapabilities(window.xxcurrentView, node, window.consoleNode, rights,
        window.meshserver?.State, channel.value, input.disabled);
    }
    let pending = null;
    function setText(element, value) { if (element.textContent !== value) element.textContent = value; }
    function refresh() {
      const deviceView = Number(window.xxcurrentView) === 15;
      const serverView = Number(window.xxcurrentView) === 115;
      const c = context();
      layout.classList.toggle('at-console-server', serverView);
      document.body.classList.toggle('at-console-device-view', deviceView);
      actions.hidden = !deviceView;
      reference.hidden = !deviceView;
      advanced.hidden = serverView;
      const recent = pending && c.node?._id === pending.id ? pending : null;
      if (recent && !c.online && c.connected && Date.now() - recent.started < 120000) recent.disconnected = true;
      if (recent && recent.disconnected && c.online && c.connected) recent.reconnected = true;
      const busy = recent && !recent.reconnected && Date.now() - recent.started < 30000;
      update.disabled = !c.canUpdate || !!busy;
      restart.disabled = !c.canRestart || !!busy;
      send.disabled = input.disabled;
      for (const b of [...quickButtons, ...entries.map(entry => entry.button)]) b.disabled = !c.agentChannel;
      connection.dataset.online = c.online && c.connected ? 'true' : 'false';
      setText(connection, c.online && c.connected ? 'В сети' : 'Нет связи');
      if (recent && recent.reconnected) setText(message, 'Агент снова в сети. Проверьте версии и состояние службы.');
      else if (recent && Date.now() - recent.started < 120000) setText(message, 'Запрос отправлен. Дождитесь ответа или переподключения агента.');
      else if (recent && !recent.reconnected) setText(message, 'Переподключение не подтверждено. Проверьте состояние службы или журнал.');
      else if (!c.connected || !c.online) setText(message, 'Нет связи с агентом. Для полностью зависшей службы нужен локальный или независимый канал восстановления.');
      else if (!c.permitted) setText(message, 'Нет права на консоль агента.');
      else if (!c.canUpdate) setText(message, 'Обновление доступно администратору устройства. Перезапуск прерывает активные сеансы.');
      else setText(message, 'Связь временно прервётся. Компьютер не перезагружается.');
    }
    function perform(kind) {
      const before = context();
      const allowed = kind === 'update' ? before.canUpdate : before.canRestart;
      if (!allowed || (kind === 'update' ? update.disabled : restart.disabled)) return;
      const name = before.node.name || 'устройство';
      const question = kind === 'update' ? 'Принудительно обновить агент' : 'Перезапустить службу агента';
      if (!window.confirm(question + ' на «' + name + '»? Активные сеансы могут прерваться.')) return;
      const now = context();
      // Exact native MeshCentral messages; recheck permissions and target after confirmation.
      const cmd = agentConsoleAction(kind, before, now);
      if (!cmd) return;
      try {
        window.meshserver.send(cmd);
        pending = { id: now.node._id, started: Date.now(), disconnected: false, reconnected: false };
      } catch (error) {
        setText(message, 'Не удалось отправить запрос. Проверьте соединение.');
        return;
      }
      refresh();
    }
    update.addEventListener('click', () => perform('update'));
    restart.addEventListener('click', () => perform('restart'));
    const observer = new MutationObserver(refresh);
    observer.observe(page, { attributes: true, attributeFilter: ['style'] });
    observer.observe(input, { attributes: true, attributeFilter: ['disabled'] });
    observer.observe(state, { childList: true, characterData: true, subtree: true });
    channel.addEventListener('change', refresh);
    window.setInterval(() => { if (Number(window.xxcurrentView) === 15 || Number(window.xxcurrentView) === 115) refresh(); }, 1000);
    refresh();
  }
  function initialize() {
    applyTheme();
    installConsoleReference();
    const userButton = document.getElementById('userDropdownButton');
    const userName = document.getElementById('userDropdownName');
    if (userButton && userName) {
      const updateInitial = () => {
        const name = userName.textContent.trim();
        userButton.dataset.atInitial = name ? Array.from(name)[0].toLocaleLowerCase() : '';
        userButton.title = name;
        userButton.setAttribute('aria-label', name ? 'Профиль: ' + name : 'Профиль');
      };
      userButton.setAttribute('role','button');
      userButton.tabIndex = 0;
      const menu = document.getElementById('userDropdownMenu');
      if (menu) {
        userButton.setAttribute('aria-controls',menu.id);
        const syncExpanded = () => userButton.setAttribute('aria-expanded', String(menu.classList.contains('show') || menu.style.display === 'block'));
        new MutationObserver(syncExpanded).observe(menu,{attributes:true,attributeFilter:['class','style']});
        syncExpanded();
      }
      userButton.addEventListener('keydown',event => {
        if ((event.key === 'Enter' || event.key === ' ') && event.target === userButton) { event.preventDefault(); userButton.click(); }
      });
      updateInitial();
      new MutationObserver(updateInitial).observe(userName, { childList: true, characterData: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})();
