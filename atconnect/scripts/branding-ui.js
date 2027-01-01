// AT-Connect display branding. Never change protocol identifiers, filenames,
// command strings, raw logs, user data or third-party license attribution.
(() => {
  const PRODUCT = /\b(?:Mesh\s*Central\s*(?:Assistant|Ассистент|Router|Agent)|Mesh\s*Central|Mesh\s*Agent|Mesh\s*Core|Mesh\s+Relay|Mesh\s+Ретранслятор|Remote\s+Mesh\s+User|MeshCommander)(?![\p{L}\p{N}_])/giu;
  const ATTRIBUTION = /(?:copyright|©|licen[cs]e|лицензи[яию]|авторск[иео]+ права|based on|fork of|powered by|на основе)\s[^<>\n]*mesh/i;
  const PROTECTED = [
    'script', 'style', 'pre', 'code', 'kbd', 'samp', 'textarea', '[contenteditable]:not([contenteditable="false"])',
    '[data-at-no-brand]', '.copyright', '.license', '#p15agentConsoleText', '#termarea3x', '#p12terminal',
    '#p13filetable', '#p9filetable', '#p5filetable', '#p13currentpath', '#p9currentpath', '#p5currentpath', '#xdevices', '#p3users', '#p10html2', '#p16events',
    '.at-device-name', '.at-device-detail', '#p18html table',
    '.at-group-heading', '.at-device-card', '#p18html .at-value', '#p10html .at-value'
  ].join(',');
  const LABEL_ATTS = ['title', 'aria-label', 'placeholder', 'alt', 'value'];

  function isTechnical(text, offset, match) {
    const before = text.slice(0, offset);
    const after = text.slice(offset + match.length);
    // Paths, URLs, actual executable/module names, configuration directories and command syntax.
    if (/[\w./\\_-]$/.test(before) || /^(?:[\/\\_-]|\.[a-z0-9]|:\/\/)/i.test(after)) return true;
    if (/\b(?:chmod|xattr|systemctl|sc\.exe|service|require|import|exec|powershell|curl|wget)\s[^.\n]*$/i.test(before)
        && /^(?:meshagent|meshcentral|meshcore)$/i.test(match)) return true;
    if (match === match.toLowerCase() && /^(?:meshagent|meshcentral|meshcore)$/.test(match)) return true;
    return false;
  }

  function brandLabel(value) {
    if (typeof value !== 'string' || !/mesh/i.test(value) || ATTRIBUTION.test(value)) return value;
    let result = value.replace(/(?:Help translate MeshCentral|Помочь перевести MeshCentral)/gi,
      phrase => /[А-Яа-яЁё]/.test(phrase) ? 'Помочь с переводом проекта' : 'Help translate the upstream project');
    result = result.replace(/(?:Get Mesh Agent on the App Store|Open MeshAgent)/gi,
      phrase => /^get/i.test(phrase) ? 'Get the management agent on the App Store' : 'Open the management agent');
    result = result.replace(/Удал[её]нн[ыо]й пользователь Mesh/gi, 'Удалённый пользователь устройства');
    result = result.replace(/Node\s*→\s*Mesh\s*→\s*Global/gi, 'Node → Device group → Global');
    result = result.replace(/\bMesh[-\s]+(агент[а-яё]*)/giu, (_, word) => word + ' AT-Connect');
    return result.replace(PRODUCT, (match, offset, source) => {
      if (isTechnical(source, offset, match)) return match;
      const name = match.toLowerCase().replace(/\s+/g, '');
      // Existing auxiliary tools are not rebuilt or renamed; use neutral functional labels.
      if (name === 'meshcentralassistant' || name === 'meshcentralассистент') {
        return /[А-Яа-яЁё]/.test(source) ? 'Ассистент агента' : 'Agent Assistant';
      }
      if (name === 'meshcentralrouter') return 'TCP Router';
      if (name === 'meshcentralagent' || name === 'meshagent') return 'AT-Connect Agent';
      if (name === 'meshcore') return 'AT-Connect Core';
      if (name === 'meshrelay' || name === 'meshретранслятор') {
        return /[А-Яа-яЁё]/.test(source) ? 'Ретранслятор агента' : 'Agent Relay';
      }
      if (name === 'remotemeshuser') return 'Remote Device User';
      // Keep the actual external product/compatibility format name, not a fictional rebrand.
      if (name === 'meshcommander') return match;
      return 'AT-Connect';
    });
  }

  function brandTranslations(dictionary, language = 'ru') {
    // Translation source keys and location metadata must remain untouched. Only presentation
    // values for known upstream brand labels are overlaid in the generated release.
    for (const entry of dictionary.strings || []) {
      if (typeof entry.en !== 'string' || brandLabel(entry.en) === entry.en) continue;
      const original = typeof entry[language] === 'string' ? entry[language] : entry.en;
      entry[language] = brandLabel(original);
    }
    return dictionary;
  }

  if (typeof document === 'undefined' && typeof module === 'object' && module.exports) {
    module.exports = { brandLabel, brandTranslations };
    return;
  }
  function isExcluded(element) {
    if (element?.closest?.(PROTECTED)) return true;
    // Summary and inventory rows contain user data; change only the agent version field.
    const value = element?.closest?.('#p10html .row > :not(:first-child), #p18html .row > :not(:first-child), .at-summary-row > :not(:first-child)');
    const label = value?.parentElement?.firstElementChild?.textContent?.trim() || '';
    return !!value && !/^(?:Mesh\s*Agent|AT-Connect Agent)$/i.test(label);
  }
  function updateText(node) {
    if (!node.parentElement || isExcluded(node.parentElement)) return;
    if (node.parentElement.tagName === 'OPTION' && !node.parentElement.hasAttribute('value')) return;
    // Do not relabel licenses, actual upstream project links or user-entered values.
    const link = node.parentElement.closest('a[href]');
    if (link && /(?:github\.com\/ylianst\/meshcentral|meshcommander\.com\/meshcentral2|meshcentral\.com\/(?:info|credits|license))/i.test(link.getAttribute('href') || '')) return;
    const value = brandLabel(node.nodeValue);
    if (value !== node.nodeValue) node.nodeValue = value;
  }
  function updateAttributes(element) {
    if (isExcluded(element)) return;
    for (const attr of LABEL_ATTS) {
      // Only a button's visible caption is a value; form values and option IDs are data.
      if (attr === 'value' && !element.matches('input[type="button"],input[type="submit"],input[type="reset"]')) continue;
      const current = element.getAttribute(attr);
      if (current === null) continue;
      const value = brandLabel(current);
      if (value !== current) element.setAttribute(attr, value);
    }
  }
  function scan(root) {
    if (!root?.isConnected) return;
    if (root.nodeType === Node.TEXT_NODE) { updateText(root); return; }
    if (root.nodeType !== Node.ELEMENT_NODE || isExcluded(root)) return;
    updateAttributes(root);
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node.nodeType === Node.ELEMENT_NODE && isExcluded(node)
          ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    let node;
    while ((node = walker.nextNode())) {
      if (node.nodeType === Node.TEXT_NODE) updateText(node);
      else updateAttributes(node);
    }
  }
  function install() {
    // Native dialogs, translation output, and agent core names arrive dynamically.
    // Batch only changed subtrees; do not rewrite whole DOM or innerHTML on every event.
    const pending = new Set();
    let scheduled = false;
    function flush() {
      scheduled = false;
      const batch = [...pending];
      pending.clear();
      const roots = new Set(batch);
      for (const node of batch) {
        if (!node.isConnected) continue;
        let parent = node.parentNode, covered = false;
        while (parent) {
          if (roots.has(parent)) { covered = true; break; }
          parent = parent.parentNode;
        }
        if (!covered) scan(node);
      }
    }
    function queue(node) {
      if (!node || (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.TEXT_NODE)) return;
      const element = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
      if (isExcluded(element)) return;
      pending.add(node);
      if (!scheduled) {
        scheduled = true;
        requestAnimationFrame(flush);
      }
    }
    scan(document.body);
    const title = document.querySelector('title');
    if (title) scan(title);
    const observer = new MutationObserver(records => {
      for (const record of records) {
        if (record.type === 'childList') for (const node of record.addedNodes) queue(node);
        else queue(record.target);
      }
    });
    observer.observe(document.body, {
      subtree: true, childList: true, characterData: true,
      attributes: true, attributeFilter: LABEL_ATTS
    });
    if (title) observer.observe(title, { subtree: true, childList: true, characterData: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install, { once: true });
  else install();
})();
