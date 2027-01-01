// Optional browser regression. Run after installing playwright and its browsers.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const native = read('views/default3.handlebars');
const markup = native.slice(native.indexOf('<div id=p5 style="display:none">'),native.indexOf('<div id=p10 style="display:none">'));
const files = native.slice(native.indexOf('var filetreelinkpath;'),native.indexOf('function p5createfolder()'));
const server = native.slice(native.indexOf('function updateGeneralServerStats(message)'),native.indexOf('// MyServer Stats',native.indexOf('function updateGeneralServerStats(message)')));
const script = read('atconnect/scripts/management-panels.js');
const css = ['public/styles/bootstrap.css','public/styles/style-bootstrap.css','atconnect/meshcentral-web/public/styles/custom.css'].map(read).join('\n');
const stub = `
var features=0, filetree={}, userinfo={_id:'user/demo/user'}, domainUrl='/',urlargs={}, p5clipboard=null;
window.Q=id=>document.getElementById(id);
window.QH=(id,html)=>Q(id).innerHTML=html;
window.QV=(id,value)=>{if(Q(id))Q(id).style.display=value?'':'none'};
window.QE=(id,value)=>Q(id).disabled=!value;
window.QS=id=>Q(id).style;
window.EscapeHtml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
window.encodeURIComponentEx=s=>encodeURIComponent(s).replace(/'/g,'%27');
window.format=(s,...a)=>s.replace(/\\{(\\d+)\\}/g,(_,i)=>a[i]);
window.round=(n,d)=>Number(n.toFixed(d));
window.printDateTime=()=> '01.01.2027 20:00';
var called=[];
['p5createfolder','p5uploadFile','p5pasteFile','p5renamefile','p5viewfile','p5deletefile','p5downloadButton','p5copyFile','downloadFile'].forEach(k=>window[k]=(...args)=>called.push([k,...args]));
var lastServerStats=null;
function setupGeneralServerStats(){for(const k of ['serverStatCpu','serverStatMemory'])window[k]??={config:{data:{datasets:[{}]}},update(){}};}
function loadFixture(){
  let f={};
  for(let i=0;i<60;i++)f['Пакет '+i+' с длинным названием установщика Frontol.zip']={t:3,s:1024+i,d:Date.now()};
  filetree=setupBackPointers({f:{'user/demo/user':{t:1,n:'My Files',maxbytes:10000000,f:{'Дистрибутивы':{t:2,f},'Public':{t:2,f:{}}}},'mesh/demo/group':{t:4,n:'Магазины Н.Н.',maxbytes:20000000,f:{}}}});
  updateFiles();
  updateGeneralServerStats({cpuavg:[.12,.08,.06],availablemem:3*1024**3,totalmem:4*1024**3,values:{ServerState:{UserAccounts:2,DeviceGroups:6,AgentSessions:4,ConnectedUsers:1,RelaySessions:1},AgentErrorCounters:{InvalidJSON:0,UnknownDeviceGroup:0,DuplicateAgent:0,RelayErrors:0}}});
  Q('p2ServerActionsRestore').style.display='none';
}
function show(id){QV('p5',id==='p5');QV('p6',id==='p6');}
`;
(async()=>{
  const type=process.env.ATCONNECT_BROWSER==='webkit'?webkit:chromium;
  const options={headless:true};
  if(process.env.ATCONNECT_BROWSER_EXECUTABLE)options.executablePath=process.env.ATCONNECT_BROWSER_EXECUTABLE;
  if(type===chromium)options.args=['--no-sandbox','--disable-dev-shm-usage'];
  const browser=await type.launch(options);
  try{
    for(const width of [320,390,768,852,1280]){
      const page=await browser.newPage({viewport:{width,height:width===852?390:780},hasTouch:width<900,isMobile:type===webkit&&width<900});
      try{
        await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'\n#container{height:100vh;width:100vw;display:block!important}#column_l{height:100vh;width:100vw;}</style></head><body class="at-ui at-main-view fullscreen night at-winter-theme '+(width<900?'is-mobile':'')+'"><div id=container><div id=column_l>'+markup+'</div></div><script>'+stub+'\n'+files+'\n'+server+'\n'+script+'\nloadFixture();show("p5");</script></body></html>');
        await page.waitForSelector('#p5.at-storage-ready .at-storage-row');
        await page.getByText('Личные файлы',{exact:true}).click();
        await page.getByText('Дистрибутивы',{exact:true}).click();
        await page.waitForFunction(()=>document.querySelectorAll('#p5 .at-storage-row').length===60);
        assert.equal(await page.locator('#p5currentpath').innerText(),'Хранилища / Личные файлы / Дистрибутивы');
        assert.equal(await page.locator('#p5UploadButton').isEnabled(),true);
        await page.locator('#p5UploadButton').click();
        assert.equal(await page.evaluate(()=>called.at(-1)[0]),'p5uploadFile');
        await page.locator('#p5 .at-storage-row input').first().check();
        await page.locator('#p5 .at-storage-more summary').click();
        await page.locator('#p5CopyButton').click();
        assert.equal(await page.evaluate(()=>called.at(-1)[0]),'p5copyFile');
        const fits=()=>page.evaluate(()=>{const e=Q('column_l');return {w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}});
        let size=await fits(); assert.ok(size.sw<=size.w+1,JSON.stringify(size)); assert.ok(size.sh>size.h);
        await page.evaluate(()=>Q('column_l').scrollTop=Q('column_l').scrollHeight);
        assert.ok(await page.locator('#p5 .at-storage-row').last().isVisible());
        assert.ok(await page.locator('#p5 .at-storage-row').last().evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
        await page.evaluate(()=>{Q('column_l').scrollTop=0;});
        if(process.env.ATCONNECT_SCREENSHOTS&&width===390)await page.screenshot({path:'/tmp/at-storage-mobile.png'});
        await page.locator('#p5FolderUp').click();
        await page.waitForFunction(()=>document.querySelectorAll('#p5 .at-storage-row').length===2);
        await page.getByText('Хранилища',{exact:true}).click();
        assert.equal(await page.locator('#p5UploadButton').isEnabled(),false);
        await page.getByText('Магазины Н.Н.',{exact:true}).click();
        await page.waitForFunction(()=>!document.querySelector('#p5 .at-storage-empty').hidden);
        await page.evaluate(()=>{show('p6'); Q('column_l').scrollTop=0;});
        await page.waitForSelector('#p6.at-server-ready .at-server-group');
        assert.equal(await page.locator('#p2ServerActionsRestore').isVisible(),false);
        assert.ok(await page.locator('#serverMemoryChartView').isVisible());
        assert.equal(await page.locator('#serverStatsTable .at-server-group').count(),2);
        size=await fits(); assert.ok(size.sw<=size.w+1,JSON.stringify(size));
        await page.evaluate(()=>updateGeneralServerStats({cpuavg:[.2,.1,.1],totalmem:4096,freemem:2048,values:{ServerState:{AgentSessions:8}}}));
        await page.waitForFunction(()=>Q('serverStatsTable').querySelector('.at-server-group')?.innerText.includes('8'));
        assert.equal(await page.locator('#serverStatsTable .at-server-group').count(),1);
        if(process.env.ATCONNECT_SCREENSHOTS&&width===390)await page.screenshot({path:'/tmp/at-server-mobile.png'});
        await page.evaluate(()=>{show('p6');QV('p6',false)});
        await page.waitForFunction(()=>!document.body.classList.contains('at-management-view'));
        console.log(type.name(),width,'OK');
      } finally {await page.close();}
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
