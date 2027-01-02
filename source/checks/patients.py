import math
import json,re
from math import log,exp
from rank import ranked,HOURS
D=json.load(open('patients.json'));f=lambda s:float(re.sub(r'[^0-9.\-]','',s.split(' ')[0].replace(',','')))
R={}
def add(k,e):R.setdefault(k,[]).append(e)
def worst(k):v=R[k];print(f"{k:46s} n={len(v):4d} worst={max(v):.3%} mean={sum(v)/len(v):.3%}")
bad=[];lists=0;caps=0;below=0;near=0;under1=0;listed=[]
for d in D:
    L=d['L'];a=d['ans']
    if d['tab'] in('fd','ss'):
        re_=d.get('re')
        if 'Elimination rate, k' not in L: bad.append((d['tab'],a,d['k'],d['vd']));continue
        k=f(L['Elimination rate, k']);vd=f(L['Volume, Vd']);cl=f(L['Clearance, Cl'])
        add(d['tab']+' k recovered vs true',abs(k/d['k']-1));add(d['tab']+' Vd recovered vs true',abs(vd/d['vd']-1));add(d['tab']+' Cl recovered vs true',abs(cl/(d['k']*d['vd'])-1))
        if re_: add('re-dose k recovered vs true',abs(k/d['k']-1));add('re-dose Vd recovered vs true',abs(vd/d['vd']-1))
        if d['tab']=='ss': add('ss AUC now vs simulated curve area',abs(f(L['AUC now'])/d['trueAUC']-1))
        K,V=d['k'],d['vd']
    else:
        o=d['o'];cm=o['ht']*2.54;m=cm/100;w=o['wt'];s=float(o['scr']);male=o['sex']=='m';ibw=(50 if male else 45)+2.3*max(0,o['ht']-60)
        if w>1.25*ibw: c=((137-o['age'])*(.285*w+12.1*m*m)/(51*s)) if male else ((146-o['age'])*(.287*w+9.74*m*m)/(60*s))
        else: c=(140-o['age'])*w/(72*s)*(1 if male else .85)
        n=[x for x in L if x.startswith('CrCl')][0];add('start CrCl',abs(f(L[n])-c)/c if c>40 else abs(f(L[n])-c)/100)
        if math.floor(c+.5)<=30:
            if 'dose by level' not in a: bad.append(('st',a,c))
            continue
        K=.00083*min(c,120)+.0044;V=.7*w;add('start k',abs(f(L['Elimination rate, k'])/K-1));add('start daily dose',abs(f(L['Daily dose for an AUC of 500'])/(K*V*500)-1))
        lo,hi=((20,25) if math.floor(w/m/m*10+.5)/10>=30 else (25,30));g=re.search(r'Load ([\d,]+)(?: to ([\d,]+))?',a.replace('\u00a0',' '));x=[int(z.replace(',','')) for z in g.groups() if z]
        if max(x)>2500 or min(x)<lo*w-126 and min(x)<2500 or max(x)>hi*w+126: bad.append(('load',a,w,lo,hi))
    # every regimen shown: AUC, peak and trough worked out separately
    listed.append(len(d['rows']))
    # the list on the screen: the five best doses, in order, without the current dose, which has its own row
    kg=d['wt'] if 'wt' in d else d['o']['wt']
    # Start holds starting doses to 4,500 mg a day at a BMI of 30 or more
    cap=4500 if d['tab']=='st' and round(kg/(d['o']['ht']*2.54/100)**2,1)>=30 else 1e9
    def five(k,v):
        rs=ranked(k,v,kg,d.get('tau',0),maxday=cap)
        ok=[z for z in rs if not z[0][0]];fit=[z for z in ok if not z[0][1]]
        return [z[1:] for z in (fit or ok) if z[1:]!=(d.get('mg'),d.get('tau'))][:5]
    def under(k,v): return [z[1:] for z in ranked(k,v,kg,d.get('tau',0),maxday=cap) if z[0][0]==1 and z[1:]!=(d.get('mg'),d.get('tau'))][:3]
    low=[tuple(int(z.replace(',','')) for z in re.match(r'([\d,]+) mg q(\d+)h',r.replace('\u00a0',' ')).groups()) for r in d['near']];under1+=bool(low)
    if d['head'] and low!=under(K,V) and (d['tab']=='st' or low not in [under(K*(1+a/1000),V*(1+b/1000)) for a in range(-2,3) for b in range(-2,3)]): bad.append(('just under the goal',d['tab'],low,under(K,V)))
    good=five(K,V)
    shown=[tuple(int(z.replace(',','')) for z in re.match(r'([\d,]+) mg q(\d+)h',r.replace('\u00a0',' ')).groups()) for r in d['rows']]
    if 'Best' in d['head']:
        lists+=1
        # levels are typed to 3 decimals, so k and Vd come back up to 0.2% off, enough to move an AUC of 400.0 across the line
        if shown!=good and (d['tab']=='st' or shown not in [five(K*(1+a/1000),V*(1+b/1000)) for a in range(-2,3) for b in range(-2,3)]): bad.append(('list is not the five best in order',d['tab'],shown,good))
    for r in d['rows']:
        m=re.match(r'([\d,]+) mg q(\d+)h [\d.]+ ([\d,]+) ([\d.]+) ([\d.]+)',r.replace('\u00a0',' '));mg,tau,auc,pk,tr=[float(z.replace(',','')) for z in m.groups()];t=HOURS[mg]
        P=mg/t*(1-exp(-K*t))/(K*V)/(1-exp(-K*tau));add('regimen AUC',abs(auc/(mg*24/tau/(K*V))-1));add('regimen peak',abs(pk/P-1));T=P*exp(-K*(tau-t))
        if T>3:add('regimen trough',abs(tr/T-1))
        caps=max(caps,mg);below+=not 400<=auc<=600 and 'Closest' not in d['head']
        if 'Closest' not in d['head'] and not 10<=tr<=20: bad.append(('trough outside 10 to 20 in the list',d['tab'],d['head'],r))
        near+='Closest' in d['head']
for k in R:worst(k)
# the most each result may miss by. What is left over is rounding on the screen
LIMIT={'k recovered':.005,'Vd recovered':.005,'Cl recovered':.01,'AUC now':.015,'regimen AUC':.005,'regimen peak':.005,'regimen trough':.025,'start CrCl':.015,'start k':.005,'start daily':.005}
for k,v in R.items():
    top=[x for n,x in LIMIT.items() if n in k][0]
    if max(v)>top:bad.append((k,f'off by {max(v):.1%}, limit {top:.1%}'))
print('lists compared with the five best',lists)
print('doses listed per patient, average',round(sum(listed)/len(listed),1),'| patients shown only a closest dose',near)
print('patients shown a dose just under the trough goal',under1)
print('largest dose shown',caps,'| regimens outside 400-600:',below,'| problems',len(bad));print(*bad[:8],sep='\n')
