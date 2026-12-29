"""Hero Draw draft (29 Dec 2026, Harley's pool): how fast heroes come and what it is worth. python3 dev/balance/hero_draw_sim.py [accounts]
One draw = one result: 40% small items, 30% 2 Rare shards, 26% 2 Epic shards, P_LEG Roran shard. An Epic or better at least every 10 draws, Roran by draw LEGPITY."""
import random,sys,statistics as st
N=int(sys.argv[1]) if len(sys.argv)>1 else 4000
RARE=['Pip','Torvald']; EPIC=['Gareth','Lyra','Sera','Bram','Juno','Vesper','Aurek','Seraphine']; OWN={'Gareth','Lyra'}
def run(perday,pleg=.04,legpity=40,days=90,dup=False,rng=random):
    got={}; first={}; e=l=0; owned=set(OWN)
    for d in range(1,days+1):
        for _ in range(perday):
            e+=1; l+=1; r=rng.random()
            t='L' if (l>=legpity or r<pleg) else 'E' if r<pleg+.26 else 'R' if r<pleg+.56 else 'I'
            if e>=10 and t in 'RI': t='E'
            if t in 'EL': e=0
            if t=='L': l=0; h='Roran'; n=1
            elif t=='E':
                new=[x for x in EPIC if x not in owned]; h=rng.choice(new if dup and new and rng.random()<.5 else EPIC); n=2
            elif t=='R': h=rng.choice(RARE); n=2
            else: continue
            got[h]=got.get(h,0)+n; first.setdefault(h,d); owned.add(h)
    return got,first
for name,pd,kw in (('free player, 3 a day',3,{}),('free player, 2 a day',2,{}),('buys 20 keys a week (~6 a day)',6,{}),('3 a day, new Epics favoured',3,{'dup':True}),('3 a day, Roran 3%, by draw 50',3,{'pleg':.03,'legpity':50})):
    R=[run(pd,**kw) for _ in range(N)]; q=lambda f:sorted(f)
    def pct(a,p): a=sorted(a); return a[min(len(a)-1,int(len(a)*p))]
    one=[f.get('Sera',999) for g,f in R]; six=[max(f.get(h,999) for h in EPIC if h not in OWN) for g,f in R]; ro=[f.get('Roran',999) for g,f in R]
    print('\n'+name); print('  one named Epic: half have her by day',pct(one,.5),'| 9 in 10 by',pct(one,.9)); print('  all 6 missing Epics: half by day',pct(six,.5),'| 9 in 10 by',pct(six,.9)); print('  first Roran shard: half by day',pct(ro,.5),'| longest',max(ro))
    print('  shards after 90 days: each Epic',round(st.mean(g.get('Sera',0) for g,f in R),1),'| Gareth',round(st.mean(g.get('Gareth',0) for g,f in R),1),'| each Rare',round(st.mean(g.get('Pip',0) for g,f in R),1),'| Roran',round(st.mean(g.get('Roran',0) for g,f in R),1))


# --- v2: odds after Lord Rush's Epic recruitment (Harley's screenshots, 29 Dec 2026). The Rare + item split (34%) is Claude's: his screenshots cut off there.
# whole hero: Roran 0.5%, each Epic 0.125%, each Rare 0.25% (always worth 10 shards: 1 shard recruits a hero, v1436). Shards: Roran 1 at 15%, Epic 2 at 20%, Rare 2 at 29%. Items 34%. Epic or better at least every 10 draws.
def run2(perday,days=90,rng=random,n_ep=2):
    got={}; first={}; e=0; owned=set(OWN); draws=since=gap=0
    for d in range(1,days+1):
        for _ in range(perday):
            e+=1; r=rng.random()*100; whole=False
            if r<.5: t,whole='L',True
            elif r<1.5: t,whole='E',True
            elif r<2: t,whole='R',True
            elif r<17: t='L'
            elif r<37: t='E'
            elif r<66: t='R'
            else: t='I'
            if e>=10 and t in 'RI': t,whole='E',False
            if t in 'EL': e=0
            since+=1
            if t=='L': gap=max(gap,since); since=0
            if t=='I': continue
            h='Roran' if t=='L' else rng.choice(EPIC if t=='E' else RARE)
            n=10 if whole else (1 if t=='L' else n_ep if t=='E' else 2)
            got[h]=got.get(h,0)+n; first.setdefault(h,d); owned.add(h)
            if got[h]>=10: first.setdefault(h+'10',d) # what if a hero needed 10 shards to recruit
    return got,first
print('\n=== v2, Lord Rush odds ===')
for name,pd in (('free player, 3 a day',3),('free player, 2 a day',2),('buys 20 keys a week (~6 a day)',6)):
    R=[run2(pd) for _ in range(N)]
    def pct(a,p): a=sorted(a); return a[min(len(a)-1,int(len(a)*p))]
    one=[f.get('Sera',999) for g,f in R]; six=[max(f.get(h,999) for h in EPIC if h not in OWN) for g,f in R]; ro=[f.get('Roran',999) for g,f in R]; r10=[f.get('Roran10',999) for g,f in R]
    print(name,'| Roran at 10 shards',pct(r10,.5),pct(r10,.9),'| one Epic',pct(one,.5),pct(one,.9),'| all six',pct(six,.5),pct(six,.9),'| Roran',pct(ro,.5),pct(ro,.9),'| 90 days: Epic',round(st.mean(g.get('Sera',0) for g,f in R),1),'Rare',round(st.mean(g.get('Pip',0) for g,f in R),1),'Roran',round(st.mean(g.get('Roran',0) for g,f in R),1))
