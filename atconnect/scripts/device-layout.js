// Keep the browser tab and favicon consistent with the AT-connect branding.
(() => {
  function applyBranding() {
    const updateTitle = () => {
      const title = document.title.replace(/atconnect|at-connect|meshcentral/gi, 'AT-connect');
      if (title !== document.title) document.title = title;
    };
    updateTitle();
    const title = document.querySelector('title');
    if (title) new MutationObserver(updateTitle).observe(title, { childList: true, characterData: true, subtree: true });
    let icons = [...document.querySelectorAll('link[rel~="icon"]')];
    if (!icons.length) {
      const icon = document.createElement('link');
      icon.rel = 'icon'; document.head.append(icon); icons = [icon];
    }
    icons.forEach(icon => { icon.type = 'image/png'; icon.href = 'images/atconnect-logo.png?v=4'; });
    if (document.body.classList.contains('login')) {
      const cell = document.getElementById('logincell');
      if (cell && !cell.querySelector('.at-login-brand')) {
        const nativeTitle = [...cell.children].find(n => n.tagName === 'DIV' && !n.id && n.nextElementSibling?.id === 'loginpanel');
        if (nativeTitle) nativeTitle.classList.add('at-login-native-title');
        const brand = document.createElement('header');
        brand.className = 'at-login-brand';
        const logo = document.createElement('img');
        logo.src = 'images/atconnect-logo.png?v=4'; logo.alt = '';
        const name = document.createElement('h1'); name.textContent = 'AT-connect';
        const caption = document.createElement('p'); caption.textContent = 'Консоль управления';
        brand.append(logo, name, caption);
        cell.prepend(brand);
        for (const [id, labelText] of [['username', 'Имя пользователя'], ['password', 'Пароль']]) {
          const input = document.getElementById(id);
          if (!input || !input.closest('#loginpanel')) continue;
          const label = document.createElement('label');
          label.className = 'at-login-field-label'; label.htmlFor = id; label.textContent = labelText;
          input.before(label);
        }
      }
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', applyBranding, { once: true });
  else applyBranding();
})();

// Device workspace for the MeshCentral modern interface.
(() => {
  const icons = {
    devices: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    account: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
    events: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
    files: '<path d="M3 6h7l2 3h9v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
    users: '<circle cx="9" cy="8" r="4"/><path d="M2 21v-2a7 7 0 0 1 14 0v2m1-17a4 4 0 0 1 0 8m2 3a6 6 0 0 1 3 6"/>',
    server: '<rect x="3" y="3" width="18" height="8" rx="2"/><rect x="3" y="13" width="18" height="8" rx="2"/><path d="M7 7h1m-1 10h1"/>',
    summary: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    desktop: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8m-4-4v4"/>',
    terminal: '<path d="m4 6 6 6-6 6m9 0h7"/>',
    software: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
    registry: '<path d="M9 3h6v6H9zM3 15h6v6H3zm12 0h6v6h-6zM12 9v3m-6 3v-3h12v3"/>',
    console: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m6 9 3 3-3 3m6 0h5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10v1"/>'
  };
  function icon(name) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '18');
    svg.setAttribute('height', '18');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '1.8');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = icons[name] || icons.info;
    return svg;
  }
  const menu = [
    ['LeftMenuMyDevices', 'devices', 'Устройства'], ['LeftMenuMyUsers', 'users', 'Пользователи'],
    ['LeftMenuMyEvents', 'events', 'События'], ['LeftMenuMyFiles', 'files', 'Файлы'],
    ['LeftMenuMyServer', 'server', 'Сервер'], ['LeftMenuMyAccount', 'account', 'Профиль']
  ];
  const tabs = [
    ['MainDev', 10, 'summary', 'Сводка'], ['MainDevDesktop', 11, 'desktop', 'Рабочий стол'],
    ['MainDevTerminal', 12, 'terminal', 'Терминал'], ['MainDevFiles', 13, 'files', 'Файлы'],
    ['MainDevRegistry', 9, 'registry', 'Реестр'], ['MainDevApps', 18, 'software', 'Программное обеспечение'],
    ['MainDevEvents', 16, 'events', 'События'], ['MainDevInfo', 17, 'info', 'Подробности'],
    ['MainDevAmt', 14, 'desktop', 'Intel AMT'], ['MainDevConsole', 15, 'console', 'Консоль'],
    ['MainDevPlugins', 19, 'software', 'Плагины']
  ];
  const sectionMenus = {
    LeftMenuMyEvents: { first: 3, views: [3, 60], items: [['EventsLive', 3], ['EventsReport', 60]] },
    LeftMenuMyUsers: { first: 4, views: [4, 50, 51, 52], items: [['UsersGeneral', 4], ['UsersGroups', 50], ['UsersRecordings', 52]] },
    LeftMenuMyServer: { first: 6, views: [6, 40, 41, 42, 43, 115], items: [['ServerGeneral', 6], ['ServerStats', 40], ['ServerConsole', 115], ['ServerTrace', 41], ['ServerPlugins', 42]] }
  };
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const available = node => !!node && !node.hidden && getComputedStyle(node).display !== 'none';
  function installHome(mark, rail) {
    const page = document.getElementById('p1');
    const root = el('section', 'at-home');
    root.hidden = true;
    page?.prepend(root);
    const labels = ['Статистика', 'Быстрые подключения', 'Избранное', 'Группы устройств', 'Отчёты'];
    const key = 'atHomeWidgets';
    // MeshCentral shares localStorage between accounts. Start from this login's server state.
    const valid = value => Number.isInteger(+value) && +value > 0 && +value < 32;
    let mask = valid(window.webState?.[key]) ? +window.webState[key] : 11;
    let homeReportCache = null, homeReportPending = false, homeReportRequestType = null;
    let homeReportSettings = null;
    try { homeReportSettings = JSON.parse(window.getstore?.('atHomeReportPreset', 'null') || 'null'); } catch {}
    try { localStorage.setItem(key, String(mask)); } catch {}
    function button(label, action) {
      const b = el('button', '', label);
      b.type = 'button';
      b.addEventListener('click', action);
      return b;
    }
    const head = el('div', 'at-home-head');
    const settings = el('div', 'at-home-options');
    settings.hidden = true;
    const edit = button('Настроить', () => {
      settings.hidden = !settings.hidden;
      edit.setAttribute('aria-expanded', String(!settings.hidden));
      edit.textContent = settings.hidden ? 'Настроить' : 'Готово';
    });
    edit.setAttribute('aria-expanded', 'false');
    head.append(el('h1', '', 'Домашняя страница'), edit);
    const grid = el('div', 'at-home-grid');
    root.append(head, settings, grid);
    const checks = labels.map((title, index) => {
      const label = el('label');
      const check = el('input');
      check.type = 'checkbox';
      check.addEventListener('change', () => {
        mask ^= 1 << index;
        persistMask();
        render();
      });
      label.append(check, document.createTextNode(title));
      settings.append(label);
      return check;
    });
    const reportPresetWrap = el('label', 'at-home-report-preset-setting');
    reportPresetWrap.append(document.createTextNode('Отчёт на карточке '));
    const reportPresetSelect = el('select');
    reportPresetSelect.append(new Option('Сеансы за 7 дней', 'sessions'), new Option('Трафик за 30 дней', 'traffic'), new Option('Входы за 7 дней', 'logins'));
    if (homeReportSettings?.id === 'custom') reportPresetSelect.append(new Option('Пользовательский отчёт', 'custom'));
    reportPresetSelect.addEventListener('change', () => {
      const id = reportPresetSelect.value;
      if (id === 'custom') return;
      homeReportSettings = id === 'sessions' ? { id, type: 1, groupBy: 2, days: 7 } :
        id === 'traffic' ? { id, type: 2, groupBy: 1, days: 30 } : { id, type: 3, groupBy: 3, days: 7 };
      window.putstore?.('atHomeReportPreset', JSON.stringify(homeReportSettings));
      homeReportCache = null;
      render();
    });
    reportPresetWrap.append(reportPresetSelect);
    settings.append(reportPresetWrap);
    function persistMask() {
      if (window.userinfo?.siteadmin !== 0xFFFFFFFF && (window.userinfo?.siteadmin & 1024)) {
        edit.title = 'Настройки действуют до выхода из системы';
      } else {
        window.putstore?.(key, String(mask));
      }
    }
    window.atEnableHomeReport = () => {
      try { homeReportSettings = JSON.parse(window.getstore?.('atHomeReportPreset', 'null') || 'null'); } catch {}
      if (homeReportSettings?.id === 'custom' && !reportPresetSelect.querySelector('option[value="custom"]')) {
        reportPresetSelect.append(new Option('Пользовательский отчёт', 'custom'));
      }
      reportPresetSelect.value = homeReportSettings?.id || 'sessions';
      mask |= 16;
      persistMask();
      if (!root.hidden) render();
    };
    const reportNames = { 1: 'Сеансы удалённого доступа', 2: 'Использование трафика', 3: 'История входов', 4: 'Записи базы данных' };
    function reportBytes(value) {
      const units = ['Б', 'КБ', 'МБ', 'ГБ', 'ТБ'];
      let unit = 0;
      while (value >= 1024 && unit < units.length - 1) { value /= 1024; unit++; }
      return (unit === 0 ? Math.round(value) : value.toFixed(1)) + ' ' + units[unit];
    }
    function requestHomeReport(force) {
      if (!homeReportSettings?.type || !window.meshserver?.send) return;
      if (!force && homeReportCache && homeReportCache.type === homeReportSettings.type && Date.now() - homeReportCache.at < 300000) return;
      if (homeReportPending) return;
      const end = homeReportSettings.end || Math.floor(Date.now() / 1000);
      const start = homeReportSettings.start || end - (homeReportSettings.days || 7) * 86400;
      let tz = null;
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch {}
      homeReportPending = true;
      homeReportRequestType = homeReportSettings.type;
      window.meshserver.send({ action: 'report', requestId: 'at-home-report', type: homeReportSettings.type,
        groupBy: homeReportSettings.groupBy || 1, start, end, tz, tf: new Date().getTimezoneOffset(),
        l: navigator.languages?.[0] || navigator.language, devGroup: homeReportSettings.devGroup || null,
        showTraffic: !!homeReportSettings.showTraffic });
    }
    function showHomeReport(card, data) {
      const body = el('div', 'at-home-report-body');
      const entries = Object.values(data?.groups || {}).flatMap(group => group?.entries || []);
      const metrics = [];
      if (homeReportSettings.type === 1) {
        metrics.push(['Сеансов', entries.length]);
        metrics.push(['Общее время', entries.reduce((sum, entry) => sum + (Number(entry.length) || 0), 0) + ' сек']);
      } else if (homeReportSettings.type === 2) {
        metrics.push(['Входящий трафик', reportBytes(entries.reduce((sum, entry) => sum + (Number(entry.bytesin) || 0), 0))]);
        metrics.push(['Исходящий трафик', reportBytes(entries.reduce((sum, entry) => sum + (Number(entry.bytesout) || 0), 0))]);
      } else if (homeReportSettings.type === 3) {
        metrics.push(['Событий входа', entries.length]);
        metrics.push(['Ошибок', entries.filter(entry => Number(entry.msg) !== 107).length]);
      } else {
        metrics.push(['Типов записей', entries.length]);
        metrics.push(['Всего записей', entries.reduce((sum, entry) => sum + (Number(entry.recordcount) || 0), 0)]);
      }
      const stats = el('div', 'at-home-report-stats');
      for (const [label, value] of metrics) {
        const item = el('div', 'at-home-report-stat');
        item.append(el('strong', '', String(value)), el('small', '', label));
        stats.append(item);
      }
      const refresh = button('Обновить', () => { homeReportCache = null; requestHomeReport(true); });
      refresh.className = 'at-home-report-refresh';
      body.append(stats, refresh);
      card.append(body);
    }
    window.atDashboardReportResult = data => {
      homeReportPending = false;
      const receivedType = homeReportRequestType;
      homeReportRequestType = null;
      if (receivedType === homeReportSettings?.type) homeReportCache = { type: receivedType, data, at: Date.now() };
      render();
    };
    function close() {
      if (root.hidden) return;
      root.hidden = true;
      page.classList.remove('at-home-open');
      mark.removeAttribute('aria-current');
      if (!settings.hidden) edit.click();
    }
    function render() {
      if (root.hidden) return;
      const devices = (window.nodes || []).filter(Boolean);
      const online = devices.filter(n => n.conn);
      const groups = window.meshes || {};
      const counts = new Map();
      for (const n of devices) {
        const seen = new Set();
        for (let id = n.meshid; id && !seen.has(id); id = groups[id]?.parent) {
          seen.add(id);
          counts.set(id, (counts.get(id) || 0) + 1);
        }
      }
      function supportsDesktop(n) {
        const rights = window.GetNodeRights?.(n) || 0;
        return (rights & (8 | 256)) && (rights === 0xFFFFFFFF || !(rights & 65536)) &&
          ((n.agent && (n.agent.caps == null || (n.agent.caps & 1))) || n.intelamt);
      }
      const content = document.createDocumentFragment();
      checks.forEach((check, i) => {
        check.checked = !!(mask & (1 << i));
        check.disabled = mask === (1 << i);
        if (i === 4) reportPresetWrap.hidden = !check.checked;
        if (!check.checked) return;
        const card = el('section', 'at-home-card');
        const title = i === 4 && homeReportSettings?.type ? (reportNames[homeReportSettings.type] || labels[i]) : labels[i];
        card.append(el('h2', '', title));
        content.append(card);
        if (i === 0) {
          card.classList.add('at-home-summary');
          const stats = el('div', 'at-home-stats');
          ['Всего устройств', 'В сети', 'Не в сети'].forEach((text, j) => {
            const stat = el('div');
            stat.append(el('strong', '', String([devices.length, online.length, devices.length - online.length][j])), text);
            stats.append(stat);
          });
          card.append(stats);
          return;
        }
        if (i === 4) {
          if (!homeReportSettings?.type) {
            card.append(el('p', '', 'Добавьте отчёт со страницы «Мои отчёты».'));
          } else if (homeReportCache?.type === homeReportSettings.type) {
            showHomeReport(card, homeReportCache.data);
          } else {
            card.append(el('p', 'at-home-report-loading', homeReportPending ? 'Формирую отчёт…' : 'Загружаю данные отчёта…'));
            requestHomeReport(false);
          }
          return;
        }
        const list = el('div', 'at-home-list');
        card.append(list);
        const items = i === 3 ? Object.values(groups).filter(g => g && !g.deleted && g._id) :
          i === 2 ? devices.filter(n => window.stars?.[n._id] === 1) : online.filter(supportsDesktop);
        items.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'ru', { numeric: true }));
        for (const item of items) {
          const row = button('', () => {
            close();
            if (i === 3) window.gotoMesh(item._id);
            else window.gotoDevice(item._id, i === 1 ? 11 : 10);
          });
          const name = el('span', '', item.name || item.host || item._id);
          if (i !== 3 && groups[item.meshid]?.name) name.append(el('small', '', groups[item.meshid].name));
          row.append(name, el('span', i !== 3 && item.conn ? 'online' : '',
            i === 3 ? 'Устройств · ' + (counts.get(item._id) || 0) : item.conn ? 'В сети' : 'Не в сети'));
          list.append(row);
        }
        if (!items.length) list.append(el('p', '', ['', 'Нет доступных рабочих столов в сети', 'Добавьте устройства в избранное через групповое действие.', 'Нет доступных групп'][i]));
      });
      grid.replaceChildren(content);
      reportPresetSelect.value = homeReportSettings?.id || 'sessions';
    }
    mark.addEventListener('click', () => {
      if (!page || window.xxdialogMode) return;
      if (Number(window.xxcurrentView) !== 1) window.go(1);
      if (Number(window.xxcurrentView) !== 1) return;
      page.classList.add('at-home-open');
      root.hidden = false;
      mark.setAttribute('aria-current', 'page');
      rail.querySelectorAll('.at-rail-button.active').forEach(b => b.classList.remove('active'));
      render();
    });
    rail.addEventListener('click', e => { if (!mark.contains(e.target)) close(); }, true);
    document.getElementById('LeftMenuMyDevices')?.addEventListener('click', close);
    window.addEventListener('popstate', close);
    const list = document.getElementById('xdevices');
    if (list) new MutationObserver(() => {
      if (!root.hidden) requestAnimationFrame(render);
    }).observe(list, { childList: true, subtree: true });
    return { close, get open() { return !root.hidden; } };
  }
  function start() {
    const container = document.getElementById('container');
    const column = document.getElementById('column_l');
    const submenu = document.getElementById('MainSubMenuSpan');
    if (!container || !column || !submenu || !document.getElementById('p10html')) return;
    if (document.getElementById('at-device-header')) return;
    document.body.classList.add('at-ui');

    const rail = el('nav', 'at-rail');
    rail.setAttribute('aria-label', 'Основная навигация');
    const mark = el('button', 'at-rail-mark');
    mark.type = 'button';
    mark.setAttribute('aria-label', 'AT-connect — Домашняя страница');
    mark.title = 'Домашняя страница';
    const logo = el('img');
    logo.src = 'images/atconnect-logo.png?v=4';
    logo.alt = '';
    mark.append(logo);
    rail.append(mark);
    const railButtons = [];
    for (const [id, symbol, label] of menu) {
      const group = el('div', 'at-rail-group');
      group.dataset.menu = id;
      const b = el('button', 'at-rail-button');
      b.dataset.menu = id;
      b.type = 'button'; b.title = label; b.setAttribute('aria-label', label);
      b.append(icon(symbol));
      b.addEventListener('click', () => document.getElementById(id)?.click());
      group.append(b);
      const section = sectionMenus[id];
      if (section) {
        const more = el('button', 'at-rail-more', '›');
        more.type = 'button'; more.title = 'Разделы: ' + label;
        more.setAttribute('aria-label', more.title); more.setAttribute('aria-expanded', 'false');
        const popup = el('div', 'at-rail-popup');
        popup.hidden = true;
        const close = () => { popup.hidden = true; more.setAttribute('aria-expanded', 'false'); };
        more.addEventListener('click', () => {
          if (!popup.hidden) { close(); return; }
          document.querySelectorAll('.at-rail-popup').forEach(p => { p.hidden = true; p.previousElementSibling?.setAttribute('aria-expanded', 'false'); });
          if (!section.views.includes(Number(window.xxcurrentView)) && typeof window.go === 'function') window.go(section.first);
          requestAnimationFrame(() => {
            popup.replaceChildren();
            for (const [nativeId, view] of section.items) {
              const native = document.getElementById(nativeId);
              if (!available(native)) continue;
              const item = el('button', 'at-menu-item', native.textContent.trim());
              item.type = 'button';
              item.addEventListener('click', () => { close(); if (typeof window.go === 'function') window.go(view); });
              popup.append(item);
            }
            if (popup.children.length) { popup.hidden = false; more.setAttribute('aria-expanded', 'true'); }
          });
        });
        document.addEventListener('click', e => { if (!group.contains(e.target)) close(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
        group.append(more, popup);
      }
      rail.append(group); railButtons.push([id, b, group]);
    }
    container.prepend(rail);
    const home = installHome(mark, rail);

    const header = el('section', 'at-device-header');
    header.id = 'at-device-header';
    const top = el('div', 'at-device-top');
    const back = el('button', 'at-back', '←');
    back.type = 'button'; back.title = 'Назад'; back.setAttribute('aria-label', 'Назад');
    back.addEventListener('click', () => { if (typeof window.goBack === 'function') window.goBack(); });
    const title = el('div', 'at-device-heading');
    const name = el('h1', 'at-device-name');
    const meta = el('div', 'at-device-meta');
    const status = el('span', 'at-device-status');
    const dot = el('span', 'at-status-dot');
    const statusText = el('span');
    status.append(dot, statusText);
    const detail = el('span', 'at-device-detail');
    meta.append(status, detail); title.append(name, meta);
    const actions = el('div', 'at-device-actions');
    const connect = el('button', 'at-button at-button-primary', 'Подключить');
    connect.type = 'button';
    connect.addEventListener('click', () => {
      if (window.desktop && window.desktopNode && window.currentNode &&
          window.desktopNode._id === window.currentNode._id && window.desktop.State > 0) {
        if (typeof window.connectDesktop === 'function') window.connectDesktop(null, 0);
        schedule();
        return;
      }
      const tab = document.getElementById('MainDevDesktop');
      if (!available(tab) || typeof window.go !== 'function') return;
      if (window.xxcurrentView !== 11) window.go(11);
      requestAnimationFrame(() => {
        const button = document.getElementById('connectbutton1');
        if (button && !button.disabled && button.getClientRects().length) button.click();
      });
    });
    const actionWrap = el('div', 'at-action-wrap');
    const actionToggle = el('button', 'at-button', 'Действия ▾');
    actionToggle.type = 'button'; actionToggle.setAttribute('aria-expanded', 'false');
    const actionMenu = el('div', 'at-action-menu');
    actionMenu.hidden = true;
    function closeActions() { actionMenu.hidden = true; actionToggle.setAttribute('aria-expanded', 'false'); }
    actionToggle.addEventListener('click', () => {
      actionMenu.hidden = !actionMenu.hidden;
      actionToggle.setAttribute('aria-expanded', String(!actionMenu.hidden));
    });
    document.addEventListener('click', e => { if (!actionWrap.contains(e.target)) closeActions(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeActions(); });
    const tools = el('div', 'at-title-tools');
    actionWrap.append(actionToggle, actionMenu); actions.append(connect, actionWrap, tools);
    top.append(back, title, actions);
    const tabBar = el('nav', 'at-device-tabs');
    tabBar.setAttribute('aria-label', 'Разделы устройства');
    header.append(top, tabBar);
    column.prepend(header);
    const sectionLabel = el('label', 'at-device-section-picker');
    const sectionSelect = el('select', 'at-device-section-select');
    sectionSelect.setAttribute('aria-label', 'Раздел устройства');
    sectionLabel.append(el('span', '', 'Раздел'), sectionSelect);
    tabBar.append(sectionLabel);
    sectionSelect.addEventListener('change', () => {
      const section = tabs.find(([, target]) => String(target) === sectionSelect.value);
      if (section && available(document.getElementById(section[0])) && typeof window.go === 'function') {
        closeActions();
        window.go(section[1]);
      }
    });
    let sectionSignature = '';
    const tabButtons = [];
    for (const [id, view, symbol, label] of tabs) {
      const b = el('button', 'at-device-tab');
      b.type = 'button'; b.append(icon(symbol), el('span', '', label));
      b.addEventListener('click', () => {
        closeActions();
        if (available(document.getElementById(id)) && typeof window.go === 'function') window.go(view);
      });
      tabBar.append(b); tabButtons.push([id, view, b]);
    }
    const summary = document.getElementById('p10html');
    function arrangeSummary() {
      const rows = [...summary.querySelectorAll('.row')].filter(row =>
        row.parentElement === summary || (row.parentElement?.tagName === 'TABLE' && row.parentElement.parentElement === summary));
      if (!rows.length) return;
      const grid = el('div', 'at-summary-grid');
      const system = el('section', 'at-summary-card');
      const point = el('section', 'at-summary-card');
      system.append(el('div', 'at-card-heading', 'Сведения о системе'));
      point.append(el('div', 'at-card-heading', 'Карточка устройства'));
      for (const row of rows) {
        const label = row.firstElementChild?.textContent?.trim() || '';
        const isPoint = /^(name|os name|hostname|group|description|tags|имя|имя ос|имя хоста|группа|описание|теги|название|хост|имя в ос)$/i.test(label);
        row.classList.add('at-summary-row');
        (isPoint ? point : system).append(row);
      }
      if (system.children.length > 1) grid.append(system);
      if (point.children.length > 1) grid.append(point);
      summary.prepend(grid);
    }
    const power = document.getElementById('p10html2');
    function arrangePower() {
      if (!power || power.querySelector('.at-power-chart')) return;
      const table = power.querySelector('table');
      if (!table || !table.tBodies.length) return;
      const rows = [...table.tBodies[0].rows].reverse();
      if (!rows.length) return;
      const chart = el('div', 'at-power-chart');
      const width = Math.max(1, document.getElementById('column_l').offsetWidth - 192);
      for (const row of rows) {
        const segments = [...row.querySelectorAll('.pwState')];
        const onWidth = segments.filter(s => s.classList.contains('pwsBlack'))
          .reduce((sum, s) => sum + (parseFloat(s.style.width) || 0), 0);
        const percent = Math.min(100, Math.round(onWidth / width * 100));
        const item = el('div', 'at-power-item');
        const value = el('span', 'at-power-value', segments.length ? percent + '%' : '—');
        const track = el('div', 'at-power-track');
        const bar = el('div', 'at-power-bar');
        bar.style.height = (segments.length ? percent : 0) + '%';
        track.append(bar);
        item.append(value, track, el('span', 'at-power-date', row.cells[0]?.textContent.trim() || ''));
        chart.append(item);
      }
      const heading = el('div', 'at-card-heading', 'Состояние питания за 7 дней');
      const details = el('details', 'at-power-details');
      details.append(el('summary', '', 'Подробности'), table);
      power.replaceChildren(heading, chart, details);
    }
    let actionSignature = '';
    let titleTools = [];
    function refreshTools(view) {
      const title = document.getElementById('p' + view + 'title');
      const originals = title ? [...title.querySelectorAll('[onclick]')].filter(n =>
        !n.closest('[id$="BackButton"], .fs-4, .fs-4 *') && !n.getAttribute('onclick').includes('goBack') && available(n)) : [];
      if (originals.length === titleTools.length && originals.every((n, i) => n === titleTools[i])) return;
      titleTools = originals;
      tools.replaceChildren();
      for (const original of originals) {
        const label = original.classList.contains('fa-maximize') ? '⛶' :
          original.classList.contains('fa-rotate-right') ? '↻' :
          original.classList.contains('fa-chart-line') ? 'График' : 'Инструменты';
        const button = el('button', 'at-button', label);
        button.type = 'button';
        button.title = original.title || label;
        button.setAttribute('aria-label', button.title);
        button.addEventListener('click', () => { if (original.isConnected) original.click(); });
        tools.append(button);
      }
    }
    function refreshActions() {
      const originals = [...summary.querySelectorAll('input[type="button"], button')]
        .filter(n => !n.closest('.at-summary-card') && !n.disabled);
      const signature = originals.map(n => n.value || n.textContent).join('\n');
      if (signature !== actionSignature || actionMenu._originals?.some((n, i) => n !== originals[i])) {
        actionSignature = signature; actionMenu.replaceChildren(); actionMenu._originals = originals;
        for (const original of originals) {
          const b = el('button', 'at-menu-item', original.value || original.textContent);
          b.type = 'button';
          b.addEventListener('click', () => { closeActions(); if (original.isConnected) original.click(); });
          actionMenu.append(b);
        }
      }
      actionWrap.hidden = originals.length === 0;
    }
    function refresh() {
      const view = Number(window.xxcurrentView);
      if (view !== 1) home.close();
      document.body.classList.toggle('at-device-list-view', view === 1);
      const active = view >= 9 && view < 20 && !!window.currentNode;
      document.body.classList.toggle('at-device-view', active);
      const desktopView = active && view === 11;
      const enteringDesktop = desktopView && !document.body.classList.contains('at-desktop-view');
      document.body.classList.toggle('at-desktop-view', desktopView);
      if (enteringDesktop && window.matchMedia('(max-width: 800px)').matches) {
        requestAnimationFrame(() => {
          if (Number(window.xxcurrentView) === 11 && !document.body.classList.contains('fulldesk')) window.deskAdjust?.();
        });
      }
      const mainView = [1, 3, 4, 5, 6, 40, 41, 42, 43, 50, 51, 52, 60, 115].includes(view);
      document.body.classList.toggle('at-main-view', mainView && !active);
      header.hidden = !active;
      for (const [id, b, group] of railButtons) {
        const native = document.getElementById(id);
        const topMenu = document.getElementById(id.replace('LeftMenu', 'MainMenu'));
        group.hidden = !available(topMenu || native);
        b.classList.toggle('active', !home.open && !!native && (native.classList.contains('lbbuttonsel') || native.classList.contains('lbbuttonsel2')));
      }
      if (!active) { closeActions(); return; }
      const node = window.currentNode;
      name.textContent = node.name || node.host || 'Устройство';
      const group = window.meshes?.[node.meshid]?.name;
      const address = (node.ip || node.host || '') !== node.name ? (node.ip || node.host || '') : '';
      detail.textContent = [group, address].filter(Boolean).join(' • ');
      const online = !!node.conn;
      status.classList.toggle('offline', !online);
      statusText.textContent = online ? 'В сети' : 'Не в сети';
      back.hidden = !available(document.getElementById('p10BackButton'));
      connect.hidden = !available(document.getElementById('MainDevDesktop'));
      const connected = !!(window.desktop && window.desktopNode &&
        window.desktopNode._id === node._id && window.desktop.State > 0);
      const connectLabel = connected ? 'Отключить' : 'Подключить';
      if (connect.textContent !== connectLabel) connect.textContent = connectLabel;
      connect.classList.toggle('at-button-disconnect', connected);
      const sections = [];
      for (const [id, target, b] of tabButtons) {
        b.hidden = !available(document.getElementById(id));
        b.classList.toggle('active', view === target);
        if (view === target) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
        if (!b.hidden) sections.push([target, b.textContent]);
      }
      const signature = JSON.stringify(sections);
      if (signature !== sectionSignature) {
        sectionSignature = signature;
        sectionSelect.replaceChildren(...sections.map(([target, label]) => {
          const option = el('option', '', label);
          option.value = String(target);
          return option;
        }));
      }
      sectionLabel.hidden = sections.length === 0;
      if (sectionSelect.value !== String(view)) sectionSelect.value = String(view);
      arrangeSummary(); arrangePower();
      refreshActions(); refreshTools(view);
    }
    let pending = false;
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; refresh(); });
    };
    const observer = new MutationObserver(schedule);
    observer.observe(submenu, { attributes: true, subtree: true, attributeFilter: ['style', 'class'] });
    observer.observe(summary, { childList: true });
    if (power) observer.observe(power, { childList: true });
    const disconnect = document.getElementById('disconnectbutton1span');
    if (disconnect) observer.observe(disconnect, { attributes: true, attributeFilter: ['style', 'class'] });
    for (const [id] of menu) {
      const n = document.getElementById(id);
      if (n) observer.observe(n, { attributes: true, attributeFilter: ['style', 'class'] });
      const topMenu = document.getElementById(id.replace('LeftMenu', 'MainMenu'));
      if (topMenu) observer.observe(topMenu, { attributes: true, attributeFilter: ['style', 'class'] });
    }
    for (let i = 9; i < 20; i++) {
      const n = document.getElementById('p' + i);
      if (n) observer.observe(n, { attributes: true, attributeFilter: ['style'] });
    }
    window.addEventListener('popstate', schedule);
    window.addEventListener('resize', schedule);
    document.addEventListener('mouseup', schedule, true);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();

// Device list controls use the native selection and group creation dialogs.
(() => {
  function installDeviceListControls() {
    const title = document.getElementById('p1title');
    if (!title || document.getElementById('at-device-list-stats')) return;
    const stats = document.createElement('div');
    stats.id = 'at-device-list-stats';
    stats.setAttribute('aria-label', 'Количество устройств');
    const badges = ['В сети', 'Не в сети', 'Всего'].map((label, index) => {
      const badge = document.createElement('span');
      badge.className = 'at-device-count at-device-count-' + index;
      stats.append(badge);
      return { badge, label };
    });
    const add = document.createElement('button');
    add.id = 'at-add-device-group';
    add.type = 'button';
    add.textContent = '+ Добавить группу устройств';
    add.addEventListener('click', () => {
      if (typeof window.account_createMesh === 'function') window.account_createMesh();
    });
    title.classList.add('at-device-list-title');
    title.append(stats, add);

    // This function is used by the card renderer. Keep the native device data unchanged.
    if (typeof window.NodeStateStr === 'function') {
      window.NodeStateStr = node => node && node.conn ? 'В сети' : 'Не в сети';
    }
    function refreshCounts() {
      if (Number(window.xxcurrentView) !== 1) return;
      const devices = Array.isArray(window.nodes) ? window.nodes : [];
      let online = 0;
      for (const node of devices) if (node && node.conn) online++;
      const values = [online, devices.length - online, devices.length];
      badges.forEach(({ badge, label }, index) => {
        const value = values[index] + ' ' + label.toLowerCase();
        if (badge.textContent !== value) badge.textContent = value;
      });
      const user = window.userinfo;
      add.hidden = !user || (user.siteadmin !== 0xFFFFFFFF && (user.siteadmin & 64) !== 0);
    }
    // Native list updates can happen without navigation. Observe only its contents.
    const list = document.getElementById('xdevices');
    let pending = false;
    const schedule = () => {
      if (pending) return;
      pending = true;
      requestAnimationFrame(() => { pending = false; refreshCounts(); });
    };
    if (list) new MutationObserver(schedule).observe(list, { childList: true, subtree: true });
    document.addEventListener('mouseup', schedule, true);
    window.addEventListener('popstate', schedule);
    // Connection changes may arrive while the corresponding card is outside the viewport.
    window.setInterval(refreshCounts, 5000);
    refreshCounts();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', installDeviceListControls, { once: true });
  else installDeviceListControls();
})();
