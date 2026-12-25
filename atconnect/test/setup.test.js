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
    assert.equal(cfg.domains[''].title, 'atconnect');
    assert.equal(cfg.domains[''].agentCustomization.serviceName, 'atconnect');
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
