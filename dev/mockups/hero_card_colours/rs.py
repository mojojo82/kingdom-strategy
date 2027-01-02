exec(open('mk.py').read().split("OPT=")[0])
P={ # bg, panel, lip, sunk, text, sub, num, green, tabOn, tabOnT, tabOff, tabOffT
'R1':dict(bg='#1d2b4d',p='#2c4070',lip='#131d36',sk='#16223f',t='#ffffff',sub='#c9d6f0',num='#ffcf5e',g='#6fe39a',on='#ffcf5e',ont='#3a2a10',off='#2c4070',offt='#b9c7e6',ttl='#ffe3a3'),
'R2':dict(bg='#4f3c2d',p='#f8f0ea',lip='#bfa891',sk='#e9dccf',t='#4b3728',sub='#7f6955',num='#b8690c',g='#1f8c40',on='#f8f0ea',ont='#4b3728',off='#6d5542',offt='#e6d6c5',ttl='#ffe3a3'),
'R3':dict(bg='#4f3c2d',p='#6a523f',lip='#33261b',sk='#3c2d20',t='#ffffff',sub='#ecdfd0',num='#ffcf5e',g='#7be69f',on='#ffcf5e',ont='#3a2a10',off='#6a523f',offt='#e6d6c5',ttl='#ffe3a3')}
KT="'KS Title','Lilita One',sans-serif"
for n,c in P.items():
  css=''.join(f'{H}{k}{{background-image:url(data:image/webp;base64,{rec(src[k],hx(c["bg"]))}) !important}}\n' for k in ('.hc-top','.hc-mid','.hc-bot'))
  css+=f'''
{H}.hc,{H}.hc *{{font-family:{KT} !important;font-weight:400 !important;letter-spacing:.3px !important}}
{H}.hc-title{{display:flex !important;align-items:center;gap:22px;top:44px !important;color:{c['ttl']} !important;font-size:78px !important}}
{H}.hc-title .lvp{{font-size:38px;line-height:1;padding:11px 20px 12px;border-radius:20px;background:#ffcf5e;color:#3a2a10}}
{H}.hd-tabs{{border:0 !important;gap:14px !important;margin-top:-14px !important}}
{H}.hd-tab{{padding:16px 0 18px !important;border-radius:26px !important;background:{c['off']} !important;color:{c['offt']} !important;font-size:42px !important;line-height:1 !important;text-shadow:none !important}}
{H}.hd-tab::after{{display:none !important}}
{H}.hd-tab.active{{background:{c['on']} !important;color:{c['ont']} !important}}
{H}.hd-tabcontent{{padding-top:24px !important}}
{H}.stg{{display:flex;gap:16px}}
{H}.hc-row{{flex:1 1 0;width:auto !important;height:188px !important;margin:0 !important;background:{c['p']} !important;border-radius:30px;box-shadow:0 8px 0 {c['lip']};display:block !important}}
{H}.hc-row .hc-ic{{left:20px !important;top:18px !important;width:62px !important;height:62px !important;border-radius:18px;background:{c['sk']}}} {H}.hc-row .hc-ic svg{{width:42px;height:42px}}
{H}.hc-row .hc-t{{left:22px !important;right:10px !important;top:20px !important;bottom:14px;display:block !important;font-size:38px !important;line-height:1 !important;color:{c['sub']} !important}}
{H}.hc-row .hc-t span{{position:absolute;left:74px;top:12px;font-size:36px !important;max-width:none !important}}
{H}.hc-row .hc-t b{{position:absolute;left:0;right:12px;bottom:0;text-align:center;font-size:74px !important;color:{c['num']} !important}}
{H}.hc-msk{{margin:28px 0 0 !important;padding:26px 30px 30px;border-radius:30px;background:{c['p']};box-shadow:0 8px 0 {c['lip']}}}
{H}.hc-msk-n{{font-size:54px !important;color:{c['t']} !important}} {H}.hc-msk-t{{font-size:28px !important;background:#ffcf5e !important;color:#3a2a10 !important;border-radius:16px !important;padding:8px 18px !important}}
{H}.hc-msk p{{font-size:36px !important;line-height:1.3 !important;margin-top:12px !important;color:{c['sub']} !important}}
{H}.hc-sk{{border:0 !important;border-radius:30px !important;background:{c['p']} !important;box-shadow:0 8px 0 {c['lip']};padding:20px 24px 24px 140px !important;margin-bottom:26px !important}}
{H}.hc-sk .sq{{left:20px !important;top:20px !important;border:0 !important;border-radius:26px !important;background:{c['sk']} !important;box-shadow:none !important;font-size:56px !important}}
{H}.hc-sk .nm{{color:{c['t']} !important;font-size:45px !important}} {H}.hc-sk .vl{{color:{c['g']} !important;font-size:33px !important;margin-top:5px !important}} {H}.hc-sk .ds{{color:{c['sub']} !important;font-size:29px !important;margin-top:6px !important}}
{H}.hc-sk .tg{{border:0 !important;border-radius:13px !important;background:{c['sk']} !important;color:{c['sub']} !important;font-size:25px !important;padding:6px 14px !important}} {H}.hc-sk .tg.on{{background:#ffcf5e !important;color:#3a2a10 !important}}
{H}.hc-sk .cost{{color:{c['sub']} !important}}
{H}.hd-rarity-tag{{font-size:34px !important}}
'''
  if n=='R2': css+=f'{H}.hc-row svg path{{fill:#b8690c !important}} {H}.hc-row:nth-child(2) svg path{{fill:none !important;stroke:#b8690c !important}}'
  js='(()=>{game.state.idle.valor=9e6;game.state.idle.conquestBooks=60;game.state.heroes.kessa=Object.assign({},game.state.heroes.kessa,{owned:true,level:38,fragments:60,stars:12});const s=document.createElement("style");s.textContent=`'+css+'''`;document.head.appendChild(s);
setInterval(()=>{const n=document.getElementById("hdName");if(!n||!n.offsetParent)return;const m=n.textContent.match(/^\\[(Lv\\.?\\d+)\\] (.+)$/);if(m){const p=n.parentNode;p.querySelectorAll(".lvp").forEach(e=>e.remove());n.textContent=m[2].charAt(0)+m[2].slice(1).toLowerCase();n.removeAttribute("style");p.style.transform="none";const l=document.createElement("span");l.className="lvp";l.textContent=m[1].replace("Lv.","Lv ");p.appendChild(l);}
const c=document.getElementById("hdTabContent"),r=[...c.children].filter(e=>e.classList.contains("hc-row"));if(r.length){const g=document.createElement("div");g.className="stg";c.insertBefore(g,r[0]);r.forEach(e=>{g.appendChild(e);e.querySelectorAll("span,b").forEach(x=>x.removeAttribute("style"));const q=e.querySelector("span");if(q.textContent==="DEFENSE")q.textContent="DEF";});}
c.querySelectorAll(".hc-msk-n").forEach(e=>{if(e.textContent===e.textContent.toUpperCase()){e.textContent="Arc Burst";e.removeAttribute("style");}});hcFit();},60);})()'''
  open(n+'.js','w').write(js)
