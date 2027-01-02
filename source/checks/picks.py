# the suggested dose and the five best doses, against trying every dose at every interval
import json
from rank import ranked
D=json.load(open('picks.json'));bad=[];n=inr=ten=twenty=mk=0
for k,vd,kg,keep,mg,tau,top,under in D:
    c=ranked(k,vd,kg,keep);n+=1
    if not c: continue
    good=[z for z in c if not z[0][0] and not z[0][1]] or [z for z in c if not z[0][0]];inr+=1;twenty+=bool(good);ten+=c[0][0][3]==0;mk+=c[0][0][5]==0
    if (mg,tau)!=c[0][1:]: bad.append(('suggested',k,vd,keep,(mg,tau),c[0]))
    if under!=[list(z[1:]) for z in c if z[0][0]==1]: bad.append(('just under',k,vd,keep,under))
    if top!=[list(z[1:]) for z in good[:5]]: bad.append(('list',k,vd,keep,top,good[:5]))
print(f'{n} patients, {inr} have a dose with AUC 400-600, {twenty} of those also reach a trough of 10-20 and {ten} reach 10-15; {mk} are 10-20 mg/kg; disagreements with brute force: {len(bad)}');print(*bad[:6],sep='\n')
