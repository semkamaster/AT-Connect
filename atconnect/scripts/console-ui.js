// AT-Connect console reference. Selecting an entry only fills the native input.
(() => {
  function applyTheme() {
    document.documentElement.setAttribute('data-bs-theme', 'dark');
    document.body.classList.add('night');
    if (typeof window.nightMode !== 'undefined') window.nightMode = true;
  }
  function installConsoleReference() {
    const table = document.getElementById('consoleTable');
    const input = document.getElementById('p15consoleText');
    if (!table || !input || document.getElementById('at-console-layout')) return;

    const layout = document.createElement('div');
    layout.id = 'at-console-layout';
    const sidebar = document.createElement('aside');
    sidebar.id = 'at-console-reference';
    sidebar.setAttribute('aria-label', 'Справочник команд агента');
    const heading = document.createElement('div');
    heading.className = 'at-reference-heading';
    const title = document.createElement('span');
    title.textContent = 'Команды агента';
    const count = document.createElement('span');
    count.className = 'at-reference-count';
    heading.append(title, count);
    const search = document.createElement('input');
    search.id = 'at-reference-search';
    search.type = 'search';
    search.placeholder = 'Поиск команды';
    search.setAttribute('aria-label', 'Поиск команды');
    sidebar.append(heading, search);

    const groups = [
      ['Сведения', [
        ['info', 'Сведения об агенте'],
        ['cpuinfo', 'Информация о процессоре'],
        ['av', 'Сведения об антивирусах']
      ]],
      ['Диагностика', [
        ['fdsnapshot', 'Снимок дескрипторов'],
        ['dnsinfo', 'Сведения о DNS']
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
    for (const [label, commands] of groups) {
      const group = document.createElement('div');
      group.className = 'at-reference-group';
      group.textContent = label;
      sidebar.append(group);
      const buttons = [];
      for (const [command, description, inputValue] of commands) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'at-reference-item';
        const name = document.createElement('span');
        name.className = 'at-reference-name';
        name.textContent = command;
        const detail = document.createElement('span');
        detail.className = 'at-reference-description';
        detail.textContent = description;
        button.append(name, detail);
        button.addEventListener('click', () => {
          if (input.disabled) return;
          input.value = inputValue ?? command;
          input.focus();
        });
        sidebar.append(button);
        buttons.push(button);
        entries.push({ button, group, buttons, searchText: (command + ' ' + description).toLowerCase() });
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
      for (const entry of entries) entry.group.hidden = entry.buttons.every(button => button.hidden);
      count.textContent = visible + ' команд';
    }
    search.addEventListener('input', filter);
    filter();
    table.parentNode.insertBefore(layout, table);
    layout.append(sidebar, table);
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
      };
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
