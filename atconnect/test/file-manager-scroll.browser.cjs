// Optional layout regression: install Playwright locally, then run this script.
// ATCONNECT_BROWSER=webkit selects the WebKit engine (default: chromium).
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const playwright = require('playwright');
const root = path.resolve(__dirname, '../..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const template = read('views/default3.handlebars');
const start = template.indexOf('<div id=p13 style="display:none">');
const end = template.indexOf('<div id=p14 style="display:none">', start);
assert(start >= 0 && end > start, 'Native files template must be present');
const native = template.slice(start, end);
const styles = ['public/styles/bootstrap.css', 'public/styles/style-bootstrap.css',
    'atconnect/meshcentral-web/public/styles/custom.css'].map(read).join('\n');
const panel = '<div id="container"><div class="at-rail">AT-Connect</div>' +
    '<div id="masthead"></div><div id="topbar" style="display:none"></div>' +
    '<div id="column_l" class="room4submenu"><div class="at-device-header">' +
    '<div class="at-device-top"><button class="at-back">←</button><div class="at-device-heading"><strong>POS</strong><div>В сети</div></div>' +
    '<div class="at-device-actions"><button>Действия</button></div></div><div class="at-device-tabs">' +
    '<label class="at-device-section-picker">Раздел <select><option>Файлы</option></select></label></div></div>' +
    native + '<div id="column_l_bottomgap"></div></div><div id="footer"></div></div>';

async function fixture(page) {
    await page.setContent('<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1"><style>' +
        styles + '</style><body class="at-ui at-device-view at-files-view is-mobile fullscreen nofooter night">' + panel + '</body>');
    await page.evaluate(() => {
        window.currentNode = window.filesNode = { _id: 'node//test', name: 'POS', conn: 1, mtype: 2, agent: { id: 4 } };
        window.xxcurrentView = 13;
        window.files = { State: 3, contype: 1 };
        window.userinfo = { siteadmin: 8 };
        window.features = 0;
        window.filetree = { f: { personal: { t: 1, f: { 'example.txt': { t: 3, s: 123 } } } } };
        window.isWindowsNode = () => true;
        window.p13filetree = { path: 'C:', dir: {} };
        window.p13filetreelocation = ['C:'];
        const Q = id => document.getElementById(id);
        Q('p13').style.display = '';
        Q('p13title').style.display = 'none';
        Q('p13Connectspan').style.display = 'none';
        Q('p13Connectsspan').style.display = 'none';
        Q('p13pathrow').style.display = '';
        Q('p13Status').textContent = 'Подключено';
        Q('p13UploadButton').disabled = false;
        Q('p13FolderUp').disabled = false;
        Q('p13currentpath').innerHTML = '<a>Root</a> / <a>C:</a>';
        Q('p13filetable').style.height = 'calc(100vh - 219px)'; // native adjustPanels()
        Q('p13files').innerHTML = Array.from({ length: 50 }, (_, i) =>
            '<div id="row' + i + '" class="filelist" file="999"><input file="999" name="fd" class="fcb" type="checkbox" value="' + i +
            '"><span class="fsize">01.01.2027, 13:20:00</span><span>n/a</span><span title="Каталог ' + (i + 1) +
            '"><div class="fileIcon2"></div><a>Каталог ' + (i + 1) + '</a></span></div>').join('');
    });
    await page.addScriptTag({ path: path.join(root, 'atconnect/scripts/file-manager-ui.js') });
    await page.locator('#p13.at-files-ready .at-file-controls').waitFor({ state: 'visible' });
}
async function checkBottom(page) {
    const result = await page.evaluate(() => {
        const col = document.querySelector('#column_l'), pane = document.querySelector('#p13');
        const last = document.querySelector('#row49');
        // The server pane now follows the last device row on mobile.
        last.scrollIntoView({ block: 'end' });
        const viewport = col.getBoundingClientRect(), row = last.getBoundingClientRect();
        return {
            scrolled: col.scrollTop > 0,
            visible: row.top >= viewport.top && row.bottom <= viewport.bottom + 1,
            unclipped: getComputedStyle(pane).overflow === 'visible',
            horizontalOverflow: col.scrollWidth - col.clientWidth
        };
    });
    assert(result.scrolled && result.visible && result.unclipped && result.horizontalOverflow <= 1, JSON.stringify(result));
    await page.locator('#column_l').evaluate(e => e.scrollTop = 0);
    assert(await page.locator('#p13FolderUp').isVisible());
}
(async () => {
    const engine = process.env.ATCONNECT_BROWSER || 'chromium';
    assert(['chromium', 'webkit'].includes(engine), 'Select chromium or webkit');
    const executablePath = process.env.ATCONNECT_BROWSER_EXECUTABLE || undefined;
    const browser = await playwright[engine].launch({ headless: true, executablePath });
    try {
        const page = await browser.newPage({ viewport: { width: 393, height: 675 }, isMobile: true, hasTouch: true });
        await fixture(page);
        for (const [width, height] of [[320,568],[375,667],[393,675],[430,820],[768,900],[667,375],[852,393]]) {
            await page.setViewportSize({ width, height });
            await checkBottom(page);
        }
        // The desktop layout keeps its independently scrolling table.
        await page.setViewportSize({ width: 1280, height: 900 });
        await page.evaluate(() => document.body.classList.remove('is-mobile'));
        const left = await page.locator('.at-device-pane').boundingBox();
        const right = await page.locator('.at-server-pane').boundingBox();
        assert(left.x + left.width <= right.x && left.y === right.y);
        await page.locator('.at-library-row').click();
        await page.locator('.at-library-row').click();
        assert(await page.locator('.at-library-send').isEnabled());
        await page.locator('.at-library-overwrite input').check();
        await page.evaluate(() => window.p13filetreelocation.push('Dist'));
        await page.waitForFunction(() => !document.querySelector('.at-library-overwrite input').checked);
        const desktop = await page.evaluate(() => {
            const table = document.querySelector('#p13filetable');
            table.scrollTop = table.scrollHeight;
            const bottom = document.querySelector('#row49').getBoundingClientRect().bottom;
            return getComputedStyle(table).overflowY === 'auto' &&
                table.scrollTop > 0 && bottom <= table.getBoundingClientRect().bottom + 1;
        });
        assert(desktop, 'Desktop file list must retain its own scroll');
        await page.evaluate(() => document.body.classList.add('is-mobile'));
        await page.setViewportSize({ width: 393, height: 675 });
        if (engine === 'chromium') {
            await page.locator('#column_l').evaluate(e => e.scrollTop = 600);
            const cdp = await page.context().newCDPSession(page);
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 170, y: 580 }] });
            for (let y = 560; y >= 200; y -= 30) {
                await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 170, y }] });
                await page.waitForTimeout(25);
            }
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            await page.waitForTimeout(350);
            assert(await page.locator('#column_l').evaluate(e => e.scrollTop) > 650, 'Touch swipe scrolls the directory');
        }
        await page.evaluate(() => {
            document.querySelector('#p13').style.display = 'none';
            document.body.classList.remove('at-files-view');
        });
        assert.equal(await page.locator('#p13').isVisible(), false, 'Native tab hiding must remain intact');
        console.log(engine + ': file scrolling regression passed (50 rows, seven screen sizes)');
    } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
