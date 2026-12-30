'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function createList() {
  const elements = new Map();
  function element() {
    return {
      children: [], classList: { add() {} }, handlers: {},
      setAttribute() {},
      append(...children) { for (const child of children) { this.children.push(child); if (child.id) elements.set(child.id, child); } },
      addEventListener(name, fn) { this.handlers[name] = fn; }
    };
  }
  const title = element();
  elements.set('p1title', title);
  elements.set('xdevices', element());
  const document = {
    readyState: 'complete',
    getElementById: id => elements.get(id),
    createElement: element,
    addEventListener() {}
  };
  let tick, created = 0;
  const window = {
    xxcurrentView: 1, nodes: [{ conn: 1 }, { conn: 0 }, { conn: 2 }],
    userinfo: { siteadmin: 0 }, NodeStateStr() {},
    account_createMesh() { created++; },
    setInterval(fn) { tick = fn; }, addEventListener() {}
  };
  const source = fs.readFileSync('scripts/device-layout.js', 'utf8');
  const controls = source.slice(source.indexOf('// Device list controls'));
  vm.runInNewContext(controls, { document, window, MutationObserver: class { observe() {} } });
  return { elements, window, tick: () => tick(), created: () => created };
}

test('device counts and connection status follow native device data', () => {
  const { elements, window, tick } = createList();
  const stats = elements.get('at-device-list-stats');
  assert.deepEqual(stats.children.map(n => n.textContent), ['2 в сети', '1 не в сети', '3 всего']);
  assert.equal(window.NodeStateStr({ conn: 1 }), 'В сети');
  assert.equal(window.NodeStateStr({ conn: 0 }), 'Не в сети');
  window.nodes.push({ conn: 0 });
  tick();
  assert.deepEqual(stats.children.map(n => n.textContent), ['2 в сети', '2 не в сети', '4 всего']);
});

test('group creation uses the native dialog and respects permissions', () => {
  const { elements, window, tick, created } = createList();
  const add = elements.get('at-add-device-group');
  assert.equal(add.hidden, false);
  add.handlers.click();
  assert.equal(created(), 1);
  window.userinfo.siteadmin = 64;
  tick();
  assert.equal(add.hidden, true);
  window.userinfo.siteadmin = 0xFFFFFFFF;
  tick();
  assert.equal(add.hidden, false);
});
