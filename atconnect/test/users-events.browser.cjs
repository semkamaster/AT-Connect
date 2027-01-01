// Browser regression using native template markup/renderers and synthetic data.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const root=path.resolve(__dirname,'../..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const native=read('views/default3.handlebars');
const masthead=native.slice(native.indexOf('<div id="masthead"'),native.indexOf('<div class="sidebar flex-column" id="page_leftbar">'));
const rail='<nav class="at-rail"><div class="at-rail-mark">AT</div>'+['Devices','Users','Events','Files','Server'].map(id=>'<div class="at-rail-group" data-menu="LeftMenuMy'+id+'"><button class="at-rail-button">'+id[0]+'</button></div>').join('')+'</nav>';
const markup=native.slice(native.indexOf('<div id=p3 style="display:none">'),native.indexOf('<div id=p10 style="display:none">'));
const eventFns=native.slice(native.indexOf('function eventMouseHover(e, over)'),native.indexOf('function p3showReportDialog()'));
const userFns=native.slice(native.indexOf('function updateUsers()'),native.indexOf('function p3usersGroupActionFunction()'));
const script=read('atconnect/scripts/management-panels.js');
const consoleScript=read('atconnect/scripts/console-ui.js');
const profileFns=native.slice(native.indexOf('function initializeUserDropdown()'),native.indexOf('function updateNightModeIcon()'));

const css=['public/styles/bootstrap.css','public/styles/style-bootstrap.css','atconnect/meshcentral-web/public/styles/custom.css'].map(read).join('\n');
const stub=`
var features=0, features2=0, users={}, wssessions={}, currentUser=null, xxcurrentView=4, userViewSettings=null;
var userinfo={_id:'user/demo/admin',siteadmin:0xFFFFFFFF},serverinfo={domainauth:false,emailcheck:true};
var events=[],eventsMessageId={},eventsShortMessageId={},calls=[];
var Q=id=>document.getElementById(id),QH=(id,x)=>Q(id).innerHTML=x,QE=(id,x)=>Q(id).disabled=!x,QV=(id,x)=>Q(id).style.display=x?'':'none';
var EscapeHtml=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
var encodeURIComponentEx=s=>encodeURIComponent(s).replace(/'/g,'%27');
var format=(s,...args)=>s.replace(/\\{(\\d+)\\}/g,(_,i)=>args[i]);
var nobreak=s=>'<nobr>'+s+'</nobr>',nameSort=(a,b)=>a.name.localeCompare(b.name);
var printDate=t=>t.toISOString().slice(0,10),printTime=t=>t.toISOString().slice(11,19),printDateTime=t=>printDate(t)+' '+printTime(t);
var getNodeFromId=id=>({name:'Касса 01',icon:1});
var meshserver={send:msg=>calls.push(['events',msg])};
var userDropdownOpen=false,uiSubmenuOpen=false,logoutControls={name:'Семён Нестеренко очень длинное имя'};
var QS=id=>Q(id).style;
function clickNotificationIcon(){calls.push(['notification']);}

function gotoUser(id){calls.push(['user',id]);}
function gotoDevice(id){calls.push(['device',id]);}
function haltEvent(e){e.preventDefault();e.stopPropagation();}
function showEventDetails(h,mode){calls.push(['details',h,mode]);}
function p3showDownloadEventsDialog(mode){calls.push(['export',mode]);}
function p3usersGroupActionFunction(){calls.push(['group']);}
function showCreateNewAccountDialog(){calls.push(['new']);}
function showUserBroadcastDialog(){calls.push(['broadcast']);}
function p4downloadUserInfo(){calls.push(['users-export']);}
function p4batchAccountCreate(){calls.push(['batch']);}
function onUsersViewSettings(){calls.push(['settings']);}
function showUserAdminDialog(e,id){haltEvent(e);calls.push(['permissions',id]);return false;}
function userChat(e,id){haltEvent(e);calls.push(['chat',id]);return false;}
function showUserAlertDialog(e,id){haltEvent(e);calls.push(['notify',id]);return false;}
function onUserSearchInputChanged(){updateUsers();}
function onUserSearchFocus(){}
function fixture(){
  users[userinfo._id]={_id:userinfo._id,name:'admin',siteadmin:0xFFFFFFFF,otpsecret:1};
  wssessions[userinfo._id]=1;
  for(let i=0;i<70;i++){let id='user/demo/test'+i;users[id]={_id:id,name:'Инженер '+String(i).padStart(2,'0'),email:'long-address-with-many-characters-'+i+'@example.test',siteadmin:i===0?2:i===1?8:i===2?32:0,access:1760000000,emailVerified:i%2===0,links:{'mesh/demo/group':{}}};if(i%3===0)wssessions[id]=2;}
  for(let i=0;i<80;i++)events.push({h:i+1,time:new Date(Date.UTC(2027,0,i<40?1:0,20,Math.floor(i%40),0)).toISOString(),etype:i%2?'relay':'user',username:'Инженер '+i,userid:'user/demo/test'+i,nodeid:'node/demo/test',msg:'Действие '+i+' — очень длинное сообщение журнала событий <test> '.repeat(3)});
  updateUsers();eventsUpdate();show('p4');initializeUserDropdown();updateUserDropdownVisibility();
  Q('notificationCount').style.display='';Q('notificationBadge').textContent='12';
  Q('idleTimeoutNotify').textContent='До отключения остаётся 1 минута';

}
function show(id){QV('p3',id==='p3');QV('p4',id==='p4');}
`;
(async()=>{
 const type=process.env.ATCONNECT_BROWSER==='webkit'?webkit:chromium;
 const opts={headless:true};
 if(process.env.ATCONNECT_BROWSER_EXECUTABLE)opts.executablePath=process.env.ATCONNECT_BROWSER_EXECUTABLE;
 if(type===chromium)opts.args=['--no-sandbox','--disable-dev-shm-usage'];
 const browser=await type.launch(opts);
 try{
  for(const width of [320,390,768,852,1280]){
   const page=await browser.newPage({viewport:{width,height:width===852?390:780},hasTouch:width<900,isMobile:type===webkit&&width<900});
   try{
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.setContent('<!doctype html><html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>'+css+'\n#container{height:100vh;width:100vw;}#column_l{min-height:0;}</style></head><body class="at-ui at-main-view fullscreen night at-winter-theme '+(width<900?'is-mobile':'')+'"><div id=container>'+masthead+rail+'<div id=column_l>'+markup+'</div></div><script>'+stub+'\n'+eventFns+'\n'+userFns+'\n'+profileFns+'\n'+consoleScript+'\n'+script+'\nfixture();</script></body></html>');
    await page.waitForFunction(()=>document.querySelectorAll('#p4 .at-user-row').length===71 && Q('p5').classList.contains('at-storage-ready') && Q('p6').classList.contains('at-server-ready'));
    assert.equal(await page.locator('#p4 .at-user-online').count(),25);
    const checkProfile=async ()=>{
      const rect=await page.locator('#userDropdownButton').boundingBox();
      const bell=await page.locator('#notificationCount').boundingBox();
      assert.ok(rect && rect.x>=0 && rect.x+rect.width<=width && rect.height===38,JSON.stringify(rect));
      assert.ok(bell && bell.x>=0 && bell.x+bell.width<=rect.x+1,JSON.stringify(bell));
      if(width<=800) {
        assert.equal(await page.locator('#userDropdownName').isVisible(),false);
        const last=await page.locator('.at-rail-group').last().boundingBox();
        assert.ok(last.x+last.width<=bell.x+1, JSON.stringify({last,bell}));
      }else {
        assert.equal(await page.locator('#userDropdownName').isVisible(),true);
      }
      await page.locator('#userDropdownButton').click();
      const menu=await page.locator('#userDropdownMenu').boundingBox();
      assert.ok(menu&&menu.x>=0&&menu.x+menu.width<=width+1,JSON.stringify(menu));
      await page.locator('.userDropdownUISettings').click();
      await page.waitForFunction(()=>Q('uiSubmenu').style.display==='block'&&Q('uiSubmenu').style.opacity==='1');
      const sub=await page.locator('#uiSubmenu').boundingBox();
      assert.ok(sub&&sub.x>=0&&sub.x+sub.width<=width+1,JSON.stringify(sub));
      await page.locator('#userDropdownButton').click();
    };
    await checkProfile();

    assert.equal(await page.locator('#p4 .at-user-self input').isDisabled(),true);
    assert.equal(await page.locator('#UsersGroupActionButton').isDisabled(),true);
    await page.locator('#UsersSelectAllButton').click();
    assert.equal(await page.locator('#p4 input.UserCheckbox:checked').count(),70);
    assert.equal(await page.locator('#UsersGroupActionButton').isEnabled(),true);
    await page.locator('#UsersGroupActionButton').click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'group');
    await page.locator('#UsersSelectAllButton').click();
    assert.equal(await page.locator('#p4 input.UserCheckbox:checked').count(),0);
    await page.locator('#p4 .at-users-more summary').click();
    assert.equal(await page.locator('#p4MobileUserBatchCreate').isVisible(),false);
    await page.getByRole('button',{name:'Экспорт пользователей'}).click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'users-export');
    await page.locator('#UserSearchInput').fill('name:инженер 00');
    await page.locator('#UserSearchInput').press('a');await page.locator('#UserSearchInput').press('Backspace');
    await page.waitForFunction(()=>document.querySelectorAll('#p4 .at-user-row').length===1);
    await page.locator('#p4 .at-user-profile > .baricon').click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'user');
    await page.getByRole('link',{name:'Чат',exact:true}).click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'chat');
    await page.getByRole('link',{name:'Уведомить',exact:true}).click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'notify');
    await page.locator('#p4 .at-user-role a').click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'permissions');
    await page.evaluate(()=>{serverinfo.domainauth=true;updateUsers();});
    assert.equal(await page.locator('#UserNewAccountButton').isVisible(),false);
    await page.evaluate(()=>{serverinfo.domainauth=false;Q('UserSearchInput').value='';updateUsers();});
    await page.waitForFunction(()=>document.querySelectorAll('#p4 .at-user-row').length===71);
    const fits=()=>page.evaluate(()=>{let e=Q('column_l');return {w:e.clientWidth,sw:e.scrollWidth,h:e.clientHeight,sh:e.scrollHeight}});
    let size=await fits();assert.ok(size.sw<=size.w+1,JSON.stringify(size));assert.ok(size.sh>size.h);
    if(process.env.ATCONNECT_SCREENSHOTS&&[390,1280].includes(width))await page.screenshot({path:'/tmp/at-users-'+width+'.png'});
    await page.evaluate(()=>Q('column_l').scrollTop=Q('column_l').scrollHeight);
    assert.ok(await page.locator('#p4 .at-user-row').last().evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
    await page.evaluate(()=>{show('p3');Q('column_l').scrollTop=0;});
    await page.waitForFunction(()=>document.querySelectorAll('#p3 .at-event-entry').length===80);
    await checkProfile();
    assert.equal(await page.locator('#p3 .at-event-day').count(),2);
    assert.equal(await page.locator('#p3 .at-event-message').count(),80);
    size=await fits();assert.ok(size.sw<=size.w+1,JSON.stringify(size));assert.ok(size.sh>size.h);
    await page.locator('#p3filterevents').selectOption('relaylog');
    assert.equal(await page.evaluate(()=>calls.at(-1)[1].filter),'relaylog');
    await page.locator('#p3limitdropdown').selectOption('250');
    assert.equal(await page.evaluate(()=>calls.at(-1)[1].limit),250);
    await page.getByRole('button',{name:'Обновить',exact:true}).click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'events');
    await page.getByText('↓ Экспорт',{exact:true}).click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'export');
    await page.locator('#p3 .at-event-entry').first().press('Enter');
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'details');
    await page.locator('#p3 .at-event-message a').first().click();
    assert.equal(await page.evaluate(()=>calls.at(-1)[0]),'user');
    if(process.env.ATCONNECT_SCREENSHOTS&&[390,1280].includes(width))await page.screenshot({path:'/tmp/at-events-'+width+'.png'});
    await page.evaluate(()=>Q('column_l').scrollTop=Q('column_l').scrollHeight);
    assert.ok(await page.locator('#p3 .at-event-entry').last().evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight+1));
    await page.evaluate(()=>{events=events.slice(0,2);eventsUpdate();});
    await page.waitForFunction(()=>document.querySelectorAll('#p3 .at-event-entry').length===2);
    assert.equal(await page.locator('#p3 .at-events-count span').last().innerText(),'Показано: 2');
    await page.evaluate(()=>{show('none');document.body.classList.remove('at-main-view');document.body.classList.add('at-device-view');});
    await checkProfile();
    await page.evaluate(()=>{Q('notificationCount').style.display='none';Q('idleTimeoutNotify').textContent='';});
    const noBell=await page.locator('#userDropdownButton').boundingBox();
    assert.ok(noBell&&noBell.x+noBell.width<=width&&noBell.x>=0);
    await page.locator('#userDropdownButton').press('Enter');
    assert.ok(await page.locator('#userDropdownMenu').isVisible());
    await page.locator('#userDropdownButton').press('Enter');
    await page.evaluate(()=>{document.body.classList.add('fulldesk');});
    assert.equal(await page.locator('#masthead').isVisible(),false);
    
    await page.waitForFunction(()=>!document.body.classList.contains('at-management-view'));
    assert.deepEqual(errors,[]);
    console.log(type.name(),width,'OK');
   } finally {await page.close();}
  }
 } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
