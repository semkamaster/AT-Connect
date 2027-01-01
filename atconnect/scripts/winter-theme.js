// Seasonal presentation only. The preference is local to this browser and season.
(() => {
  const disabledKey = 'atconnect.winter.disabled-season';
  function winterSeason(date) {
    const month = date.getMonth(), day = date.getDate(), year = date.getFullYear();
    if (month === 11 && day >= 20) return String(year + 1);
    if (month === 0 && day <= 14) return String(year);
    return null;
  }
  function winterEnabled(date, disabledSeason) {
    const season = winterSeason(date);
    return season !== null && season !== disabledSeason;
  }
  if (typeof document === 'undefined' && typeof module === 'object' && module.exports) {
    module.exports = { winterSeason, winterEnabled };
    return;
  }
  function install() {
    const menu = document.getElementById('userDropdownMenuContainer');
    if (!menu || document.body.classList.contains('login') || document.getElementById('at-winter-toggle')) return;
    let disabled = null;
    try { disabled = localStorage.getItem(disabledKey); } catch {}
    const toggle = document.createElement('button');
    toggle.id = 'at-winter-toggle';
    toggle.type = 'button';
    toggle.className = 'userDropdownMenuItem at-winter-toggle';
    toggle.setAttribute('aria-pressed', 'false');
    const icon = document.createElement('span');
    icon.className = 'at-winter-toggle-icon';
    icon.textContent = '❄';
    icon.setAttribute('aria-hidden', 'true');
    const label = document.createElement('span');
    label.textContent = 'Новогодняя тема';
    const state = document.createElement('span');
    state.className = 'at-winter-toggle-state';
    state.setAttribute('aria-hidden', 'true');
    toggle.append(icon, label, state);
    const nightMode = document.getElementById('toggleNightMenuItem');
    if (nightMode?.parentElement === menu) nightMode.after(toggle);
    else menu.prepend(toggle);

    const home = document.querySelector('.at-home');
    let banner = null;
    if (home) {
      banner = document.createElement('aside');
      banner.className = 'at-winter-banner';
      banner.hidden = true;
      const eyebrow = document.createElement('span');
      eyebrow.className = 'at-winter-eyebrow';
      const heading = document.createElement('strong');
      const text = document.createElement('span');
      text.className = 'at-winter-message';
      heading.textContent = 'С Новым годом!';
      text.textContent = 'Стабильных подключений, надёжных касс и спокойных смен.';
      banner.append(eyebrow, heading, text);
      const header = home.querySelector('.at-home-head');
      if (header) header.after(banner);
      else home.prepend(banner);
    }

    function refresh(date = new Date()) {
      const season = winterSeason(date);
      const enabled = winterEnabled(date, disabled);
      document.body.classList.toggle('at-winter-theme', enabled);
      toggle.hidden = season === null;
      toggle.setAttribute('aria-pressed', String(enabled));
      state.textContent = enabled ? 'Вкл' : 'Выкл';
      if (banner) {
        banner.hidden = !enabled;
        banner.firstElementChild.textContent = season ? ('AT-CONNECT · ' + season) : '';
      }
    }
    toggle.addEventListener('click', event => {
      event.stopPropagation();
      const date = new Date(), season = winterSeason(date);
      if (season === null) return;
      disabled = winterEnabled(date, disabled) ? season : null;
      try {
        if (disabled === null) localStorage.removeItem(disabledKey);
        else localStorage.setItem(disabledKey, disabled);
      } catch {}
      refresh(date);
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
    // An open dashboard returns to its regular theme even without a reload.
    window.setInterval(refresh, 60 * 60 * 1000);
    refresh();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
