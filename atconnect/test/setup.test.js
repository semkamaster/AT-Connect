const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setup } = require('../scripts/setup');

test('preserves settings and backs up files on repeated setup', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atconnect-test-'));
  try {
    const data = path.join(root, 'meshcentral-data');
    fs.mkdirSync(data);
    fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({
      settings: { port: 4443 }, domains: { '': { title: 'Old' } }
    }));
    const result = setup(root);
    setup(root);
    const cfg = JSON.parse(fs.readFileSync(result.config));
    assert.equal(cfg.settings.port, 4443);
    assert.equal(cfg.domains[''].title, 'AT-connect');
    assert.equal(cfg.domains[''].agentCustomization.serviceName, 'atconnect');
    assert.equal(cfg.domains[''].agentCustomization.displayName, 'AT-connect');
    assert.equal(cfg.domains[''].agentCustomization.fileName, 'AT-connect');
    assert.equal(cfg.domains[''].agentCustomization.installText, 'Install AT-connect');
    assert.equal(cfg.domains[''].agentCustomization.backgroundColor, '#2C3037');
    assert.equal(cfg.domains[''].agentCustomization.foregroundColor, '#F3F4F6');
    assert.ok(fs.readdirSync(data).some(f => f.startsWith('config.json.bak-')));
    assert.equal(fs.readFileSync(result.css, 'utf8').split('/* atconnect managed theme start */').length, 2);
    assert.ok(fs.existsSync(path.join(root, 'meshcentral-web/public/images/atconnect-logo.png')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('requires explicit initialization for a new installation', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atconnect-test-'));
  try {
    assert.throws(() => setup(root));
    assert.ok(fs.existsSync(setup(root, true).config));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('light theme changes only the night mode setting', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atconnect-test-'));
  try {
    const data = path.join(root, 'meshcentral-data');
    fs.mkdirSync(data);
    fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({
      domains: { '': { title: 'atconnect', nightMode: 1 } }, settings: { port: 4443 }
    }));
    const result = setup(root, false, true, true);
    const cfg = JSON.parse(fs.readFileSync(result.config));
    assert.deepEqual(cfg, {
      domains: { '': { title: 'atconnect', nightMode: 2 } }, settings: { port: 4443 }
    });
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('dark theme preserves custom scripts and installs console and logo assets once', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atconnect-test-'));
  try {
    const data = path.join(root, 'meshcentral-data');
    const scripts = path.join(root, 'meshcentral-web/public/scripts');
    fs.mkdirSync(data, { recursive: true });
    fs.mkdirSync(scripts, { recursive: true });
    fs.writeFileSync(path.join(data, 'config.json'), JSON.stringify({ domains: { '': { title: 'Existing' } } }));
    const js = path.join(scripts, 'custom.js');
    fs.writeFileSync(js, 'window.existing = true;');
    setup(root, false, true, false, true);
    setup(root, false, true, false, true);
    const cfg = JSON.parse(fs.readFileSync(path.join(data, 'config.json')));
    assert.equal(cfg.domains[''].title, 'Existing');
    assert.equal(cfg.domains[''].nightMode, 1);
    const content = fs.readFileSync(js, 'utf8');
    assert.ok(content.includes('window.existing = true;'));
    assert.equal(content.split('/* atconnect managed console start */').length, 2);
    const images = path.join(root, 'meshcentral-web/public/images');
    const png = fs.readFileSync(path.join(images, 'atconnect-logo.png'));
    const svg = fs.readFileSync(path.join(images, 'atconnect-logo.svg'), 'utf8');
    assert.ok(svg.includes('data:image/png;base64,' + png.toString('base64')));
    assert.ok(content.includes('at-device-header'));
    assert.ok(content.includes('at-grouped-devices'));
    assert.ok(content.includes('function brandLabel'));
    assert.ok(content.includes('function countFileEntries'));
    assert.throws(() => setup(root, false, true, true, true));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('agent maintenance actions use native messages for the selected online device', () => {
  const { agentConsoleCapabilities, agentConsoleAction } = require('../scripts/console-ui');
  const node = { _id: 'node/demo/pos', conn: 1 };
  const full = agentConsoleCapabilities(15, node, node, -1, 2, '1', false);
  assert.equal(full.canUpdate, true);
  assert.equal(full.canRestart, true);
  assert.equal(full.agentChannel, true);
  assert.deepEqual(agentConsoleAction('update', full, full), { action: 'updateAgents', nodeids: [node._id] });
  assert.deepEqual(agentConsoleAction('restart', full, full), { action: 'msg', type: 'console', nodeid: node._id, value: 'service restart' });
  const consoleOnly = agentConsoleCapabilities(15, node, node, 16, 2, '1', false);
  assert.equal(consoleOnly.canUpdate, false);
  assert.equal(agentConsoleAction('update', consoleOnly, full), null);
  assert.equal(agentConsoleAction('update', full, consoleOnly), null);
  assert.equal(consoleOnly.canRestart, true);
  const noRights = agentConsoleCapabilities(15, node, node, 8, 2, '1', false);
  assert.equal(agentConsoleAction('restart', full, noRights), null);
  const offline = { ...node, conn: 16 };
  for (const denied of [
    agentConsoleCapabilities(15, offline, offline, -1, 2, '2', false),
    agentConsoleCapabilities(15, node, node, -1, 0, '1', false),
    agentConsoleCapabilities(115, node, 'server', -1, 2, '1', false),
    agentConsoleCapabilities(15, node, { _id: 'node/demo/other' }, -1, 2, '1', false)
  ]) {
    assert.equal(denied.canRestart, false);
    assert.equal(denied.canUpdate, false);
    assert.equal(denied.agentChannel, false);
    assert.equal(agentConsoleAction('restart', full, denied), null);
  }
  const other = { ...node, _id: 'node/demo/other' };
  const switched = agentConsoleCapabilities(15, other, other, -1, 2, '1', false);
  assert.equal(agentConsoleAction('restart', full, switched), null);
  assert.equal(agentConsoleCapabilities(15, node, node, -1, 2, '2', false).agentChannel, false);
  assert.equal(agentConsoleCapabilities(15, node, node, -1, 2, '1', true).agentChannel, false);
  assert.equal(agentConsoleAction('unknown', full, full), null);
});

test('AT-Connect branding changes presentation names but preserves technical identifiers', () => {
  const { brandLabel } = require('../scripts/branding-ui');
  const cases = [
    ['MeshCore v6', 'AT-Connect Core v6'],
    ['Mesh Agent Console', 'AT-Connect Agent Console'],
    ['MeshCentral Version', 'AT-Connect Version'],
    ['Обновление MeshAgent', 'Обновление AT-Connect Agent'],
    ['MeshCentral Ассистент для Windows', 'Ассистент агента для Windows'],
    ['MeshCentral Router Links', 'TCP Router Links'],
    ['Mesh Ретранслятор', 'Ретранслятор агента'],
    ['Remote Mesh User', 'Remote Device User'],
    ['Состояние Mesh-агента', 'Состояние агента AT-Connect'],
    ['MeshCentral.', 'AT-Connect.'],
    ['MeshAgent.exe', 'MeshAgent.exe'],
    ['MeshCentralRouter.exe', 'MeshCentralRouter.exe'],
    ['meshagent', 'meshagent'],
    ['chmod +x meshagent', 'chmod +x meshagent'],
    ['/opt/meshcentral/meshcentral.js', '/opt/meshcentral/meshcentral.js'],
    ['meshcentral-data', 'meshcentral-data'],
    ['MeshCentralServerUpdate', 'MeshCentralServerUpdate'],
    ['https://meshcentral.com/meshcentral', 'https://meshcentral.com/meshcentral'],
    ['MeshCommander JSON', 'MeshCommander JSON'],
    ['Copyright MeshCentral', 'Copyright MeshCentral'],
    ['fork of MeshCentral', 'fork of MeshCentral']
  ];
  for (const [source, expected] of cases) {
    assert.equal(brandLabel(source), expected, source);
    assert.equal(brandLabel(expected), expected, 'idempotent: ' + expected);
  }
});

test('release translation overlay preserves lookup keys and technical text', () => {
  const { brandTranslations } = require('../scripts/branding-ui');
  const dictionary = { strings: [
    { en: 'MeshCentral Version', ru: 'Версия MeshCentral', xloc: ['default3'] },
    { en: 'Mesh Agent', ru: 'Mesh Agent' },
    { en: 'Connect using MeshAgent remote desktop', ru: 'Подключиться с помощью MeshAgent' },
    { en: 'APK version of the MeshAgent' },
    { en: 'chmod +x meshagent', ru: 'chmod +x meshagent' },
    { en: 'Copyright MeshCentral', ru: 'Copyright MeshCentral' }
  ] };
  const expectedKeys = dictionary.strings.map(entry => entry.en);
  brandTranslations(dictionary);
  assert.deepEqual(dictionary.strings.map(entry => entry.en), expectedKeys);
  assert.deepEqual(dictionary.strings[0], { en: 'MeshCentral Version', ru: 'Версия AT-Connect', xloc: ['default3'] });
  assert.equal(dictionary.strings[1].ru, 'AT-Connect Agent');
  assert.equal(dictionary.strings[2].ru, 'Подключиться с помощью AT-Connect Agent');
  assert.equal(dictionary.strings[3].ru, 'APK version of the AT-Connect Agent');
  assert.equal(dictionary.strings[4].ru, 'chmod +x meshagent');
  assert.equal(dictionary.strings[5].ru, 'Copyright MeshCentral');
});

test('file manager summary counts native file checkboxes without changing selection', () => {
  const { countFileEntries } = require('../scripts/file-manager-ui');
  const entries = [
    { kind: '999', checked: false },
    { kind: 999, checked: true },
    { kind: '3', checked: true },
    { kind: 3, checked: false }
  ];
  const original = JSON.stringify(entries);
  assert.deepEqual(countFileEntries(entries), { folders: 2, files: 2, selected: 2, total: 4 });
  assert.equal(JSON.stringify(entries), original);
  assert.deepEqual(countFileEntries([]), { folders: 0, files: 0, selected: 0, total: 0 });
  assert.equal(countFileEntries([{ kind: '999', checked: true }]).selected, 1);
});

test('file manager tracks the native agent redirect State through connection and disconnect', () => {
  const { fileSessionConnected } = require('../scripts/file-manager-ui');
  const redirect = { State: 0 };
  assert.equal(fileSessionConnected(redirect), false);
  redirect.State = 1;
  assert.equal(fileSessionConnected(redirect), false);
  redirect.State = 2;
  assert.equal(fileSessionConnected(redirect), false);
  redirect.State = 3;
  assert.equal(fileSessionConnected(redirect), true);
  assert.equal(fileSessionConnected({ state: 3 }), false);
  redirect.State = 0;
  assert.equal(fileSessionConnected(redirect), false);
  assert.equal(fileSessionConnected(null), false);
});
