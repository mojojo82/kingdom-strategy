/* v2134: a picture of every ranking list with made-up players (OD=outdir/ VW= VH= QUICK=1 skips the Arena). Headless, NOT a phone. */
const fs=require("fs"),path=require("path"),ROOT=path.join(__dirname,"../.."),{chromium}=require(process.env.PW_PATH||"playwright");
const G=fs.readFileSync(ROOT+"/test/index.html","utf8"),FAKE=fs.readFileSync(ROOT+"/dev/tests/fakefb.js","utf8"),store={},call=require(ROOT+"/dev/tests/fnrunner.js")(store),C=require(ROOT+"/functions/core.js"),Ref=require(ROOT+"/functions/referee.js"),R="envs/test/",OUT=process.env.OD||"/tmp/";
const names=["Ragna","Olivia","NightShark","Yuki07","lena_94","JustWolf","mateo.27","silentwolf42","Chill_Fox","anaxo"],tags=["STWD","EMBR","TIDE"];
(async()=>{
 const today=Math.floor(Date.now()/864e5);
 store[R+"config/so"]={start:{"*":{day:today-1,v:1}}};
 const list=Array.from({length:60},(_,i)=>{const n=names[i%10]+(i>9?Math.floor(i/10):""),t=tags[i%3],o="bot_t_"+i;const sv=Ref.botSave(R,i%4,{name:n,aid:null,tag:t,now:Date.now()});store[R+"players/"+o+"/save/main"]=sv.save||sv;return {o,n,t,tier:i%4,p:300000+i*9000,pw:300000+i*9000,ap:1000+((i*37)%400)}});
 store[R+"bots/config"]={on:true,startAt:Date.now()-864e5,applied:0};store[R+"bots/index"]={list};
 const b=await chromium.launch({args:["--no-sandbox","--use-gl=swiftshader","--enable-webgl","--ignore-gpu-blocklist"]}),errs=[],ctx=await b.newContext({viewport:{width:+(process.env.VW||430),height:+(process.env.VH||932)},deviceScaleFactor:2});
 await ctx.exposeFunction("__fbstore",(op,k,v)=>{if(op==="set")store[k]=JSON.parse(v);else if(op==="del")delete store[k];return JSON.stringify(store)});await ctx.exposeFunction("__fbcall",call);
 await ctx.route(/mojojo82\.github\.io/,require(ROOT+"/dev/tests/siteroute.js")(G));await ctx.route(/gstatic\.com\/firebasejs\/.*firebase-app-compat\.js/,r=>r.fulfill({status:200,contentType:"application/javascript",body:FAKE}));
 await ctx.route(/gstatic\.com\/firebasejs\/.*(auth|firestore|functions)-compat\.js/,r=>r.fulfill({status:200,contentType:"application/javascript",body:""}));await ctx.route(/fonts\.(googleapis|gstatic)\.com|accounts\.google/,r=>r.abort());
 const P=await ctx.newPage();P.on("pageerror",e=>errs.push(e.message));const W=ms=>P.waitForTimeout(ms),ev=(f,a)=>P.evaluate(f,a);
 const shot=async n=>{await ev(()=>document.querySelectorAll(".ks-update,#ksUpdate,#ksUpdBanner").forEach(e=>e.remove()));await P.screenshot({path:OUT+n+".png"});console.log(n)};
 await P.goto("https://mojojo82.github.io/kingdom-strategy/test/",{timeout:180000});await P.waitForSelector("#ksAuth .box",{timeout:120000});
 await P.fill("#ksE","rk"+process.pid+"@test.dev");await P.fill("#ksP","secret123");await P.click("#ksUp");await P.waitForSelector("#ksN",{timeout:120000});await P.fill("#ksN","Mitsu");await P.click("#ksGo");await W(9000);
 if(process.env.FRAMES)await ev(()=>{const F=Object.keys(AVATAR_FRAME_ART);game.state.avatarFrame=F[0];window.__tf=(id,i)=>{ownerProfileCache[id]={name:null,avatar:AVATAR_DEFAULTS[i%AVATAR_DEFAULTS.length],frame:F[i%F.length],at:Date.now()+9e9}};const o=rkFaceHtml;rkFaceHtml=(id,n)=>{if(id!==PLAYER_ID&&id.startsWith("bot_")){const i=+id.replace(/\D/g,"")||0;if(i%4!==3){const a="x"+id;__tf(a,i);return o(a,n)}}return o(id,n)}});
 const T=async(n,f)=>{try{await f()}catch(e){console.log("ERR",n,e.message.slice(0,300))}};
 const uid=await ev(()=>PLAYER_ID);
 if(!process.env.QUICK)await T("arena",async()=>{await ev(()=>{const st=game.state;["gareth","roran","kessa","lyra","sera"].forEach(k=>{const h=st.heroes[k]=st.heroes[k]||{};h.owned=true;h.level=40;h.stars=3});st.conquestRoster=["gareth","roran","kessa","lyra","sera"];persist();try{cloudSyncNow(true)}catch(e){}setScreen("more","arena");arenaView="leaderboard";renderArena()});
  for(let i=0;i<60&&!await ev(()=>document.querySelectorAll("#arenaCard .mka-row").length>3);i++)await W(300);await W(2000);await shot("arena_ladder");
  await ev(()=>{evWinOpen("arena")});await W(2500);await ev(()=>{const x=document.querySelector("#evWin .evw-lb");if(x)x.scrollIntoView({block:"center"})});await W(500);await shot("arena_event");await ev(()=>evWinClose())});
 await T("so",async()=>{await ev(()=>{setScreen("world")});await W(2500);await ev(()=>{game.soAdd("mon",8);return soSync({cfg:1}).then(()=>soSync({board:1}))});await ev(()=>soOpen());await W(3000);await P.click('#soWin [data-so="tab:1"]');await W(1800);await shot("so");await ev(()=>soClose())});
 await T("boss",async()=>{const k=await ev(()=>game.evWeekNow());for(let i=0;i<14;i++)store[R+"bosslb/w"+k+"/p/bot_t_"+i]={name:names[i%10]+(i>9?"1":""),tag:tags[i%3],dmg:762160-i*48211,lv:17-i};store[R+"bosslb/w"+k+"/p/"+uid]={name:"Mitsu",tag:"XEN",dmg:437026,lv:9};
  await ev(()=>{EVB.lb=null;EVB.sub="rank";evWinOpen("br")});await W(3000);await shot("boss");await ev(()=>evWinClose())});
 await T("ally",async()=>{await ev(()=>{setScreen("more","alliance")});await W(1200);await ev(()=>createAlliance("Xenon","XEN"));for(let i=0;i<40&&!await ev(()=>!!(ALLY.my&&ALLY.my.aid));i++){await ev(()=>window.__fbNotify&&window.__fbNotify());await W(250)}
  await ev(async(names)=>{const aid=ALLY.my.aid;for(let i=0;i<10;i++){await cloudDb.doc(allyPath("alliances/"+aid+"/members/bot_hb_"+i)).set({rank:[4,4,3,3,3,2,2,2,1,1][i],name:names[i],power:420000-i*21311,th:4+i%4,joinedAt:Date.now()-864e5*i});await cloudDb.doc(allyPath("alliances/"+aid+"/seen/bot_hb_"+i)).set({t:Date.now()-i*36e5})}},names);
  for(let i=0;i<6;i++){await ev(()=>window.__fbNotify&&window.__fbNotify());await W(250)}
  await ev(()=>{setScreen("world");setScreen("more","alliance")});await W(2000);await ev(()=>document.querySelector("#alliancePanel [data-ah='tab'][data-t='members']").click());await W(1500);await shot("members")});
 await T("siege",async()=>{await ev((names)=>{const now=Date.now(),d={},nm={};names.forEach((n,i)=>{d["bot_hb_"+i]=8400000-i*730000;nm["bot_hb_"+i]=n});d[PLAYER_ID]=5100000;nm[PLAYER_ID]="Mitsu";
   sgPickHunt=function(){};sgTick=function(){};const f=()=>{SG.aid=ALLY.my.aid;SG.hid="h1";SG.hunts=[{id:"h1",start:now-6e5,end:now+12e5,by:"Mitsu",x:50,y:50}];SG.hunt={start:now-6e5,end:now+12e5,dmg:d,names:nm,total:Object.values(d).reduce((a,b)=>a+b,0),last:[{by:"Ragna",n:4,hit:1240000}]}};window.__sg=f;f();evWinOpen("sg");f();evWinRender(true)},names);await W(2500);
   console.log(await ev(()=>{__sg();evWinRender(true);const x=[...document.querySelectorAll("#evWin .evw-sgbox .t")].map(e=>e.textContent);const t=[...document.querySelectorAll("#evWin .evw-sgbox .t")].find(e=>/Damage ranking/.test(e.textContent));if(t)t.parentNode.scrollIntoView({block:"center"});return EVW.tab+" "+x.join("|")}));await W(500);await shot("siege")});
 console.log("errs",errs.slice(0,5));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
