// Enhance the native grouped device view while retaining its filtering and selection.
(() => {
  function install() {
    const list = document.getElementById('xdevices');
    const view = document.getElementById('viewselect');
    const sort = document.getElementById('sortselect');
    if (!list || !view || !sort) return;
    const viewIcons = document.getElementById('devListToolbarViewIcons');
    const title = document.getElementById('p1title');
    const toolbar = document.getElementById('devListToolbarSpan');
    let pending = false;
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; refresh(); });
    };
    const plurals = new Intl.PluralRules('ru');
    const plural = n => plurals.select(n) === 'one' ? 'устройство' :
      plurals.select(n) === 'few' ? 'устройства' : 'устройств';
    const linkLabels = [
      ['addAgentToMesh(', '+ Добавить агент'], ['inviteAgentToMesh(', 'Пригласить'],
      ['addLocalDeviceToMesh(', '+ Добавить устройство'], ['addDeviceToMesh(', '+ Добавить устройство'],
      ['addAmtScanToMesh(', 'Сканировать'], ['showAmtSetup(', 'Настройка']
    ];
    function decorateHeader(header) {
      header.classList.add('at-group-heading');
      const body = header.nextElementSibling;
      if (body && /^DevxCol\d+$/.test(body.id)) body.classList.add('at-group-cards');
      for (const link of header.querySelectorAll('a[onclick]')) {
        const action = link.getAttribute('onclick') || '';
        const label = linkLabels.find(([name]) => action.includes(name));
        if (label) {
          link.classList.add('at-group-link');
          if (link.textContent !== label[1]) link.textContent = label[1];
        }
      }
      const count = header.querySelector('.devHeaderx');
      if (count) {
        const match = count.textContent.match(/\d+/);
        if (match) {
          const n = Number(match[0]), label = n + ' ' + plural(n);
          if (count.textContent !== label) count.textContent = label;
        }
      }
    }
    function decorateCard(card) {
      const content = card.querySelector('.e2t');
      if (!content || typeof window.getNodeFromId !== 'function') return;
      const node = window.getNodeFromId(card.id.substring(3));
      if (!node) return;
      card.classList.toggle('at-device-offline', !node.conn);
      const icon = card.querySelector('table table td > div');
      if (icon) icon.classList.add('at-device-card-icon');
      if (card.querySelector('.at-card-actions')) return;
      const rights = typeof window.GetNodeRights === 'function' ? window.GetNodeRights(node) : 0;
      if (!(rights & 8) && !(rights & 256)) return;
      const actions = document.createElement('div');
      actions.className = 'at-card-actions';
      function action(label, symbol, panel) {
        const button = document.createElement('button');
        button.type = 'button'; button.title = label; button.setAttribute('aria-label', label);
        button.textContent = symbol;
        button.addEventListener('click', event => {
          event.stopPropagation();
          if (typeof window.gotoDevice === 'function') window.gotoDevice(node._id, panel);
        });
        actions.append(button);
      }
      if ((rights & 8 || rights & 256) && (rights === 0xFFFFFFFF || !(rights & 65536)) &&
          ((node.agent && (node.agent.caps == null || (node.agent.caps & 1))) || node.intelamt)) {
        action('Рабочий стол', '▷', 11);
      }
      if ((rights & 8) && (rights === 0xFFFFFFFF || !(rights & 512)) &&
          ((node.agent && (node.agent.caps == null || (node.agent.caps & 2))) || node.intelamt)) {
        action('Терминал', '›_', 12);
      }
      if (actions.children.length) card.append(actions);
    }
    function refresh() {
      const desktop = window.matchMedia('(min-width: 801px)').matches;
      if (viewIcons && title && toolbar) {
        const parent = desktop ? toolbar : title;
        if (viewIcons.parentElement !== parent) parent.append(viewIcons);
      }
      const grouped = Number(window.xxcurrentView) === 1 && view.value === '1' &&
        sort.selectedIndex === 0 && desktop;
      list.classList.toggle('at-grouped-devices', grouped);
      if (!grouped) return;
      const headers = [...list.querySelectorAll('.DevSt')];
      const newLayout = headers.some(header => !header.classList.contains('at-group-heading'));
      headers.forEach(decorateHeader);
      list.querySelectorAll('[name="xxdevice1"]').forEach(decorateCard);
      // Recalculate the native visible-card range after the grid changes its dimensions.
      if (newLayout && typeof window.onDevicesScrollEx === 'function') {
        requestAnimationFrame(() => { if (Number(window.xxcurrentView) === 1) window.onDevicesScrollEx(); });
      }
      const select = document.getElementById('SelectAllButton');
      if (select) select.value = Object.keys(window.checkedNodeids || {}).length ? 'Снять выбор' : 'Выбрать все';
      const group = document.getElementById('GroupActionButton');
      if (group) group.value = 'Групповое действие';
      const search = document.getElementById('SearchInput');
      if (search) search.placeholder = 'Фильтр по имени или группе';
      const realName = document.querySelector('label[for="RealNameCheckBox"]');
      if (realName && realName.textContent.trim() !== 'Имя из ОС') realName.textContent = 'Имя из ОС';
    }
    new MutationObserver(schedule).observe(list, { childList: true, subtree: true });
    document.addEventListener('click', schedule, true);
    document.addEventListener('change', schedule, true);
    window.addEventListener('resize', schedule);
    window.addEventListener('popstate', schedule);
    // Navigation can change without a click, for example after a device is removed.
    window.setInterval(schedule, 1500);
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
