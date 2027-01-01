'use strict';
const fs = require('node:fs');
const path = require('node:path');

function setKey(object, key, value) {
  const existing = Object.keys(object).find(k => k.toLowerCase() === key.toLowerCase());
  object[existing ?? key] = value;
}
function getKey(object, key) {
  const existing = Object.keys(object).find(k => k.toLowerCase() === key.toLowerCase());
  return existing === undefined ? undefined : object[existing];
}
function objectAt(object, key) {
  let value = getKey(object, key);
  if (value === undefined) { value = {}; setKey(object, key, value); }
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object at ' + key);
  }
  return value;
}
function setup(root, init = false, themeOnly = false, lightMode = false, darkMode = false) {
  if (lightMode && darkMode) throw new Error('Choose either light mode or dark mode');
  root = path.resolve(root);
  const data = path.join(root, 'meshcentral-data');
  const config = path.join(data, 'config.json');
  const css = path.join(root, 'meshcentral-web', 'public', 'styles', 'custom.css');
  const logo = path.join(root, 'meshcentral-web', 'public', 'images', 'atconnect-logo.png');
  const logoSource = path.join(__dirname, '..', 'meshcentral-web', 'public', 'images', 'atconnect-logo.png');
  const svgSource = path.join(__dirname, '..', 'meshcentral-web', 'public', 'images', 'atconnect-logo.svg');
  const svg = path.join(root, 'meshcentral-web', 'public', 'images', 'atconnect-logo.svg');
  const customJs = path.join(root, 'meshcentral-web', 'public', 'scripts', 'custom.js');
  const uiSource = path.join(__dirname, 'console-ui.js');
  const ui = fs.readFileSync(uiSource, 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'device-layout.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'device-group-tree.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'device-list-layout.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'branding-ui.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'file-manager-ui.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'winter-theme.js'), 'utf8') + '\n' +
    fs.readFileSync(path.join(__dirname, 'management-panels.js'), 'utf8');
  const svgBytes = fs.readFileSync(svgSource);
  const logoBytes = fs.readFileSync(logoSource);
  const source = fs.readFileSync(path.join(__dirname, '..', 'meshcentral-web', 'public', 'styles', 'custom.css'), 'utf8');
  const exists = fs.existsSync(config);
  if (!exists && !init) throw new Error('config.json not found. Use --init only for a new installation.');
  const raw = exists ? fs.readFileSync(config, 'utf8') : '{}';
  const cfg = JSON.parse(raw.replace(/^\uFEFF/, ''));
  if (!cfg || typeof cfg !== 'object' || Array.isArray(cfg)) throw new Error('Invalid config.json');
  if (!themeOnly) {
    const domain = objectAt(objectAt(cfg, 'domains'), '');
    setKey(domain, 'title', 'AT-connect');
    setKey(domain, 'siteStyle', 3);
    const agent = objectAt(domain, 'agentCustomization');
    for (const [key, value] of Object.entries({
      displayName: 'AT-connect', description: 'AT-connect background service',
      companyName: 'atconnect', serviceName: 'atconnect',
      installText: 'Install AT-connect', fileName: 'AT-connect',
      backgroundColor: '#2C3037', foregroundColor: '#F3F4F6'
    })) setKey(agent, key, value);
  }
  if (lightMode) setKey(objectAt(objectAt(cfg, 'domains'), ''), 'nightMode', 2);
  if (darkMode || (init && !exists && !lightMode)) setKey(objectAt(objectAt(cfg, 'domains'), ''), 'nightMode', 1);

  const start = '/* atconnect managed theme start */';
  const end = '/* atconnect managed theme end */';
  const prior = fs.existsSync(css) ? fs.readFileSync(css, 'utf8') : '';
  const jsStart = '/* atconnect managed console start */';
  const jsEnd = '/* atconnect managed console end */';
  const priorJs = fs.existsSync(customJs) ? fs.readFileSync(customJs, 'utf8') : '';
  const jsA = priorJs.indexOf(jsStart), jsB = priorJs.indexOf(jsEnd);
  if ((jsA < 0) !== (jsB < 0) || (jsA >= 0 && jsB < jsA)) throw new Error('Invalid atconnect markers in custom.js');
  const preservedJs = jsA < 0 ? priorJs : priorJs.slice(0, jsA) + priorJs.slice(jsB + jsEnd.length);
  let preserved = prior;
  const a = prior.indexOf(start), b = prior.indexOf(end);
  if ((a < 0) !== (b < 0) || (a >= 0 && b < a)) throw new Error('Invalid atconnect markers in custom.css');
  if (a >= 0) preserved = prior.slice(0, a) + prior.slice(b + end.length);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-') + '-' + process.pid + '-' + require('node:crypto').randomUUID();
  fs.mkdirSync(data, { recursive: true });
  fs.mkdirSync(path.dirname(css), { recursive: true });
  fs.mkdirSync(path.dirname(logo), { recursive: true });
  fs.mkdirSync(path.dirname(customJs), { recursive: true });
  if (exists && (!themeOnly || lightMode || darkMode)) fs.copyFileSync(config, config + '.bak-' + stamp, fs.constants.COPYFILE_EXCL);
  if (fs.existsSync(css)) fs.copyFileSync(css, css + '.bak-' + stamp, fs.constants.COPYFILE_EXCL);
  if (fs.existsSync(customJs)) fs.copyFileSync(customJs, customJs + '.bak-' + stamp, fs.constants.COPYFILE_EXCL);
  if (fs.existsSync(svg) && path.resolve(svg) !== path.resolve(svgSource)) {
    fs.copyFileSync(svg, svg + '.bak-' + stamp, fs.constants.COPYFILE_EXCL);
  }
  if (fs.existsSync(logo) && path.resolve(logo) !== path.resolve(logoSource)) {
    fs.copyFileSync(logo, logo + '.bak-' + stamp, fs.constants.COPYFILE_EXCL);
  }
  if (path.resolve(logo) !== path.resolve(logoSource)) fs.writeFileSync(logo, logoBytes);
  if (path.resolve(svg) !== path.resolve(svgSource)) fs.writeFileSync(svg, svgBytes);
  fs.writeFileSync(css, preserved.trimEnd() + '\n' + start + '\n' + source + '\n' + end + '\n');
  fs.writeFileSync(customJs, preservedJs.trimEnd() + '\n' + jsStart + '\n' + ui + '\n' + jsEnd + '\n');
  if (!themeOnly || lightMode || darkMode) fs.writeFileSync(config, JSON.stringify(cfg, null, 2) + '\n');
  return { config, css };
}
module.exports = { setup };
if (require.main === module) {
  try {
    const args = process.argv.slice(2);
    const i = args.indexOf('--root');
    if (i >= 0 && (!args[i + 1] || args[i + 1].startsWith('--'))) throw new Error('--root requires a directory');
    const result = setup(i >= 0 ? args[i + 1] : path.resolve(__dirname, '..'), args.includes('--init'), args.includes('--theme-only'), args.includes('--light-mode'), args.includes('--dark-mode'));
    console.log('Configured atconnect:', result.config, result.css);
  } catch (err) {
    console.error('Setup failed:', err.message);
    process.exitCode = 1;
  }
}
