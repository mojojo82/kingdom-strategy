"""Trade ships: Essence with random cargo and raids (draft model, Harley 2 Dec 2026: "it cannot be a flat rate ... rolling for a better ship you may get all of one item or less ... the amount you can steal is a wider range").
Cargo slots per rarity (C 3, R 4, E 5, L 6), each slot Essence with 25% chance, amount per Essence slot rolled in a range; one free reroll (used on a Common ship or one with no Essence).
Raids: 60% success, up to 4 successful a day, the raider sees 5 ships in range and picks the most Essence; each raid takes a random 10-40% of the ship; at most 2 raids per ship.
2,000 players for 30 days, half raid every day. python3 dev/balance/trade_essence_sim.py"""
import random, statistics as st
random.seed(7)
RAR=['C','R','E','L']; ODDS=[0.50,0.35,0.10,0.05]
SLOTS={'C':3,'R':4,'E':5,'L':6}
ESS={'C':(7,14),'R':(10,25),'E':(25,45),'L':(45,90)}   # v2 (Harley: stingy first, buff later) - ~70% of v1 (10-20 / 15-35 / 35-65 / 65-130)   # Essence per Essence slot (uniform range)
P_ESS=0.25                                                   # chance each cargo slot is Essence
def roll_ship():
    r=random.choices(RAR,ODDS)[0]
    e=sum(random.randint(*ESS[r]) for _ in range(SLOTS[r]) if random.random()<P_ESS)
    return r,e
def ship_with_reroll():
    r,e=roll_ship()
    if r=='C' or e==0:          # free reroll: used on a Common ship or one with no Essence
        r,e=roll_ship()
    return r,e
# one ship's Essence (before raids)
S=[ship_with_reroll()[1] for _ in range(200000)]
S.sort(); n=len(S)
print('per ship: mean %.1f  no Essence %.0f%%  median %d  90th %d  99th %d  max %d'%(st.mean(S), 100*sum(1 for x in S if x==0)/n, S[n//2], S[int(n*.9)], S[int(n*.99)], S[-1]))
# economy: players send 4 ships a day; half are raiders (4 successful raids a day), half never raid
N=2000; DAYS=30; RAIDERS=set(range(N//2)); SUCCESS=0.6; MAXHIT=2; VIEW=5
HAUL=[]
tot={i:0 for i in range(N)}; days={i:[] for i in range(N)}
for d in range(DAYS):
    ships=[]
    for p in range(N):
        for k in range(4):
            r,e=ship_with_reroll(); ships.append({'o':p,'e':float(e),'hits':0})
    gain={p:0.0 for p in range(N)}
    order=list(RAIDERS); random.shuffle(order)
    for p in order:
        succ=0; tries=0
        while succ<4 and tries<10:
            tries+=1
            cand=[s for s in random.sample(ships,VIEW) if s['o']!=p and s['hits']<MAXHIT]
            if not cand: continue
            t=max(cand,key=lambda s:s['e'])
            if random.random()<SUCCESS:
                f=random.uniform(0.10,0.40); g=t['e']*f; t['e']-=g; t['hits']+=1; gain[p]+=g; succ+=1; HAUL.append(g)
    kept={p:0.0 for p in range(N)}
    for s in ships: kept[s['o']]+=s['e']
    for p in range(N): v=kept[p]+gain[p]; tot[p]+=v; days[p].append(v)
def summ(group,label):
    dl=sorted(v for p in group for v in days[p]); m=sorted(tot[p] for p in group)
    print('%s: per day mean %.0f  10th %.0f  median %.0f  90th %.0f | 30 days 10th %.0f  median %.0f  90th %.0f'%(label, st.mean(dl), dl[len(dl)//10], dl[len(dl)//2], dl[len(dl)*9//10], m[len(m)//10], m[len(m)//2], m[len(m)*9//10]))
summ(RAIDERS,'raiders   ')
summ(set(range(N))-RAIDERS,'non-raiders')
summ(set(range(N)),'everyone  ')

HAUL.sort(); h=len(HAUL); print('one successful raid: mean %.0f  nothing %.0f%%  median %.0f  90th %.0f  best %.0f'%(st.mean(HAUL),100*sum(1 for x in HAUL if x<1)/h,HAUL[h//2],HAUL[h*9//10],HAUL[-1]))
