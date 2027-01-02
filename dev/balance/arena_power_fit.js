/* v2225: how the Arena power weights were found: accounts with shuffled weapons, Sword, skills, research, gear and equipped weapons fight on the server engine for 95 s; arena_power_fit.py reads the files and fits the weights.
   node dev/balance/arena_power_fit.js 11 (and 23, 37), then python3 dev/balance/arena_power_fit.py (columns "now" = the number the game shows). */
const vm=require("vm"),fs=require("fs"),Ref=require("../../functions/referee.js"),R="envs/test/";const E=Ref.engine(R),J=x=>JSON.parse(JSON.stringify(x));
let seed=+process.argv[2]||11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const pcs=JSON.parse(vm.runInContext("JSON.stringify(Object.keys(GOV_GEAR_PIECES).map(k=>[k,GOV_GEAR_PIECES[k].pct.length]))",E));
const P=[];for(let i=0;i<240;i++){const d=[3,7,10,14,20,30,45,60][i%8],t=(i>>3)%4,s=Ref.botSave(R,t,{owner:"bot_g"+i,day:d,name:"b"});delete s.isBot;delete s.heroBonus;
 const f=.5+rnd()*1.2,g=rnd()*2;Object.keys(s.weaponLevels).forEach(k=>s.weaponLevels[k]=Math.max(1,Math.min(50,Math.round(s.weaponLevels[k]*f))));["atk","hp","def"].forEach(k=>s.training[k]=Math.round(s.training[k]*g));
 const nw=rnd()*4|0;s.equippedWeapons=s.equippedWeapons.slice(0,nw);
 const sk=1+(rnd()*5|0);Object.keys(s.heroes).forEach(k=>s.heroes[k].skillLevels.conquest=[sk,sk,sk]);
 const depth=rnd()<.25?0:rnd();const ty=1+(rnd()*3|0);s.fortressTech=J(vm.runInContext("(function(){var T=fortressTreeByType("+ty+"),m="+(ty>1?"{_type:"+ty+"}":"{}")+";Object.keys(T).forEach(function(k){m[k]=Math.round(T[k].maxLevel*"+depth+"*"+"1)});return m})()",E));
 let gear=null;if(rnd()<.5){gear={};const q=rnd();pcs.forEach(([k,n])=>gear[k]=Math.floor(q*n*.6))}
 const o=Ref.arenaDefOpp(R,s,gear,"b");const fb=J(vm.runInContext("fortressBonusFrom("+JSON.stringify(o.fortressTech)+")",E));
 let hl=0;o.roster.forEach(k=>{hl+=vm.runInContext("heroPowerLevel("+JSON.stringify(o.heroes[k])+")",E)});
 const gp=o.bonus.gear||{};P.push({s,o,gear,ap:Ref.arenaPower(R,s),bn:(o.bonus.atk+o.bonus.hp+o.bonus.def)/3,hl,n:o.roster.length,ft:ty,dep:depth,sk,gr:((gp.cannon||0)+(gp.fortHp||0)+(gp.heroAtk||0)+(gp.heroSkill||0))/4,w:Object.values(o.weapons).reduce((a,b)=>a+b,0),nw,fb})}
const F=[];P.sort((a,b)=>a.hl*(1+a.bn/100)-b.hl*(1+b.bn/100));const t0=Date.now();for(let q=0;Date.now()-t0<95000;q++){const i=rnd()*P.length|0,j=Math.max(0,Math.min(P.length-1,i+Math.round((rnd()-.5)*60)));if(i===j)continue;const r=Ref.arenaFight(R,P[i].s,P[i].gear,P[j].o,"f"+q,430,237,null);F.push([i,j,r.winner==="player"?1:r.winner==="ai"?0:.5])}
fs.writeFileSync("/tmp/arena_power_fit_"+process.argv[2]+".json",JSON.stringify({P:P.map(({s,o,gear,...x})=>x),F}));console.log(P.length,F.length,JSON.stringify(P[100].fb),P.map(p=>p.gr).sort((a,b)=>b-a)[5])
