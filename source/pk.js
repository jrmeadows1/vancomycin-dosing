/* ---------- pharmacokinetics: pure functions, no page access ---------- */
const E=Math.exp,L=Math.log,GOAL=500,CAP=2500; /* CAP: most mg in any one dose, loading or maintenance */
const near=(n,s)=>Math.round(n/s)*s,down=(n,s)=>Math.floor(n/s+1e-9)*s;
/* infusion time in hours: 1,000 mg or less 1, up to 1,250 mg 1.5, up to 2,000 mg 2, then 1 hour per 1,000 mg */
const autoInf=mg=>mg<=1000?1:mg<=1250?1.5:mg<=2000?2:Math.ceil(mg/250-1e-9)*.25;
const kFromCrcl=c=>.00083*Math.min(c,120)+.0044;
function crcl({age,sex,cm,kg,scr}){
  const m=cm/100,inch=cm/2.54,male=sex==='m',ibw=(male?50:45)+2.3*Math.max(0,inch-60),big=kg>1.25*ibw;
  const v=big?(male?(137-age)*(.285*kg+12.1*m*m)/(51*scr):(146-age)*(.287*kg+9.74*m*m)/(60*scr)):(140-age)*kg/(72*scr)*(male?1:.85);
  return{v,big,ibw,m};
}
/* steady state for a dose infused over t hours, for adults and children alike */
function predict(mg,tau,t,k,vd){
  const day=mg*24/tau,pk=mg*(1-E(-k*t))/(k*vd*t)/(1-E(-k*tau));
  return{mg,tau,t,day,auc:day/(k*vd),pk,tr:pk*E(-k*(tau-t))};
}
const stepFor=(ped,kg)=>!ped||kg>=40?250:kg>=10?25:5;
const TAUS=[6,8,12,18,24,36];
const r1d=x=>Math.round(x*10)/10;
/* how far a value sits outside a range, at the one decimal shown on screen */
const outside=(x,lo,hi)=>{x=r1d(x);return x<lo?lo-x:x>hi?x-hi:0},inGoal=(t,lo,hi)=>!outside(t,lo,hi);
const wtOff=m=>outside(m,10,20);
/* adult goals: trough of 10 to 20, best at 10 to 15. Meningitis: 15 to 20 */
const ADULT={std:{lo:10,hi:20,plo:10,phi:15},men:{lo:15,hi:20,plo:15,phi:20,t:'15 to 20',n:'Meningitis'}};
/* doses worth ordering: 7.5 mg/kg is the guideline's smallest maintenance dose, 30 its largest usual dose, a load.
   In children its tables stop at 22.5 mg/kg per dose (90 mg/kg/day over four doses) */
const DOABLE={adult:[7.5,30],ped:[0,22.5]},doable=(mg,kg,w='adult')=>!kg||inGoal(mg/kg,...DOABLE[w]);
/* adults: a trough up to 1 mcg/mL under the goal (9.0 to 9.9, or 14.0 to 14.9 in meningitis), with a dose worth ordering */
const justUnder=(t,lo)=>inGoal(t,lo-1,lo-.1);
/* Every dose at every interval, best first. AUC of 400 to 600 comes first, then the trough goal, then a dose worth ordering,
   then q8h, q12h or q24h over q6h, q18h or q36h, then the trough closest to 10 to 15 (15 to 20 in meningitis), then a dose of 10 to 20 mg/kg.
   Ties go to the current interval (keep), then the AUC closest to 500, then the longer interval.
   If no trough is in the goal, one just under it comes next, by the same rules. If none is, the closest trough comes before the interval. maxDay limits the daily dose (starting doses in obesity). */
function regimens({k,vd,kg,step=250,keep,men,maxDay=Infinity}){
  const g=ADULT[men?'men':'std'],cl=k*vd,max=down(CAP,step),out=[],odd=r=>![8,12,24].includes(r.tau),near500=r=>Math.abs(r.auc-GOAL),top=tau=>Math.min(max,down(maxDay*tau/24,step));
  const at=(d,tau)=>predict(d,tau,autoInf(d),k,vd),ok=r=>inGoal(r.tr,g.lo,g.hi),tier=r=>ok(r)?2:justUnder(r.tr,g.lo)&&doable(r.mg,kg)?1:0,far=r=>outside(r.tr,g.plo,g.phi),cmp=(a,b)=>{
    const q=odd(a)-odd(b),r=far(a)-far(b),w=kg?wtOff(a.mg/kg)-wtOff(b.mg/kg):0;
    return tier(b)-tier(a)||doable(b.mg,kg)-doable(a.mg,kg)||(tier(a)&&q)||(Math.abs(r)>1e-6?r:q)||(Math.abs(w)>1e-6?w:0)||(b.tau===keep)-(a.tau===keep)||near500(a)-near500(b)||b.tau-a.tau};
  for(const tau of TAUS){const u=cl*tau/24;for(let d=Math.max(step,Math.ceil(400*u/step-1e-9)*step);d<=Math.min(top(tau),600*u+1e-9);d+=step)out.push(at(d,tau))}
  if(out.length){out.sort(cmp);out.best=out[0];return out}
  /* nothing lands in range: closest AUC at each interval */
  for(const tau of TAUS)out.push(at(Math.min(top(tau),Math.max(step,near(GOAL*cl*tau/24,step))),tau));
  out.best=[...out].sort((a,b)=>{const x=near500(a)-near500(b);return Math.abs(x)>.5?x:cmp(a,b)})[0];return out;
}
/* Children, by the guideline's own method: the daily dose for an AUC of 500, divided at one interval, then checked.
   The interval is the current one when there is one (tau), otherwise the one nearest to ln(40 / 10) / k + t.
   One dose for each interval: if any reaches the trough goal (lo to hi), the one with the AUC closest to 500. If none does, the one
   whose trough comes closest. Doses in the trough goal come first, then the method's own interval, then the trough closest to 10.
   Among doses in the trough goal, one within the tables' 22.5 mg/kg per dose goes ahead of a larger one.
   The guideline's 16-year-old on 1,500 mg q8h: no dose reaches 10, so the interval stays and the dose becomes 1,250 mg. */
const nearTau=x=>TAUS.reduce((a,b)=>Math.abs(b-x)<=Math.abs(a-x)?b:a);
function pedRegimens({k,vd,step,tau,lo,hi,kg}){
  const cl=k*vd,max=down(CAP,step),at=(d,x)=>predict(d,x,autoInf(d),k,vd),calcT=t=>L(40/10)/k+t,far=t=>inGoal(t,lo,hi)?0:Math.min(Math.abs(t-lo),Math.abs(t-hi)),miss=r=>Math.abs(r.auc-GOAL),big=r=>!far(r.tr)&&!doable(r.mg,kg,'ped');
  const calc=calcT(autoInf(Math.min(max,near(GOAL*cl*nearTau(calcT(1))/24,step)))),pref=tau||nearTau(calc),out=[];
  for(const x of TAUS){const u=cl*x/24,a=[];for(let d=Math.max(step,Math.ceil(400*u/step-1e-9)*step);d<=Math.min(max,600*u+1e-9);d+=step)a.push(at(d,x));
    if(a.length)out.push(a.sort((p,q)=>far(p.tr)-far(q.tr)||big(p)-big(q)||miss(p)-miss(q))[0])}
  const hit=out.length;if(!hit)for(const x of TAUS)out.push(at(Math.min(max,Math.max(step,near(GOAL*cl*x/24,step))),x));
  out.sort((p,q)=>hit?!!far(p.tr)-!!far(q.tr)||big(p)-big(q)||(q.tau===pref)-(p.tau===pref)||far(p.tr)-far(q.tr)||Math.abs(p.tr-10)-Math.abs(q.tr-10):miss(p)-miss(q));
  out.best=out[0];out.calc=calc;out.pref=pref;return out;
}
function loading(kg,lo,hi,bands){
  let a=near(lo*kg,250),b=down(hi*kg,250);
  if(bands&&kg<=60)b=Math.min(b,1500);
  b=Math.min(b,CAP);a=Math.min(a,CAP);if(b<a)b=a;return{a,b,mg:Math.min(b,Math.max(a,near(25*kg,250)))}; /* 25 mg/kg sits in every range the guideline gives */
}
/* times in hours. first dose: end of infusion to C1, and C1 to C2 */
/* a re-dose: c0 is the level drawn "before" hours ahead of the dose. What is left of it is taken off the peak */
function firstDose({mg,inf,c1,c2,after,gap,c0=0,before=0}){
  const k=L(c1/c2)/gap,cmax=c1/E(-k*after),left=c0*E(-k*(before+inf)),vd=mg/inf*(1-E(-k*inf))/(k*(cmax-left));
  return{k,half:.693/k,cmax,left,vd,cl:k*vd,tdd:k*vd*GOAL};
}
/* steady state: gap = T', toTr = C2 draw to the true trough */
function steady({mg,tau,inf,c1,c2,after,gap,toTr}){
  const k=L(c1/c2)/gap,cmax=c1/E(-k*after),ctr=c2*E(-k*toTr),vd=mg/inf*(1-E(-k*inf))/(k*cmax*(1-E(-k*tau)));
  const day=mg*24/tau,auc=day/(k*vd);return{k,half:.693/k,cmax,ctr,vd,cl:k*vd,day,auc,tdd:day/auc*GOAL};
}
/* levels drawn before steady state: add up every dose given so far. The first dose can be a load.
   Dose n started at hour 0, and the ones before it one interval apart, except that the dose after a load came "gapL" hours after it.
   level() is mcg/mL for a Vd of 1 L */
const given=({mg,tau,inf,load,n,gapL=tau})=>Array.from({length:n},(_,j)=>({t0:j||!load?(j-n+1)*tau:(2-n)*tau-gapL,mg:j||!load?mg:load,inf:j||!load?inf:autoInf(load)}));
const level=(k,T,ds)=>ds.reduce((s,d)=>{const x=T-d.t0;return x<=0?s:s+d.mg/d.inf/k*(x<d.inf?1-E(-k*x):(1-E(-k*d.inf))*E(-k*(x-d.inf)))},0);
/* find the k where f, which rises with k, reaches the target. null when it can't */
const solve=(f,x)=>{let lo=5e-4,hi=1.5;if(f(lo)>x||f(hi)<x)return null;for(let i=0;i<70;i++){const m=(lo+hi)/2;f(m)<x?lo=m:hi=m}return(lo+hi)/2};
const reach=({mg,tau,inf},k,vd,ds)=>{const day=mg*24/tau,auc=day/(k*vd);return{k,half:.693/k,vd,cl:k*vd,day,auc,tdd:day/auc*GOAL,cmax:level(k,inf,ds)/vd,ctr:level(k,tau,ds)/vd}};
/* every k that gives the ratio x. After a load, a trough and the next peak can fit two */
const roots=(f,x)=>{const g=[],out=[];for(let i=0;i<=400;i++)g.push(5e-4*Math.pow(3000,i/400));
  for(let i=0;i<400;i++){let lo=g[i],hi=g[i+1],up=f(lo)<x;if(up===f(hi)<x)continue;for(let j=0;j<50;j++){const m=(lo+hi)/2;f(m)<x===up?lo=m:hi=m}out.push((lo+hi)/2)}return out};
/* t1 and t2 are hours after dose n started. t2 is 0 or negative for a trough drawn before it.
   {none} when no k fits, {two} when two believable ones do and give a different AUC */
function early(o){
  const ds=given(o),{c1,c2,t1,t2}=o,k=t2<t1?roots(k=>level(k,t1,ds)/level(k,t2,ds),c1/c2).map(k=>reach(o,k,level(k,t1,ds)/c1,ds)):[reach(o,L(c1/c2)/(t2-t1),level(L(c1/c2)/(t2-t1),t1,ds)/c1,ds)];
  const fit=k.filter(p=>p.k>.003&&p.k<.6&&(!o.kg||p.vd/o.kg>.25&&p.vd/o.kg<1.5)),two=fit.length>1&&Math.abs(fit[0].auc/fit[1].auc-1)>.05;
  return two?{two:1}:fit[0]||k[k.length-1]||{none:1};
}
/* the same from a trough alone, t hours after dose n started, with vd assumed */
function earlyTrough(o){const ds=given(o),k=solve(k=>-level(k,o.t,ds)/o.vd,-o.c);return k?reach(o,k,o.vd,ds):null}
/* steady state from a trough alone: with vd assumed, only one k gives this level, so close in on it */
const popVd=(age,kg)=>.29*age+.33*kg+11;
function trough({mg,tau,inf,c,t,vd}){
  const at=k=>mg/inf/(k*vd)*(1-E(-k*inf))/(1-E(-k*tau))*E(-k*(t-inf));let lo=1e-4,hi=2;
  for(let i=0;i<60;i++){const m=(lo+hi)/2;at(m)>c?lo=m:hi=m}
  const k=(lo+hi)/2,cmax=at(k)*E(k*(t-inf)),day=mg*24/tau,auc=day/(k*vd);
  return{k,half:.693/k,cmax,ctr:cmax*E(-k*(tau-inf)),vd,cl:k*vd,day,auc,tdd:day/auc*GOAL};
}
function neonate(gaW,gaD,days){const pma=gaW*7+gaD+days,w=Math.floor(pma/7);return{w,d:pma%7,tau:w<=28?(days<=14?18:12):w<=43?(days<=14?12:8):6}}
function child(yrs,deep){return yrs<9?{day:deep?90:70,tau:6}:yrs<13?{day:deep?70:60,tau:6}:yrs<17?(deep?{day:70,tau:6}:{day:60,tau:8}):{adult:true}}
window.PK={ADULT,doable,inGoal,justUnder,early,earlyTrough,pedRegimens,crcl,kFromCrcl,predict,regimens,loading,firstDose,steady,trough,popVd,neonate,child,autoInf};

