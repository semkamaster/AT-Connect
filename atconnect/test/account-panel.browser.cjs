// Optional browser regression: real account template and native renderer, fixture data only.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const root = path.resolve(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root,p),'utf8');
const native = read('views/default3.handlebars');
const start=native.indexOf('<div id=p2 style="display:none">');
const end=native.indexOf('<div id=p10 style="display:none">',start);
assert.ok(start>=0&&end>start);
const markup=native.slice(start,end);
const accountFns=native.slice(native.indexOf('function updateMeshes()'),native.indexOf('function p2removeLoginToken(e, tokenUser)'));
const script=read('atconnect/scripts/management-panels.js');
const css=['public/styles/bootstrap.css','public/styles/style-bootstrap.css','atconnect/meshcentral-web/public/styles/custom.css'].map(read).join('\n');
const rail='<nav class="at-rail"><div class="at-rail-mark">AT</div>'+['Devices','Users','Events','Files','Server'].map(id=>'<div class="at-rail-group"><button class="at-rail-button">'+id[0]+'</button></div>').join('')+'</nav>';
const masthead='<div id="masthead" class="masthead-container"><div class="masthead-right"><div class="user-menu-container"><div id="userDropdown"><div id="userDropdownButton" data-at-initial="a"><span id="userDropdownName">admin</span></div><div id="userDropdownMenu"></div></div></div></div></div>';
const stub=`
var meshes={},meshcount=0,loginTokens=[],features2=0x80, calls=[];
var Q=id=>document.getElementById(id),QH=(id,x)=>Q(id).innerHTML=x,QV=(id,v)=>Q(id).style.display=v?'':'none';
var EscapeHtml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
var encodeURIComponentEx=s=>encodeURIComponent(s).replace(/'/g,'%27'),nameSort=(a,b)=>a.name.localeCompare(b.name);
var format=(s,...args)=>s.replace(/\\{(\\d+)\\}/g,(_,i)=>args[i]),printDateTime=t=>t.toISOString();
function GetMeshRights(m){return m.rights;}
for(const k of ['account_manageImage','account_managePhone','account_manageAuthEmail','account_manageAuthApp','account_manageAuthDuo','account_manageHardwareOtp','account_managePushAuthDev','account_manageMessaging','account_manageOtp','account_viewPreviousLogins','account_showVerifyEmail','account_enableNotifications','account_showLocalizationSettings','account_showAccountNotifySettings','account_showChangeEmail','account_showChangePassword','account_showDeleteAccount','account_createLoginToken','account_showThemesSwitcher','showIconCustomization','account_createMesh','p2removeLoginToken','gotoMesh'])window[k]=(...args)=>{calls.push([k,...args.filter(x=>typeof x==='string')]);return false;};
function fixture(){
 for(let i=0;i<30;i++){let id='mesh/demo/'+i;meshes[id]={_id:id,name:'Торговая точка '+String(i).padStart(2,'0')+' — длинное название группы & <тест>',rights:i%3===0?0xFFFFFFFF:i%3===1?0:8};}
 loginTokens=[{name:'Сервисный токен',tokenUser:'login-token-very-long-name-0123456789',expire:Date.UTC(2027,0,10)}];
 updateMeshes();updateLoginTokens();
 QV('p2AccountSecurity',true);
 for(const id of ['managePhoneNumber1','manageEmail2FA','manageDuoApp','managePushAuthDev','manageMessaging1','manageOtp'])QV(id,false);
 QV('authAppSetupCheck',true);QV('authKeySetupCheck',false);
 QV('accountEnableNotificationsSpan',true);QV('accountChangeEmailAddressSpan',true);QV('accountCustomIconsSpan',true);
 QH('p2nextPasswordUpdateTime',' - Reset in 2 days.');
 QV('p2createMeshLink1',true);QV('p2',true);
}
`;
(async()=>{
  const engine=process.env.ATCONNECT_BROWSER==='webkit'?webkit:chromium;
  const opts={headless:true};
  if(process.env.ATCONNECT_BROWSER_EXECUTABLE)opts.executablePath=process.env.ATCONNECT_BROWSER_EXECUTABLE;
  if(engine===chromium)opts.args=['--no-sandbox','--disable-dev-shm-usage'];
  const browser=await engine.launch(opts);
  try{
    for(const width of [320,390,768,852,1280,2048]){
      const page=await browser.newPage({viewport:{width,height:width===852?390:820},hasTouch:width<900,isMobile:engine===webkit&&width<900});
      try{
        const errors=[];page.on('pageerror',e=>errors.push(e.message));
        await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'</style></head><body class="at-ui fullscreen night at-winter-theme '+(width<900?'is-mobile':'')+'"><div id=container>'+masthead+rail+'<div id=column_l>'+markup+'</div></div><script>'+stub+'\n'+accountFns+'\n'+script+'\nfixture();</script></body></html>');
        await page.waitForFunction(()=>Q('p2').classList.contains('at-account-ready')&&document.querySelectorAll('#p2 .at-account-group-card').length===30);
        assert.ok(await page.locator('#p2AccountSecurity').isVisible());
        assert.ok(await page.locator('#authAppSetupCheck').isVisible());
        assert.equal(await page.locator('#authKeySetupCheck').isVisible(),false);
        assert.equal(await page.locator('#manageEmail2FA').isVisible(),false);
        assert.equal(await page.locator('#p2 .at-account-count').innerText(),'Групп: 30');
        assert.equal(await page.locator('[id="p2createMeshLink1"]').count(),1);
        assert.equal(await page.locator('#p2AccountPassActions').isVisible(),true);
        assert.ok(await page.locator('#p2 .at-account-avatar-fallback').isVisible());
        await page.evaluate(()=>{Q('userDropdownName').textContent='Семён';});
        await page.waitForFunction(()=>document.querySelector('#p2 .at-account-avatar').dataset.initial==='С');
        await page.evaluate(()=>{Q('p2AccountImage').src='data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" fill="green"/></svg>';});
        await page.waitForFunction(()=>!document.querySelector('#p2 .at-account-avatar').classList.contains('at-account-avatar-fallback'));
        await page.evaluate(()=>{Q('p2AccountImage').src='images/user-256.png';Q('userDropdownName').textContent='admin';});
        await page.waitForFunction(()=>document.querySelector('#p2 .at-account-avatar').classList.contains('at-account-avatar-fallback'));
        assert.ok(await page.locator('#p2nextPasswordUpdateTime').isVisible());
        const fits=()=>page.evaluate(()=>{const el=Q('column_l');return {w:el.clientWidth,sw:el.scrollWidth,h:el.clientHeight,sh:el.scrollHeight};});
        let size=await fits();assert.ok(size.sw<=size.w+1,JSON.stringify(size));assert.ok(size.sh>size.h);
        if(process.env.ATCONNECT_SCREENSHOTS&&[390,1280,2048].includes(width)) {
          await page.screenshot({path:'/tmp/at-account-'+width+'.png'});
          await page.locator('.at-account-groups').evaluate(el=>el.scrollIntoView({block:'start'}));
          await page.screenshot({path:'/tmp/at-account-groups-'+width+'.png'});
        }
        await page.getByText('Приложение-аутентификатор',{exact:true}).click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'account_manageAuthApp');
        await page.getByText('Изменить пароль',{exact:true}).click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'account_showChangePassword');
        await page.getByText('Удалить учётную запись',{exact:true}).click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'account_showDeleteAccount');
        await page.getByText('Изменить фото',{exact:true}).click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'account_manageImage');
        await page.getByRole('button',{name:'Создать группу'}).click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'account_createMesh');
        await page.locator('#p2logintokens a[role="button"]').click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'p2removeLoginToken');
        await page.evaluate(()=>Q('column_l').scrollTop=Q('column_l').scrollHeight);
        assert.ok(await page.locator('#p2 .at-account-group-card').last().evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
        await page.locator('#p2 .at-account-group-card').last().click();
        assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'gotoMesh');
        // Native changes remain authoritative after the restyling.
        await page.evaluate(()=>{QV('p2AccountPassActions',false);QV('accountEnableNotificationsSpan',false);QV('p2createMeshLink1',false);});
        assert.equal(await page.getByText('Изменить пароль',{exact:true}).isVisible(),false);
        assert.equal(await page.getByText('Удалить учётную запись',{exact:true}).isVisible(),false);
        assert.equal(await page.getByRole('button',{name:'Создать группу'}).isVisible(),false);
        await page.evaluate(()=>{QV('p2AccountImageFrame',false);QV('p2AccountSecurity',false);QV('p2AccountActions',false);loginTokens=[];updateLoginTokens();});
        for(const id of ['p2AccountImageFrame','p2AccountSecurity','p2AccountActions','p2logintokens'])assert.equal(await page.locator('#'+id).isVisible(),false);
        await page.evaluate(()=>{meshes={};updateMeshes();QV('p2createMeshLink2',false);});
        await page.waitForFunction(()=>document.querySelector('#p2 .at-account-count').textContent==='Групп: 0');
        assert.ok(await page.locator('#p2noMeshFound').isVisible());
        assert.equal(await page.locator('#p2createMeshLink2').isVisible(),false);
        await page.evaluate(()=>{QV('p2',false);QV('p5',true);});
        await page.waitForFunction(()=>document.body.classList.contains('at-management-view'));
        await page.evaluate(()=>QV('p5',false));
        await page.waitForFunction(()=>!document.body.classList.contains('at-management-view'));
        assert.deepEqual(errors,[]);
        console.log(engine.name(),width,'OK');
      }finally{await page.close();}
    }
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
