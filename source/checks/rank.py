# every 250 mg dose at every interval, ranked the way the app should, worked out separately from the app
from math import exp
HOURS={250:1,500:1,750:1,1000:1,1250:1.5,1500:2,1750:2,2000:2,2250:2.25,2500:2.5} # infusion time for each dose
def pred(mg,tau,k,vd):
    t=HOURS[mg];pk=mg/t*(1-exp(-k*t))/(k*vd)/(1-exp(-k*tau));return mg*24/tau/(k*vd),pk*exp(-k*(tau-t))
off=lambda x,lo,hi:round(max(lo-x,x-hi,0),1)
def ranked(k,vd,kg,keep=0,men=False,maxday=1e9,adult=True):
    lo,hi,plo,phi=(15,20,15,20) if men else (10,20,10,15)
    dlo,dhi=(7.5,30) if adult else (0,22.5)
    c=[]
    for T in (6,8,12,18,24,36):
        for d in range(250,2501,250):
            a,tr=pred(d,T,k,vd)
            if not 400-1e-6<=a<=600+1e-6 or d*24/T>maxday+.5: continue
            x=round(tr+1e-9,1);y=round(d/kg+1e-9,1);rough=T in(6,18,36);ok=lo<=x<=hi;fit=dlo<=y<=dhi;tier=0 if ok else 1 if adult and fit and lo-1<=x<=lo-.1+1e-9 else 2 # 1: just under the trough goal
            # trough goal, dose worth ordering, less preferred interval, distance from the best trough band, awkward interval, distance from 10-20 mg/kg, not the current interval, distance from an AUC of 500, longer interval
            c.append(((tier,not fit,rough and tier<2,off(x,plo,phi),rough,off(y,10,20),keep!=0 and T!=keep,round(abs(a-500),6),-T),d,T))
    return sorted(c)
