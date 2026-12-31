import json
from math import exp,ceil
D=json.load(open('picks.json'));bad=[];n=0;inr=0;tin=0
def pred(mg,tau,k,vd):
    t=max(1,ceil(mg/250)*.25);pk=mg/t*(1-exp(-k*t))/(k*vd)/(1-exp(-k*tau));return mg*24/tau/(k*vd),pk*exp(-k*(tau-t))
mk=0;mkp=0;twenty=0
for k,vd,kg,keep,mg,tau in D:
    c=[]
    for T in (6,8,12,18,24,36):
        for d in range(250,2501,250):
            a,tr=pred(d,T,k,vd)
            if 400-1e-6<=a<=600+1e-6:
                x=round(tr+1e-9,1);y=round(d/kg+1e-9,1);c.append((round(max(10-x,x-15,0),1),round(max(10-y,y-20,0),1),T!=keep,abs(a-500)+(25 if T in(18,36) else 0),-T,d,T))
    n+=1
    if not c: continue
    ok=[z for z in c if 10<=round(pred(z[5],z[6],k,vd)[1]+1e-9,1)<=20]
    if ok:c=ok;twenty+=1
    lo=min(z[0] for z in c)
    if any(z[0]==lo and z[6] in (8,12,24) for z in c): c=[z for z in c if not(z[0]==lo and z[6] in (18,36))]
    inr+=1;m=min(c);a,tr=pred(mg,tau,k,vd);mine=[z for z in c if z[5]==mg and z[6]==tau]
    if m[0]==0:tin+=1
    mk+=mine[0][1]==0 if mine else 0
    if not mine or mine[0][0]>m[0]+1e-9 or mine[0][:3]!=m[:3] or abs(mine[0][3]-m[3])>1e-6: bad.append((k,vd,keep,mg,tau,round(a),round(tr,2),m))
print(f'{n} patients, {inr} have a dose with AUC 400-600, {twenty} of those also reach a trough of 10-20 and {tin} reach 10-15; {mk} are 10-20 mg/kg; disagreements with brute force: {len(bad)}');print(*bad[:6],sep='\n')
