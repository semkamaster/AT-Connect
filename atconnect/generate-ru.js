'use strict';

// Use the upstream translator with minification disabled for the release build.
const fs = require('node:fs');
const path = require('node:path');
const Module = require('node:module');
const os = require('node:os');
const { brandTranslations } = require('./scripts/branding-ui');

const root = path.resolve(__dirname, '..');
const translatorPath = path.join(root, 'translate', 'translate.js');
const original = fs.readFileSync(translatorPath, 'utf8');
const setting = 'var minifyLib = 2;';
if (!original.includes(setting)) throw new Error('Review the upstream translator settings');
const translator = new Module(translatorPath, module);
translator.filename = translatorPath;
translator.paths = Module._nodeModulePaths(path.dirname(translatorPath));
translator._compile(original.replace(setting, 'var minifyLib = 0;'), translatorPath);

const views = path.join(root, 'views');
const files = fs.readdirSync(views)
  .filter(name => name.endsWith('.handlebars'))
  .map(name => path.join(views, name));
// Keep upstream translation keys and license notices intact. Overlay only visible Russian labels.
const dictionary = brandTranslations(JSON.parse(fs.readFileSync(path.join(root, 'translate', 'translate.json'), 'utf8')));
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'atconnect-translations-'));
const brandedFile = path.join(temporary, 'translate.json');
fs.writeFileSync(brandedFile, JSON.stringify(dictionary));
translator.exports.startEx([
  process.execPath, translatorPath, 'translate', 'ru',
  brandedFile, ...files, '--subdir:translations'
]).then(() => {
  for (const name of ['default3_ru.handlebars', 'login2_ru.handlebars']) {
    const output = fs.readFileSync(path.join(views, 'translations', name), 'utf8');
    if (!/[А-Яа-яЁё]/.test(output)) throw new Error('Russian translation missing: ' + name);
  }
}).catch(error => { console.error(error); process.exitCode = 1; }).finally(() => fs.rmSync(temporary, { recursive: true, force: true }));
