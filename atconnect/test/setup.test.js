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
    assert.throws(() => setup(root, false, true, true, true));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});
