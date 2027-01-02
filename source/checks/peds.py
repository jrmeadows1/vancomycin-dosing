# children, by the guideline's method, worked out separately: every dose at every interval
import json
from math import exp,log
D=json.load(open('peds.json'));bad=[];TAU=(6,8,12,18,24,36);n=0;kept=0;had=0;reach=0;small=0;took=0
hours=lambda mg:1 if mg<=1000 else 1.5 if mg<=1250 else 2 if mg<=2000 else 2.25 if mg<=2250 else 2.5
def curve(mg,T,k,vd):
    t=hours(mg);pk=mg/t/(k*vd)*(1-exp(-k*t))/(1-exp(-k*T));return mg*24/T/(k*vd),pk,pk*exp(-k*(T-t))
near=lambda x:min(TAU,key=lambda T:(abs(T-x),-T))
for k,vd,step,lo,hi,tau,calc,pref,kg,got in D:
    n+=1;top=2500//step*step
    # interval: ln(40/10)/k + infusion time of the dose it leads to
    first=near(log(4)/k+1);dose=min(top,int(500*k*vd*first/24/step+.5)*step);c=log(4)/k+hours(dose)
    if abs(c-calc)>1e-6: bad.append(('calculated interval',k,vd,calc,c))
    want=tau or near(c)
    if want!=pref: bad.append(('interval',k,vd,tau,pref,want))
    miss=lambda tr:0 if lo<=round(tr+1e-9,1)<=hi else min(abs(tr-lo),abs(tr-hi))
    rows=[]
    for T in TAU:
        a=[]
        for i in range(1,top//step+1):
            d=i*step;auc,pk,tr=curve(d,T,k,vd)
            if 400-1e-6<=auc<=600+1e-6:m=miss(tr);a.append((m,m==0 and round(d/kg+1e-9,1)>22.5,abs(auc-500),d,T,auc,pk,tr))
        if a:rows.append(min(a))
    if not rows: continue
    rows.sort(key=lambda r:(r[0]>0,r[1],r[4]!=want,r[0],abs(r[7]-10)))
    small+=any(r[0]==0 and not r[1] for r in rows);took+=rows[0][0]==0 and not rows[0][1];rows=[(r[0],r[2],r[3],r[4],r[5],r[6],r[7]) for r in rows]
    if [[r[2],r[3]] for r in rows]!=[[g[0],g[1]] for g in got]: bad.append(('list',k,vd,lo,tau,got[:3],rows[:3]))
    for r,g in zip(rows,got):
        if max(abs(r[4]/g[3]-1),abs(r[5]/g[4]-1),abs(r[6]/g[5]-1))>1e-6 or hours(g[0])!=g[2]: bad.append(('numbers',r,g))
    reach+=rows[0][0]==0
    if tau and any(r[3]==tau and r[0]==0 for r in rows): had+=1;kept+=got[0][1]==tau
print(f'{n} children, {reach} reach both goals; the current interval could meet both goals in {had} and was kept in {kept}; a dose within 22.5 mg/kg could in {small} and was used in {took}; disagreements: {len(bad)}');print(*bad[:6],sep='\n')
