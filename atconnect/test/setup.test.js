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
    assert.ok(content.includes('function winterSeason'));
    assert.ok(content.includes('function setupStorage'));
    assert.ok(content.includes('function setupServer'));
    assert.ok(content.includes('function setupUsers'));
    assert.ok(content.includes('function setupEvents'));
    assert.ok(content.includes('function setupAccount'));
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

const transfer = require('../scripts/server-file-transfer');

test('private server file transfer uses the native agent download without browser file bytes', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'atconnect-library-'));
  try {
    const domain = { id: '', url: '/' };
    const user = { _id: 'user//tech', domain: '', siteadmin: 8, name: 'tech', links: {} };
    const node = { _id: 'node//pos', meshid: 'mesh//stores', mtype: 2 };
    const accountRoot = path.join(root, 'domain', 'user-tech');
    const groupRoot = path.join(root, 'domain', 'mesh-stores');
    fs.mkdirSync(accountRoot, { recursive: true });
    fs.mkdirSync(groupRoot, { recursive: true });
    fs.writeFileSync(path.join(accountRoot, 'Artix.deb'), 'package');
    fs.writeFileSync(path.join(groupRoot, 'Driver.exe'), 'driver');
    let dispatched, cookie, rights = 8, groupRights = 32;
    const agent = { authenticated: 2, remoteaddr: '192.0.2.1', agentInfo: { agentId: 6 },
      send: data => { dispatched = JSON.parse(data); } };
    const web = {
      filespath: root, users: { [user._id]: user }, meshes: { [node.meshid]: {} }, userGroups: {},
      wsagents: { [node._id]: agent }, destroyedSessions: {}, webCertificateFullHashs: { '': 'certificate-hash' },
      parent: { meshAgentsArchitectureNumbers: { 6: { platform: 'linux' }, 4: { platform: 'win32' } },
        loginCookieEncryptionKey: Buffer.alloc(32), encodeCookie: data => { cookie = data; return 'encrypted-token'; } },
      GetNodeWithRights: (d, u, id, callback) => callback(id === node._id ? node : null, rights, true),
      getServerFilePath: (u, d, source) => {
        const parts = source.split('/');
        const owner = parts.slice(0, 3).join('/');
        const base = owner === u._id ? accountRoot : owner === node.meshid && groupRights ? groupRoot : null;
        return base && { fullpath: path.join(base, ...parts.slice(3)), name: parts.length > 3 ? parts.at(-1) : '' };
      }
    };
    const request = { nodeid: node._id, source: user._id + '/Artix.deb', folder: '/tmp/distributives' };
    const queued = await transfer.queueTransfer(web, domain, user, request, 'session', '192.0.2.2');
    assert.equal(queued.name, 'Artix.deb');
    assert.equal(dispatched.action, 'wget');
    assert.equal(dispatched.path, '/tmp/distributives/Artix.deb');
    assert.equal(dispatched.urlpath, '/agentdownload.ashx?c=encrypted-token');
    assert.equal(dispatched.overwrite, false);
    assert.equal(dispatched.createFolder, false);
    assert.equal(dispatched.servertlshash, Buffer.from('certificate-hash').toString('hex'));
    assert.equal(cookie.nid, node._id);
    assert.equal(cookie.a, 'atconnect-library');
    assert.match(cookie.once, /^[a-f0-9]{32}$/);
    assert.equal(fs.readFileSync((await transfer.resolveDownload(web, domain, cookie, '192.0.2.1')).fullpath, 'utf8'), 'package');
    await assert.rejects(transfer.resolveDownload(web, domain, cookie, '192.0.2.9'), { status: 403 });
    web.destroyedSessions[user._id + '/session'] = true;
    await assert.rejects(transfer.resolveDownload(web, domain, cookie, '192.0.2.1'), { status: 403 });
    delete web.destroyedSessions[user._id + '/session'];
    rights = 0x408;
    await assert.rejects(transfer.resolveDownload(web, domain, cookie, '192.0.2.1'), { status: 403 });
    await assert.rejects(transfer.queueTransfer(web, domain, user, request, 'session', '192.0.2.2'), { status: 403 });
    rights = 8;
    fs.writeFileSync(path.join(accountRoot, 'Artix.deb'), 'changed package');
    await assert.rejects(transfer.resolveDownload(web, domain, cookie, '192.0.2.1'), { status: 409 });
    fs.symlinkSync(path.join(groupRoot, 'Driver.exe'), path.join(accountRoot, 'escape.exe'));
    await assert.rejects(transfer.resolveSource(web, domain, user, user._id + '/escape.exe'), { status: 403 });
    await assert.rejects(transfer.resolveSource(web, domain, user, user._id + '/../mesh-stores/Driver.exe'), { status: 400 });
    await assert.rejects(transfer.resolveSource(web, domain, user, 'user/other/tech/Artix.deb'), { status: 400 });
    await assert.rejects(transfer.resolveSource(web, domain, user, 'user//other/Artix.deb'), { status: 403 });
    agent.agentInfo.agentId = 4;
    await transfer.queueTransfer(web, domain, user, { ...request, source: node.meshid + '/Driver.exe', folder: 'C:\\Temp', overwrite: true }, 'session', '192.0.2.2');
    assert.equal(dispatched.path, 'C:\\Temp\\Driver.exe');
    assert.equal(dispatched.overwrite, true);
    groupRights = 0;
    await assert.rejects(transfer.resolveDownload(web, domain, cookie, '192.0.2.1'), { status: 403 });
    groupRights = 32;
    web.meshes[node.meshid].consent = 32;
    await assert.rejects(transfer.queueTransfer(web, domain, user, { ...request, folder: 'C:\\Temp' }, 'session', '192.0.2.2'), { status: 412 });
    web.meshes[node.meshid].consent = 0;
    web.userGroups['ugrp//staff'] = { links: { [node._id]: {} }, consent: 4 };
    user.links['ugrp//staff'] = {};
    await assert.rejects(transfer.authorizeTarget(web, domain, user, node._id), { status: 412 });
    delete user.links['ugrp//staff'];
    agent.authenticated = 0;
    await assert.rejects(transfer.authorizeTarget(web, domain, user, node._id), { status: 409 });
    user.siteadmin = 0;
    await assert.rejects(transfer.resolveSource(web, domain, user, request.source), { status: 403 });
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('server delivery constructs paths for the endpoint OS, not the server OS', () => {
  assert.equal(transfer.targetPath('win32', 'D:/Distrib/', 'setup.exe').path, 'D:\\Distrib\\setup.exe');
  assert.equal(transfer.targetPath('linux', '/tmp', 'package.deb').path, '/tmp/package.deb');
  for (const folder of ['C:', 'C:Temp', '\\\\server\\share', 'C:\\Temp\\..', 'C:\\Temp:stream']) {
    assert.throws(() => transfer.targetPath('win32', folder, 'setup.exe'), { status: 400 });
  }
  assert.throws(() => transfer.targetPath('win32', 'C:\\Temp', 'aux.txt'), { status: 400 });
  assert.throws(() => transfer.targetPath('linux', '/tmp/../etc', 'package.deb'), { status: 400 });
  assert.throws(() => transfer.targetPath('linux', '/tmp', '../package.deb'), { status: 400 });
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


test('New Year theme follows the season and honors the browser opt-out', () => {
  const { winterSeason, winterEnabled } = require('../scripts/winter-theme');
  const date = (year, month, day) => new Date(year, month - 1, day, 12);
  assert.equal(winterSeason(date(2026, 12, 19)), null);
  assert.equal(winterSeason(date(2026, 12, 20)), '2027');
  assert.equal(winterSeason(date(2027, 1, 1)), '2027');
  assert.equal(winterSeason(date(2027, 1, 14)), '2027');
  assert.equal(winterSeason(date(2027, 1, 15)), null);
  assert.equal(winterEnabled(date(2027, 1, 1), null), true);
  assert.equal(winterEnabled(date(2027, 1, 1), '2027'), false);
  assert.equal(winterEnabled(date(2027, 1, 15), null), false);
  assert.equal(winterEnabled(date(2027, 12, 20), '2027'), true);
});
