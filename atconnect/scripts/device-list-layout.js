// Enhance the native grouped device view while retaining its filtering and selection.
(() => {
  function install() {
    const list = document.getElementById('xdevices');
    const view = document.getElementById('viewselect');
    const sort = document.getElementById('sortselect');
    if (!list || !view || !sort) return;
    let pending = false;
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; refresh(); });
    };
    const plurals = new Intl.PluralRules('ru');
    const plural = n => plurals.select(n) === 'one' ? 'устройство' :
      plurals.select(n) === 'few' ? 'устройства' : 'устройств';
    function groupId(header) {
      const link = header.querySelector('#MxMESH');
      const dataId = link?.dataset.meshid;
      if (dataId && window.meshes?.[dataId]) return dataId;
      const match = link && (link.getAttribute('onclick') || '').match(/gotoMesh\(["']([^"']+)["']/);
      return match && window.meshes?.[match[1]] ? match[1] : null;
    }
    function decorateHeader(header) {
      header.classList.add('at-group-heading');
      const id = groupId(header);
      const color = id && window.meshes?.[id]?.barcolor;
      if (typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color)) {
        const [r, g, b] = color.slice(1).match(/../g).map(hex => parseInt(hex, 16) / 255)
          .map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
        const light = 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.179;
        header.style.setProperty('background', color, 'important');
        header.style.setProperty('--at-group-ink', light ? '#000' : '#fff');
        header.classList.add('at-colored-group');
      } else if (header.classList.contains('at-colored-group')) {
        header.style.removeProperty('background');
        header.style.removeProperty('--at-group-ink');
        header.classList.remove('at-colored-group');
      }
      const body = header.nextElementSibling;
      if (body && /^DevxCol\d+$/.test(body.id)) body.classList.add('at-group-cards');
      const count = header.querySelector('.devHeaderx:not(.at-subgroup-count)');
      if (count) {
        const match = count.textContent.match(/\d+/);
        if (match) {
          const n = Number(match[0]), label = n + ' ' + plural(n);
          if (count.textContent !== label) count.textContent = label;
        }
      }
    }
    function arrangeGroups(headers) {
      if (!window.atDeviceGroupTree || !window.meshes) return;
      const blocks = new Map();
      for (const header of headers) {
        const id = groupId(header);
        if (!id) continue;
        // Empty native groups are rendered as tables, populated groups as two divs.
        let root = header;
        while (root.parentElement && root.parentElement !== list) root = root.parentElement;
        if (root.parentElement !== list) continue;
        const elements = [root];
        if (root === header && /^DevxCol\d+$/.test(root.nextElementSibling?.id || '')) elements.push(root.nextElementSibling);
        blocks.set(id, elements);
      }
      if (!blocks.size) return;
      const order = window.atDeviceGroupTree.orderGroups([...blocks.keys()].map(id => ({ id, parent: window.meshes[id].parent })));
      const childCounts = new Map();
      for (const id of blocks.keys()) {
        const parent = window.meshes[id].parent;
        if (blocks.has(parent)) childCounts.set(parent, (childCounts.get(parent) || 0) + 1);
      }
      for (const [id, elements] of blocks) {
        const root = elements[0];
        const header = root.matches('.DevSt') ? root : root.querySelector('.DevSt');
        if (!header) continue;
        const count = childCounts.get(id) || 0;
        let badge = header.querySelector('.at-subgroup-count');
        if (count && !badge) {
          badge = document.createElement('span');
          badge.className = 'devHeaderx at-subgroup-count';
        }
        if (badge) {
          const label = count + ' ' + (plurals.select(count) === 'one' ? 'подгруппа' : plurals.select(count) === 'few' ? 'подгруппы' : 'подгрупп');
          if (badge.textContent !== label) badge.textContent = label;
          if (!count) badge.remove();
          else (header.querySelector('.at-device-group-meta') || header).prepend(badge);
        }
        // Native empty groups have a table containing the “no devices” message.
        // Hide that message only when the group actually contains subgroups.
        if (root.tagName === 'TABLE') {
          const body = root.querySelector('div[id^="DevxCol"]');
          if (body) {
            const row = body.closest('tr');
            const note = row && !row.contains(header) ? row : body;
            note.classList.toggle('at-tree-empty-note', count > 0);
            header.classList.toggle('at-container-group', count > 0);
          }
        }
      }
      let visibilityChanged = false;
      for (const { id, ancestors } of order) {
        const hidden = ancestors.some(parent => !!window.CollapsedGroups?.[parent]);
        for (const element of blocks.get(id)) {
          if (element.classList.contains('at-tree-hidden') !== hidden) visibilityChanged = true;
          element.classList.toggle('at-tree-hidden', hidden);
          element.classList.toggle('at-tree-child', ancestors.length > 0);
          const depth = String(Math.min(ancestors.length, 6));
          if (element.style.getPropertyValue('--at-tree-depth') !== depth) element.style.setProperty('--at-tree-depth', depth);
        }
      }
      const current = [...list.children].filter(element => [...blocks.values()].some(block => block.includes(element)));
      const desired = order.flatMap(({ id }) => blocks.get(id));
      if (current.every((element, index) => element === desired[index])) {
        if (visibilityChanged && typeof window.onDevicesScrollEx === 'function') window.onDevicesScrollEx();
        return;
      }
      const anchor = current[current.length - 1].nextSibling;
      for (const element of desired) list.insertBefore(element, anchor);
      if (typeof window.onDevicesScrollEx === 'function') window.onDevicesScrollEx();
    }
    function decorateCard(card) {
      const content = card.querySelector('.e2t');
      if (!content || typeof window.getNodeFromId !== 'function') return;
      const node = window.getNodeFromId(card.id.substring(3));
      if (!node) return;
      card.classList.toggle('at-device-offline', !node.conn);
      const icon = card.querySelector('table table td > div');
      if (icon) {
        icon.classList.add('at-device-card-icon');
        icon.dataset.atDeviceIcon = String(node.icon || 1);
      }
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
      window.atDeviceGroupTree?.installMessages(window);
      if (Number(window.xxcurrentView) === 1 && view.value !== '1' &&
          typeof window.onDeviceViewChange === 'function') {
        window.onDeviceViewChange(1);
      }
      // Group order is fixed in AT-connect, including for users with an old saved sort.
      // Keep the native select in the DOM because mainUpdate reads it.
      if (Number(window.xxcurrentView) === 1 && sort.selectedIndex !== 0) {
        sort.selectedIndex = 0;
        sort.dispatchEvent(new Event('change', { bubbles: true }));
      }
      const grouped = Number(window.xxcurrentView) === 1 && view.value === '1' &&
        sort.selectedIndex === 0;
      list.classList.toggle('at-grouped-devices', grouped);
      if (!grouped) return;
      const headers = [...list.querySelectorAll('.DevSt')];
      const newLayout = headers.some(header => !header.classList.contains('at-group-heading'));
      headers.forEach(decorateHeader);
      arrangeGroups(headers);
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
