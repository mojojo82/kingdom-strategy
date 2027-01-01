/* What a pack of items adds to power (Harley, 1 Jan 2027: a playtester pack worth +10M). Gives the items to saved free-player accounts in the real game and spends them all at once.
   SNAP=DIR node dev/balance/f2p_power.js 30 first (the accounts), then: SNAPDIR=DIR SN=d1_0,d07,d14 node dev/balance/pack_power.js dev/balance/packs_playtest.json   (V=1 = details) */
const fs=require("fs");const {chromium}=require("playwright");const ROOT=require("path").join(__dirname,"../..");
const SN=(process.env.SN||"d1_0,d07,d14").split(",");const SETS=JSON.parse(fs.readFileSync(process.argv[2],"utf8"));
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME_PATH,args:["--no-sandbox"]});const c=await b.newContext({viewport:{width:430,height:932}});
await c.route(/mojojo82\.github\.io/,require(ROOT+"/dev/tests/siteroute.js")(fs.readFileSync(ROOT+"/test/index.html","utf8")));
await c.route(/gstatic|googleapis|accounts\.google/,r=>r.abort());const p=await c.newPage();p.on("pageerror",e=>console.error("ERR",e.message));await p.goto("https://mojojo82.github.io/kingdom-strategy/test/",{waitUntil:"domcontentloaded"});await p.waitForTimeout(5000);
if(process.env.CQ)await p.evaluate(n=>{window.__CQ=n},+process.env.CQ);const ALL={};
for(const sn of SN){ALL[sn]=[];for(let rep=0;rep<(+process.env.REPS||1);rep++){const save=fs.readFileSync((process.env.SNAPDIR||"/tmp/rt/snN")+"/"+sn+".json","utf8");const out=await p.evaluate(([save,SETS])=>{
 const H=HERO_DEFS,res=[];
 const spend=(items)=>{const sv=JSON.parse(save);let t=(sv.lastProductionAt||Date.now())+1000;const g=createGame({now:()=>t,mapSize:5,seed:1,combatSeed:777});g.loadState(JSON.parse(save));const s=g.state;
  const fin=()=>{try{g.equipBest&&g.equipBest();}catch(e){}};
  const grow=()=>{const own=()=>Object.keys(s.heroes).filter(k=>s.heroes[k].owned&&H[k].class!=="governor");
   Object.keys(H).forEach(k=>{if(!s.heroes[k].owned&&!H[k].vipOnly&&H[k].class!=="governor")try{g.recruitHero(k)}catch(e){}});
   [["ufrag_legendary","Legendary"],["ufrag_epic","Epic"],["ufrag_rare","Rare"]].forEach(([id,tier])=>{for(let n=0;n<400&&g.giCount(id)>0;n++){const L=g.ufragHeroes(tier).filter(k=>g.heroFragsToMax(k)>0).sort((a,b)=>g.heroFragsToMax(a)-g.heroFragsToMax(b));if(!L.length)break;if(!g.useGear(id,1,L[0]).ok)break;}});
   Object.keys(H).forEach(k=>{if(!s.heroes[k].owned&&!H[k].vipOnly&&H[k].class!=="governor")try{g.recruitHero(k)}catch(e){}});
   own().forEach(k=>{for(let n=0;n<40;n++)if(!g.starUpHero(k).ok)break;});
   const five=own().sort((a,b)=>s.heroes[b].level*10+s.heroes[b].stars-s.heroes[a].level*10-s.heroes[a].stars);
   for(let n=0;n<8000;n++){const lo=five.filter(k=>s.heroes[k].level<H[k].maxLevel).sort((a,b)=>s.heroes[a].level-s.heroes[b].level)[0];if(!lo||!g.levelUpHero(lo).ok)break;}
   for(let n=0;n<2000;n++){let best=null;own().forEach(k=>["conquest","expedition"].forEach(grp=>{const lv=s.heroes[k].skillLevels&&s.heroes[k].skillLevels[grp];if(!lv)return;const nm=grp==="conquest"&&H[k].conquestSkills?H[k].conquestSkills.length:3;for(let i=0;i<nm;i++){if(lv[i]>=5||(g.heroSkillLocked&&g.heroSkillLocked(k,lv[i])))continue;const c=g.heroSkillCost(lv[i]);if(!best||c<best.c)best={k,grp,i,c};}}));if(!best||!g.levelUpHeroSkill(best.k,best.grp,best.i).ok)break;}
   if((s.weaponTickets||0)>0)g.weaponDraw(s.weaponTickets);
   for(let n=0;n<60&&g.giCount("chest_weapon")>0;n++){const w=WEAPON_DEFS.filter(w=>!w.visualOnly&&w.rarity==="Legendary")[0];if(!w||!g.useGear("chest_weapon",1,w.id).ok)break;}
   WEAPON_DEFS.forEach(w=>{for(let n=0;n<60;n++)if(!g.levelUpWeapon(w.id).ok)break;});
   ["chest_eq_4","chest_eq_3","chest_eq_2"].forEach(id=>{for(let n=0;n<200&&g.giCount(id)>0;n++){const r=g.useGear(id,1);if(!r.ok){if(r.reason==="inventory_full"){g.equipBest();g.dismantleUpTo(3);continue;}break;}if(n%10===9){g.equipBest();g.dismantleUpTo(2);}}});g.equipBest();
   if(items.energon)for(let n=0;n<40000;n++){const r=g.forgeOnce();if(!r.ok){if(r.reason==="inventory_full"){g.equipBest();g.dismantleUpTo(2);continue;}break;}}g.equipBest();
   if(s.training)for(let n=0;n<3000;n++){const t=s.training,k=["atk","hp","def"].sort((a,b)=>t[a]-t[b])[0];if(!g.trainUpgrade(k).ok)break;if(g.trainInfo().msReady)g.trainClaimMilestone();}};
  grow();const P0=g.governorPower();const b0=g.powerBreakdown();
  const left=Object.assign({},items);Object.keys(items).forEach(k=>{if(/^(hr_)/.test(k))return;if(k==="tickets"){s.weaponTickets+=items[k];return;}if(['food','wood','stone','gold'].includes(k)){s.resources[k]=(s.resources[k]||0)+items[k];return;}g.grantCat(k,items[k]);});grow();
  /* time: hours of speedups, used by the best first */
  let used={};const add=(t0)=>{t=t0;};
  let hR=(items.hr_research||0)*3600,hT=(items.hr_training||0)*3600,hB=(items.hr_build||0)*3600;
  if(hR){for(let n=0;n<3000;n++){if(s.researchQueue){const need=(s.researchQueue.finishAt-t)/1000;if(need>hR)break;hR-=Math.max(0,need);s.researchQueue.finishAt=t;t+=20;g.tick();if(s.researchQueue)break;}
    const fk=Object.keys(FORTRESS1_TREE).map(k=>({k,lv:((s.fortressTech||{})[k]||0)+1})).filter(x=>x.lv<=FORTRESS1_TREE[x.k].maxLevel).sort((a,b)=>fortressNodeCost(a.k,a.lv)-fortressNodeCost(b.k,b.lv));let ok=false;for(const x of fk)if(g.researchFortress(x.k).ok){ok=true;break;}if(!ok)break;}}
  if(hB){for(let n=0;n<500;n++){const ups=Object.keys(s.buildings).filter(k=>s.buildings[k].upgrading);if(ups.length){const q=s.buildings[ups[0]].upgrading;const need=(q.finishAt-t)/1000;if(need>hB)break;hB-=Math.max(0,need);q.finishAt=t;t+=20;g.tick();continue;}
    let ok=false;for(const k of ["townhall","barracks","archery","stable","academy","farm","sawmill","quarry","goldmine","warehouse","wall","infirmary","commandcenter"]){if(s.buildings[k]&&(k==="townhall"||s.buildings[k].level<s.buildings.townhall.level-2)&&g.startUpgrade(k).ok){ok=true;break;}}if(!ok)break;}}
  let troops0=Object.values(s.troops).reduce((a,x)=>a+x,0),tier=0;
  if(hT){for(let n=0;n<3000;n++){let did=false;for(const bk of ["barracks","archery","stable"]){const bd=s.buildings[bk];if(!bd||bd.level<1)continue;if(bd.queue&&bd.queue.length){const q=bd.queue[bd.queue.length-1];const need=(q.finishAt-t)/1000;if(need>hT)continue;hT-=Math.max(0,need);q.finishAt=t;t+=20;g.tick();did=true;}
     const ti=g.maxTrainableTier(bk);if(ti<1)continue;tier=Math.max(tier,ti);const ty=BUILDING_DEFS[bk].trains,key=ti>1?ty+"_t"+ti:ty,u=g.troopCost(key,1)||{};let m=g.trainCap(bk);Object.keys(u).forEach(r=>{if(u[r]>0)m=Math.min(m,Math.floor((s.resources[r]||0)/u[r]));});if(m>=1&&g.queueTraining(bk,m,ti).ok)did=true;}if(!did)break;}}
  const RK={"Legendary":4,"Epic":3,"Super Rare":2,"Elite":1};s.conquestRoster=Object.keys(s.heroes).filter(k=>s.heroes[k].owned&&H[k].class!=="governor").sort((a,b)=>(s.heroes[b].level*4+s.heroes[b].stars*3+(H[b].rarity==="Legendary"?8:H[b].rarity==="Epic"?4:0))-(s.heroes[a].level*4+s.heroes[a].stars*3+(H[a].rarity==="Legendary"?8:H[a].rarity==="Epic"?4:0))).slice(0,5);
  const wl=WEAPON_DEFS.filter(w=>!w.visualOnly&&g.weaponLevel(w.id)>0&&((s.weaponFrags||{})[w.id]>0||g.weaponLevel(w.id)>1||(s.equippedWeapons||[]).includes(w.id))).sort((a,b)=>(RK[b.rarity]-RK[a.rarity])||g.weaponLevel(b.id)-g.weaponLevel(a.id)).map(w=>w.id);s.equippedWeapons=wl.slice(0,3);
  const P1=g.governorPower(),b1=g.powerBreakdown();const d={};["heroes","fortress","troops","weapons","equipment","sword","buildings","gear"].forEach(k=>{const x=b1[k]-b0[k];if(Math.abs(x)>1e4)d[k]=Math.round(x/1e4)/100;});
  const hl=Object.keys(s.heroes).filter(k=>s.heroes[k].owned&&H[k].class!=="governor").map(k=>k+" "+s.heroes[k].level+"/"+s.heroes[k].stars).join(", ");
  const snap=JSON.stringify(s);setEquipBonus(g.equipTotals ? g.equipTotals() : {}); window.__eqB=Math.round(equipBonus.atk||0); /* bonuses from THIS player's save, as in f2p_power.js */
if (typeof heroBonusTotal === "function") window.heroBonusTotal = function (k) { var st = g.state, tb = 0, wb = 0; if (k === "atk" || k === "hp" || k === "def") { if (st.training) tb = tgBonusOf(st)[k]; if (typeof weaponBonusOf === "function") wb = weaponBonusOf(st); } return (heroBonus[k] || 0) + (equipBonus[k] || 0) + tb + wb; };
let lv=null;if(window.__CQ){const L0=(s.idle.chapter-1)*20+s.idle.levelNum;s.idle.fortressCannonEnabled=true;const marks=[L0];for(let m=1;m<=window.__CQ;m++){for(let i=0;i<6;i++){t+=10000;g.tick();}if(m%30===0)marks.push((s.idle.chapter-1)*20+s.idle.levelNum);}lv=marks;}
  return {snap,wl,lv,eqB:window.__eqB,eqp:b1.equipment,p1:P1/1e6,p0:P0/1e6,gain:Math.round((P1-P0)/1e4)/100,d,hl,leftH:[hR,hT,hB].map(x=>Math.round(x/3600)),left:{valor:Math.round(s.idle.valor),books:s.idle.conquestBooks|0,rp:Math.round(s.researchPoints),ess:s.training.essence},th:s.buildings.townhall.level,tr:Object.values(s.troops).reduce((a,x)=>a+x,0)-troops0,tier,sw:[s.training.atk,s.training.hp,s.training.def],fort:Object.keys(s.fortressTech||{}).filter(k=>k[0]!=="_").reduce((a,k)=>a+s.fortressTech[k],0)};};
 return Object.keys(SETS).map(n=>{try{return [n,spend(SETS[n])];}catch(e){return [n,String(e.stack).slice(0,300)];}});},[save,SETS]);
 ALL[sn].push(Object.fromEntries(out.map(([n,r])=>[n,typeof r==="string"?{err:r}:r])));if(rep)continue;console.log("=== "+sn);out.forEach(([n,r])=>console.log(n.padEnd(22),typeof r==="string"?r:"P0 "+r.p0.toFixed(2)+" GAIN "+r.gain+" "+JSON.stringify(r.d)+(process.env.V?" "+r.hl+" left "+JSON.stringify(r.left)+" sw "+r.sw+" fort "+r.fort+" th "+r.th+" tr "+r.tr+" T"+r.tier+" leftH "+r.leftH:"")));}}
if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(ALL));
await b.close();})().catch(e=>{console.error(e);process.exit(1)});
