# levels drawn before steady state, worked out separately: step a one-compartment model through the doses given
import json
from math import exp
HOURS={250:1,500:1,750:1,1000:1,1250:1.5,1500:2,1750:2,2000:2,2250:2.25,2500:2.5}
def inf(mg):
    for k in sorted(HOURS):
        if mg<=k: return HOURS[k]
    return round(mg/1000*4+.4999)/4
def conc(k,vd,ds,T):  # mcg/mL at hour T, doses as (start, mg, infusion hours)
    s=0
    for t0,mg,t in ds:
        x=T-t0
        if x>0: s+=mg/t/(k*vd)*((1-exp(-k*x)) if x<t else (1-exp(-k*t))*exp(-k*(x-t)))
    return s
D=json.load(open('early.json'));bad=[];n=0;close=0;worst=0
for d in D:
    k,vd,mg,tau,nd,t1,t2,gotk,gotvd,gotauc=(d[x] for x in ('k','vd','mg','tau','nd','t1','t2','k_out','vd_out','auc'))
    ld=d['load'];ds=[((2-nd)*tau-d['gapL'] if ld and not j else (j-nd+1)*tau,ld if ld and not j else mg,inf(ld if ld and not j else mg)) for j in range(nd)];n+=1
    # a trough and the next peak after a load can fit two clearances. When their AUCs are within 5% the app picks one
    true=mg*24/tau/(k*vd)
    if ld and t2<=0 and abs(gotk/k-1)>2e-3 and abs(gotauc/true-1)<.05: close+=1;worst=max(worst,abs(gotauc/true-1));continue
    # the app should recover the true k and Vd from two exact levels, and report the steady-state AUC
    if abs(gotk/k-1)>2e-3: bad.append(('k',d,k))
    if abs(gotvd/vd-1)>2e-3: bad.append(('vd',d,vd))
    want=mg*24/tau/(k*vd)
    if abs(gotauc/want-1)>3e-3: bad.append(('auc',d,want))
    # and the levels it was given must really be the model's levels
    for t,c in ((t1,d['c1']),(t2,d['c2'])):
        if c and abs(conc(k,vd,ds,t)/c-1)>1e-3: bad.append(('input level',d,t))
print(f'{n} patients with levels before steady state; two close answers: {close}, AUC off by at most {worst:.1%}; disagreements: {len(bad)}');print(*bad[:5],sep='\n')
