/* ---------- pharmacokinetics: pure functions, no page access ---------- */
const E=Math.exp,L=Math.log,GOAL=500,CAP=2500; /* CAP: most mg in any one dose, loading or maintenance */
const near=(n,s)=>Math.round(n/s)*s,down=(n,s)=>Math.floor(n/s+1e-9)*s;
const autoInf=mg=>Math.max(1,Math.ceil(mg/250-1e-9)*.25);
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
/* how far a trough sits from 10 to 15, at the one decimal shown on screen */
const wtOff=m=>{m=Math.round(m*10)/10;return m<10?10-m:m>20?m-20:0};
const trOff=t=>{t=Math.round(t*10)/10;return t<10?10-t:t>15?t-15:0};
/* a trough the dose list accepts: 10 to 20, at the one decimal shown on screen */
const trOk=t=>{t=Math.round(t*10)/10;return t>=10&&t<=20};
/* The best dose at each interval. AUC of 400 to 600 comes first, then a trough of 10 to 20, then the trough closest to 10 to 15,
   then q8h, q12h or q24h over q18h or q36h, whose clock times change from day to day,
   then a dose of 10 to 20 mg/kg.
   Ties go to the current interval (keep), then the AUC closest to 500, with q18h and q36h 25 points behind,
   then the longer interval. */
function regimens({k,vd,kg,step=250,keep}){
  const cl=k*vd,max=down(CAP,step),out=[],near500=r=>Math.abs(r.auc-GOAL)+(r.tau===18||r.tau===36?25:0);
  const at=(d,tau)=>predict(d,tau,autoInf(d),k,vd),cmp=(a,b)=>{const g=trOk(b.tr)-trOk(a.tr)||trOff(a.tr)-trOff(b.tr),w=kg?wtOff(a.mg/kg)-wtOff(b.mg/kg):0;return Math.abs(g)>1e-6?g:Math.abs(w)>1e-6?w:(b.tau===keep)-(a.tau===keep)||near500(a)-near500(b)||b.tau-a.tau};
  for(const tau of TAUS){const u=cl*tau/24,a=[];for(let d=Math.max(step,Math.ceil(400*u/step-1e-9)*step);d<=Math.min(max,600*u+1e-9);d+=step)a.push(at(d,tau));if(a.length)out.push(a.sort(cmp)[0])}
  if(out.length){
    const ok=out.filter(r=>trOk(r.tr)),pool=ok.length?ok:out,m=Math.min(...pool.map(r=>trOff(r.tr))),near=pool.filter(r=>trOff(r.tr)-m<1e-6),plain=near.some(r=>[8,12,24].includes(r.tau));
    out.best=near.filter(r=>!plain||r.tau!==18&&r.tau!==36).sort(cmp)[0];return out}
  /* nothing lands in range: closest AUC at each interval */
  for(const tau of TAUS)out.push(at(Math.min(max,Math.max(step,near(GOAL*cl*tau/24,step))),tau));
  out.best=[...out].sort((a,b)=>Math.abs(a.auc-GOAL)-Math.abs(b.auc-GOAL))[0];return out;
}
function loading(kg,lo,hi,bands){
  let a=near(lo*kg,250),b=down(hi*kg,250);
  if(bands&&kg<=60)b=Math.min(b,1500);
  b=Math.min(b,CAP);a=Math.min(a,CAP);if(b<a)b=a;return[a,b];
}
/* times in hours. first dose: end of infusion to C1, and C1 to C2 */
function firstDose({mg,inf,c1,c2,after,gap}){
  const k=L(c1/c2)/gap,cmax=c1/E(-k*after),vd=mg/inf*(1-E(-k*inf))/(k*cmax);
  return{k,half:.693/k,cmax,vd,cl:k*vd,tdd:k*vd*GOAL};
}
/* steady state: gap = T', toTr = C2 draw to the true trough */
function steady({mg,tau,inf,c1,c2,after,gap,toTr}){
  const k=L(c1/c2)/gap,cmax=c1/E(-k*after),ctr=c2*E(-k*toTr),vd=mg/inf*(1-E(-k*inf))/(k*cmax*(1-E(-k*tau)));
  const day=mg*24/tau,auc=day/(k*vd);return{k,half:.693/k,cmax,ctr,vd,cl:k*vd,day,auc,tdd:day/auc*GOAL};
}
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
window.PK={trOff,trOk,crcl,kFromCrcl,predict,regimens,loading,firstDose,steady,trough,popVd,neonate,child,autoInf};

