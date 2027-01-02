/* ---------- helpers ---------- */
const $=s=>document.querySelector(s),num=n=>Math.round(n).toLocaleString('en-US'),mg=n=>num(n)+'\u00a0mg',d1=n=>n.toFixed(1),d2=n=>n.toFixed(2),d3=n=>n.toFixed(3);
const r1=n=>Math.round(n*10)/10,trim=n=>String(Math.round(n*100)/100),hr=h=>trim(h)+'\u00a0h';
const clock=s=>{const m=/^(\d{1,2}):?(\d{2})$/.exec(String(s||'').trim());return m&&(+m[1]<24&&+m[2]<60||m[1]+m[2]==='2400')?+m[1]%24*60+ +m[2]:null};
const mod=n=>((n%1440)+1440)%1440;
const hm=min=>{const m=mod(Math.round(min));return String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0')};
/* a clock time, with the day when it runs past midnight */
const at=(from,h)=>{const m=Math.round(mod(from)+h*60),d=Math.floor(m/1440);return hm(m)+(d<0?' the day before':d?` +${d}\u00a0day${d>1?'s':''}`:'')};
const span=(a,b)=>a===b?mg(a):num(a)+' to '+mg(b);
const st=auc=>auc<399.5?['low',auc>=380?'just below goal':'below goal']:auc>600.5?['high',auc<=630?'just above goal':'above goal']:['ok','at goal'];
/* equations */
const fr=(a,b)=>`<span class="fr"><span>${a}</span><span class="sr"> over </span><span>${b}</span></span>`;
const K='<i>k</i>',VD='V<sub>d</sub>',TAU='<i>τ</i>',ex=x=>`<i>e</i><sup>−${x}</sup>`;
const row=(name,val,m='',s='')=>`<li><span>${name}</span><b>${val}</b>${m?`<span class="m">${m}</span>`:''}${s?`<span class="s">${s}</span>`:''}</li>`;
const led=(h,rows,after='')=>`<section><h2>${h}</h2><ul class="led">${rows.join('')}</ul>${after}</section>`;

/* the steps, folded away until asked for. The key values stay on the folded row. */
const steps=(rows,key='')=>`<section><details class="math"${S.math?' open':''}><summary id="math"><b>The math</b>${key?`<span>${key}</span>`:''}</summary><ul class="led">${rows.join('')}</ul></details></section>`;
const keys=(p,kg,x)=>`<i>k</i>\u00a0${d3(p.k)}${x?` (CrCl predicts\u00a0${d3(x.k)})`:''}, half-life\u00a0${d1(p.half)}\u00a0h, V<sub>d</sub>\u00a0${d1(p.vd)}\u00a0L (${d2(p.vd/kg)}\u00a0L/kg), Cl\u00a0${d1(p.cl)}\u00a0L/h`;

/* ---------- entries ---------- */
const LIM={age:[17,110,'years'],wt:[30,350,'kg'],scr:[.2,15,'mg/dL'],mgd:[100,4000,'mg'],inf:[.5,6,'hours'],c1:[1,150,'mcg/mL'],c2:[1,150,'mcg/mL'],pwt:[.3,250,'kg'],gaw:[22,43,'weeks'],gad:[0,6,'days'],pna:[0,180,'days'],page:[0,18,''],pht:[40,200,'cm'],pscr:[.1,10,'mg/dL']};
LIM.smg=LIM.mgd;LIM.sinf=LIM.inf;LIM.s1=LIM.c1;LIM.s2=LIM.c2;LIM.c0=LIM.c1;LIM.hdl=LIM.c1;LIM.crcl=[2,250,'mL/min'];LIM.nd=[1,40,'doses'];LIM.ld=[250,3000,'mg'];LIM.sld=[0,4000,'mg'];LIM.gl=[1,96,'hours'];
const DEF={kid:'stable',htu:'in',hdt:'after',hdp:'high',c2d:'0',iv:'12',pat:'pre',who:'adult',whos:'adult',rd:'first',trg:'',ind2:'std',nd:'',pk:'neo',pu:'y',ind:'std',chd:'no'};
/* in or cm is the only thing remembered from one patient to the next */
let unit='in';try{if(localStorage.getItem('vanc-htu')==='cm')unit='cm'}catch{}
const blank=()=>({...DEF,htu:unit});
let S={v:blank(),reg:{},ex:'',edited:false,math:false,at:0,t:'start'};
const IN=(k,o)=>`<div class="in"><input id="${o.id||k}" data-k="${k}" type="text" inputmode="${o.t?'numeric':'decimal'}" autocomplete="off" enterkeyhint="next" aria-describedby="${o.id||k}-e"${o.t?' maxlength="5" placeholder="hhmm"':''}${o.a?` aria-label="${o.a}"`:''}>${o.u?`<span aria-hidden="true">${o.u}</span>`:''}</div><small class="err" id="${o.id||k}-e" hidden></small>`;
const F=(k,label,o={})=>`<div class="f ${o.c||''}" data-f="${k}"><label for="${o.id||k}">${label}</label>${IN(k,o)}</div>`;
const SEL=(k,label,opts,o={})=>`<div class="f ${o.c||''}" data-f="${k}"><label for="${o.id||k}">${label}</label><select id="${o.id||k}" data-k="${k}">${opts.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div>`;
const SEG=(k,label,opts,o={})=>`<fieldset class="f ${o.c||'w'}" data-f="${k}"><legend>${label}</legend><div class="seg">${opts.map(([v,t])=>`<label><input type="radio" name="${o.id||k}" id="${o.id||k}-${v}" data-k="${k}" value="${v}"><span>${t}</span></label>`).join('')}</div></fieldset>`;
const UN=(k,label,uk,us,o={})=>`<div class="f ${o.c||''}" data-f="${k}"><label for="${k}">${label}</label><div class="unit"><input id="${k}" data-k="${k}" type="text" inputmode="decimal" autocomplete="off" enterkeyhint="next" aria-describedby="${k}-e"><select id="${uk}" data-k="${uk}" aria-label="${label} unit">${us.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select></div><small class="err" id="${k}-e" hidden></small></div>`;
const G=(h,x)=>`<div class="grp">${h?`<h3>${h}</h3>`:''}<div class="g">${x}</div></div>`;
const LV=(n,k,tk,label)=>`<div class="lv" data-lv="${n}">${F(k,label,{u:'mcg/mL'})}${F(tk,'Drawn at',{t:1})}${GAP(tk)}</div>`;
const isPed=()=>S.t==='first-dose'?S.v.who==='ped':S.t==='steady-state'&&S.v.whos==='ped'&&S.v.pat!=='tr';
const GAP=k=>`<p class="gap" data-gap="${k}"></p>`,WHO=[['adult','Adult'],['ped','Under 17']];
/* trough goals for children, by infection */
const IND2=(id,c='w')=>SEG('ind2','Infection',[['std','Other'],['men','Meningitis']],{id,c}),isMen=()=>S.v.ind2==='men'&&!isPed();
const GOALS={cns:{lo:15,hi:20,t:'15 to 20',n:'CNS infection'},bone:{lo:10,hi:20,t:'10 to 20',n:'Bone, joint or MRSA lung infection'},other:{lo:7,hi:Infinity,t:'7 or higher',n:'Other infections'}};
/* how many doses have been given, so levels before steady state can still be used */
const ND=SEL('nd','Dose number',[['','Choose'],['2','2nd'],['3','3rd'],['4','4th'],['5','5th'],['6','6th'],['ss','7th +']])+F('sld','Load, 0 if none',{u:'mg'})+F('gl','From load start to next dose start',{u:'h',c:'w row'})+'<p class="hint w" data-hint></p>';
const TRG=id=>SEL('trg','Infection and trough goal',[['','Choose one'],['cns','CNS: 15 to 20'],['bone','Bone, joint, lung: 10 to 20'],['other','Other: 7 or higher']],{id,c:'w'}),CMP='<div class="cmp w" data-cmp hidden></div>';
const TASKS={
'start':{ask:'Enter patient details',f:
  G('',SEG('kid','Kidney function',[['stable','Stable'],['aki','AKI'],['hd','HD'],['crrt','CRRT']]))+
  G('Patient',F('age','Age',{u:'years'})+F('wt','Actual weight',{id:'wt-s',u:'kg'})+F('scr','Creatinine',{u:'mg/dL'})+
  SEG('sex','Sex',[['m','Male'],['f','Female']],{c:'h'})+UN('ht','Height','htu',[['in','in'],['cm','cm']],{c:'h'})+F('crcl','My CrCl (optional)',{u:'mL/min',c:'h'})+IND2('ind2-s','h'))+
  G('Level before dialysis, optional',F('hdl','Pre-HD level',{u:'mcg/mL',c:'h'})+F('ld','Last dose',{u:'mg',c:'h'}))+
  G('Dialysis',SEG('hdt','Dose given',[['after','After dialysis'],['during','During dialysis']])+SEG('hdp','Dialyzer permeability',[['high','High'],['low','Low']])),
  ex:{kid:'stable',age:'45',sex:'m',ht:'177.8',htu:'cm',wt:'100',scr:'1'},exn:"Sample patient. The worked example loads 2,500 mg."},
'first-dose':{ask:'Enter the dose and two levels',f:
  G('Dose',SEG('rd','This dose was',[['first','The first dose'],['re','A re-dose']])+LV(0,'c0','tp','Level before it')+F('mgd','Dose',{u:'mg'})+F('inf','Infused over',{u:'h'})+F('t0','Started at',{t:1}))+
  G('Levels',LV(1,'c1','t1','C1, peak')+LV(2,'c2','t2','C2, random')+
  SEL('c2d','C2 was drawn',[[0,'under 24 h after C1'],[1,'24 to 48 h after C1'],[2,'48 to 72 h after C1']],{c:'w row'}))+
  G('Patient',F('wt','Actual weight',{id:'wt-f',u:'kg',c:'h'})+SEL('who','Dosing for',WHO,{c:'h'})+TRG('trg-f')+IND2('ind2-f')+CMP),
  ex:{wt:'100',mgd:'2500',inf:'2.5',t0:'0730',c1:'39.5',t1:'1200',c2:'13.5',t2:'2200',c2d:'0',who:'adult'},exn:"Sample patient. Expected answer: 1,250 mg q12h, k 0.107, Vd 44.8 L, peak 35.6, trough 11.5."},
'steady-state':{ask:'Enter the current dose and two levels',f:
  G('Current dose',F('smg','Dose',{u:'mg'})+SEL('iv','Every',TAUS.map(n=>[n,n+' h']))+F('sinf','Infused over',{u:'h'})+F('ts0','Started at',{t:1})+F('tl','Started at',{t:1})+ND)+
  G('Levels',SEG('pat','Which levels',[['pre','Trough, dose, peak'],['post','Both after one dose'],['tr','Trough only']])+LV(2,'s2','ts2','C2, trough')+LV(1,'s1','ts1','C1, peak'))+
  G('Patient',F('age','Age',{id:'age-t',u:'years',c:'h'})+F('wt','Actual weight',{id:'wt-t',u:'kg',c:'h'})+SEL('whos','Dosing for',WHO,{c:'h'})+TRG('trg-s')+IND2('ind2-s2')+CMP),
  ex:{wt:'100',smg:'1500',iv:'12',sinf:'1.5',pat:'pre',s2:'12.5',ts2:'1030',ts0:'1100',s1:'38.8',ts1:'1430',whos:'adult',nd:'ss'},exn:"Sample patient. Expected answer: AUC 660, then 750 mg q8h for an AUC of 495, peak 32.1, trough 11.9."},
'pediatric':{ask:'Enter age and weight',f:
  G('',SEG('pk','Dosing table',[['neo','Neonate'],['kid','Child']]))+
  G('Patient',F('gaw','Born at',{u:'weeks'})+F('gad','Plus',{u:'days'})+F('pna','Age now',{u:'days'})+
  UN('page','Age','pu',[['y','yr'],['m','mo']],{c:'h'})+F('pwt','Weight',{u:'kg',c:'h'})+
  F('pht','Height, optional',{u:'cm',c:'h'})+F('pscr','Creatinine, optional',{u:'mg/dL',c:'h'}))+
  G('Condition',SEL('ind','Treating',[['std','Bacteremia, SSTI, CF exacerbation'],['deep','Pneumonia, bone/joint, CNS']],{c:'w'})+
  SEL('chd','Heart disease',[['no','None of these'],['cpb','After cardiopulmonary bypass'],['hf','Admitted, heart failure history']],{c:'w'}))}
};
$('#tasks').innerHTML=Object.entries(TASKS).map(([id,t])=>`<div class="task" data-t="${id}" hidden><form class="form" novalidate><p class="ex w" hidden></p>${t.f}${t.ex?`<button class="try w" type="button" data-act="ex">Fill in a sample patient</button>`:''}</form><div class="out"><div data-o="w"></div><div data-o="l"></div><div data-o="t"></div><div data-o="adj"></div><div data-o="n"></div><div data-o="f"></div><div data-o="h"></div></div></div>`).join('');
const SHOW={
 'start':v=>({stable:'age sex ht wt scr crcl ind2',aki:'ht wt',hd:'wt hdt hdp hdl ld',crrt:'wt'})[v.kid],
 'pediatric':v=>({neo:'gaw gad pna pwt',kid:'page pwt ind chd pht pscr'})[v.pk],
 'first-dose':v=>'rd mgd inf t0 c1 t1 c2 t2 c2d wt who'+(v.rd==='re'?' c0 tp':'')+(v.who==='ped'?' trg':' ind2'),
 'steady-state':v=>'smg iv sinf pat nd s2 ts2 wt '+(+v.nd?'sld ':'')+(+v.nd&&val('sld').n?'gl ':'')+(v.pat==='tr'?'tl age':'ts0 s1 ts1 whos')+(v.whos==='ped'&&v.pat!=='tr'?' trg':' ind2')};
const NAME={age:'age',crcl:'CrCl',hdl:'level',ld:'last dose',nd:'dose number',sld:'loading dose (0 if none)',gl:'hours from load to next dose',tl:'dose time',sex:'sex',ht:'height',wt:'weight',scr:'creatinine',mgd:'dose',c0:'level before the dose',tp:'its draw time',trg:'infection',inf:'infusion time',t0:'start time',c1:'C1',t1:'C1 time',c2:'C2',t2:'C2 time',smg:'dose',sinf:'infusion time',s1:'C1',ts1:'C1 time',s2:'C2',ts2:'C2 time',ts0:'dose start',pwt:'weight',gaw:'weeks at birth',pna:'age in days',page:'age'};
const TIMES=['tl','tp','t0','t1','t2','ts0','ts1','ts2'];
function val(k){ /* {n} good, {miss} empty, {err} bad */
  const raw=(S.v[k]??'').toString().trim();if(!raw)return{miss:1};
  if(k==='sex'||k==='trg'||k==='nd')return{n:raw};
  if(TIMES.includes(k)){const c=clock(raw);return c==null?(raw.length<3?{miss:1}:{err:'Use 24-hour time, like 0730'}):{n:c}}
  const t=raw.replace(/^(\d),(\d{3})$/,'$1$2');if(!/^\d*\.?\d+$|^\d+\.$/.test(t))return{err:'Enter a number'};
  const n=+t;
  if(k==='ht'){const cm=S.v.htu==='in'?n*2.54:n;return cm<120||cm>230?{err:S.v.htu==='in'?'Expected 47 to 91 in':'Expected 120 to 230 cm'}:{n:cm}}
  if(k==='page'){const y=S.v.pu==='m'?n/12:n;return y>18.99?{err:'Use the adult tabs'}:{n:y}}
  if(k==='wt'&&isPed())return n<.4||n>350?{err:'Check the weight'}:{n};
  if((k==='mgd'||k==='smg')&&isPed())return n<5||n>4000?{err:'Check the dose'}:{n};
  if(k==='sld'&&n&&(isPed()?n<5:n<500))return{err:isPed()?'Enter 0, or 5 mg or more':'Enter 0, or 500 or more'};
  if(k==='age'&&n<17)return{err:S.t==='steady-state'?'Adults only':'Under 17: use Peds'};
  const l=LIM[k];return l&&(n<l[0]||n>l[1])?{err:`Expected ${l[0]} to ${l[1]} ${l[2]}`.trim()}:{n};
}
function need(ks,opt=[]){const o={},miss=[];let bad=false;for(const k of ks){const r=val(k);if(r.miss)miss.push(NAME[k]);else if(r.err)bad=true;else o[k]=r.n}for(const k of opt){const r=val(k);if(r.err)bad=true;else if(!r.miss)o[k]=r.n}return{o,miss,bad,ok:!miss.length&&!bad}}
/* within 5% of a limit, keeping and changing are both reasonable: that is about the error in the levels themselves */
const edge=x=>{const l=x>=380&&x<=420?400:x>=570&&x<=630?600:0;return l?[`AUC now is ${num(x)}, within 5% of ${l}. That is about the error in the levels themselves, so keeping this dose or changing it can both be reasonable.`]:[]};
const early_=()=>+S.v.nd?['sld',...(val('sld').n?['gl']:[])]:[],small=(ld,d)=>ld&&ld<d?[`The load, ${mg(ld)}, is smaller than the current dose. Check it.`]:[];
const firstDoses=(nd,ld,tau,gl)=>`Counted ${nd} doses so far, ${ld?`a ${mg(ld)} load, the next dose ${hr(gl)} later${nd>2?`, then every ${tau} h`:''}`:`with no load, given every ${tau} h`}. AUC, peak and trough are what this dose reaches at steady state.`;
const list=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
/* every screen returns {a: answer bar, w: warnings, h: sections} */
const begun=()=>[...document.querySelectorAll(`[data-t="${S.t}"] input[data-k]:not([type=radio])`)].some(e=>e.value&&!e.closest('[hidden]'))||(S.t==='start'&&!!S.v.sex);
const cells=d=>`<dl class="cells${d?'':' idle'}"${d?'':' aria-hidden="true"'}>${(d||[['AUC','–'],['Peak','–'],['Trough','–'],['mg/kg','–']]).map(([t,v,s])=>`<div${s?` data-s="${s}"`:''}><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
const rows=()=>S.t==='steady-state'||(S.t==='start'&&S.v.kid==='stable')?3:S.t==='first-dose'?2:1;
const idle=()=>rows()>1?cells():'';
/* a warning that changes what you would order, marked so it reads first */
const BIG=/Held to 4,500|This close together|[Rr]echeck|Check |above 20\.|above 600|below 400|mg a day|over the 2,500|being read as|mg\/kg per dose is|isn't possible|onsider dosing by level/;
const wait=r=>({a:`<p class="q">${r.miss.length?!begun()?TASKS[S.t].ask:`Still needs ${list(r.miss)}`:'Fix the entry marked in red'}</p>`+idle(),w:[],h:''});
const stop=t=>({a:`<p class="q">${t}</p>`+idle(),w:[],h:''});
const line=(lab,big,sm)=>`<p${sm?' class="sm"':big.length>16?' class="long"':''}>${lab?`<span class="lab">${lab}</span>`:''}<b>${big}</b></p>`;
const stats=(r,kg,guess)=>{const s=st(r.auc),g=guess&&s[0]==='ok';return cells([[`AUC, <em>${g?'est.':s[0]==='ok'?s[1]:s[0]}</em>`,num(r.auc),g?'est':s[0]],['Peak',d1(r.pk)],['Trough',d1(r.tr)],['mg/kg',d1(r.mg/kg)]])};

/* ---------- regimens ---------- */
let CH=null;
/* both goals, as shown on screen: AUC of 400 to 600 and trough of 10 to 20. In children the trough goal goes by infection */
const TOP=5,NEAR=3;
function chooser({k,vd,ped,kg,step=250,cur,now,keep,slow,maxDay=Infinity}){
  const men=!ped&&isMen(),goal=ped?GOALS[S.v.trg]:men?ADULT.men:ADULT.std,tOk=t=>inGoal(t,goal.lo,goal.hi),aOk=o=>o.auc>=399.5&&o.auc<=600.5,meets=o=>aOk(o)&&tOk(o.tr),
    /* adults: AUC at goal, trough up to 1 under it. Close enough to offer, in a group of its own */
    under=t=>!ped&&justUnder(t,goal.lo),nearly=o=>aOk(o)&&under(o.tr);
  const opts=ped?pedRegimens({k,vd,step,tau:keep,lo:goal.lo,hi:goal.hi,kg}):regimens({k,vd,kg,step,keep,men,maxDay}),
    /* in meningitis, an AUC at goal isn't enough to keep a dose whose trough misses 15 to 20, if another dose reaches both */
    swap=men&&!!cur&&!slow&&!tOk(now.tr)&&!under(now.tr)&&opts.some(o=>meets(o)&&doable(o.mg,kg)&&!(o.mg===now.mg&&o.tau===now.tau));
  if(swap)cur=null;
  const plan=ped?{goal,calc:opts.calc,pref:opts.pref,now:keep}:null,base=cur||opts.best,m=S.reg[S.t]&&{...S.reg[S.t],mg:Math.min(S.reg[S.t].mg,CAP)};
  /* the current dose keeps the peak and trough that came from the patient's own levels */
  const own=(o,t=0)=>now&&o.mg===now.mg&&o.tau===now.tau&&(!t||t===now.t)?{...o,t:now.t,pk:now.pk,tr:now.tr,from:now.from}:o;
  opts.forEach((o,i)=>{opts[i]=own(o)});
  const r=m?own(predict(m.mg,m.tau,m.t||autoInf(m.mg),k,vd),m.t):own({...base}),all=opts.filter(o=>meets(o)&&!(now&&o.mg===now.mg&&o.tau===now.tau)),fit=all.filter(o=>doable(o.mg,kg,ped?'ped':'adult')),good=fit.length?fit:all,fits=good.length>0,level=!!slow&&!m&&!cur;CH={r,step,ped};
  const isNow=o=>now&&o.mg===now.mg&&o.tau===now.tau,low1=opts.filter(o=>nearly(o)&&!isNow(o)&&doable(o.mg,kg)).slice(0,NEAR),any=fits||low1.length>0;
  if(level&&!any)return{t:'',adj:'',r,n:[],w:[],level,fits:any,plan,goal};
  /* list the best doses that meet both goals, best first. The current dose has its own row. If none does, list the closest one and say so.
     A dose set by hand that meets both goals but isn't among the best goes last */
  const same=o=>!level&&o.mg===r.mg&&o.tau===r.tau,list=fits?good.slice(0,TOP):cur||low1.length?[]:[own({...opts.best})],rows=!level&&meets(r)&&!list.some(same)&&!(now&&same(now))?[...list,r]:list,
    nears=!level&&nearly(r)&&!low1.some(same)&&!(now&&same(now))?[...low1,r]:low1;
  const head=level?(fits?'Schedules that meet both goals':'No schedule meets both goals'):fits?'Best doses that meet both goals':cur?'No other dose meets both goals':low1.length?'No dose meets both goals':'No dose meets both goals. Closest:',nowOn=now&&same(now)&&!rows.some(same);
  const ts=[...new Set([1,1.25,1.5,1.75,2,2.25,2.5,3,r.t])].sort((a,b)=>a-b),cell=a=>`<td${a<399.5||a>600.5?' class="off"':''}>${num(a)}</td>`,low=a=>`<td${!tOk(a)&&!under(a)?' class="off"':''}>${d1(a)}</td>`;
  const line1=(o,i)=>`<tr${same(o)?' data-on':''}><td><button type="button" id="op${i}" data-act="op" data-mg="${o.mg}" data-tau="${o.tau}" aria-pressed="${same(o)}">${num(o.mg)}<span class="mg"> mg</span> q${o.tau}h</button></td><td>${d1(o.mg/kg)}</td>${cell(o.auc)}<td>${d1(o.pk)}</td>${low(o.tr)}</tr>`;
  const t=`<section><h2>${head}</h2><table class="reg"><thead><tr><th>Tap to pick</th><th>mg/kg</th><th>AUC</th><th>Peak</th><th>Trough</th></tr></thead><tbody>${now?`<tr data-now${nowOn?' data-on':''}><td>${now.mg<=CAP?`<button type="button" id="opn" data-act="op" data-mg="${now.mg}" data-tau="${now.tau}" aria-pressed="${same(now)}">Now ${num(now.mg)}\u00a0q${now.tau}h</button>`:`<span>Now ${num(now.mg)}\u00a0q${now.tau}h</span>`}</td><td>${d1(now.mg/kg)}</td>${cell(now.auc)}<td>${d1(now.pk)}</td>${low(now.tr)}</tr>`:''}${rows.map(line1).join('')}</tbody>${nears.length?`<tbody class="near"><tr><th colspan="5" scope="rowgroup">Just under the trough goal of ${goal.lo}</th></tr>${nears.map((o,i)=>line1(o,i+rows.length)).join('')}</tbody>`:''}</table></section>`;
  const adj=`<div class="adj f"><div><label for="rmg">Dose, mg</label><div class="step"><button type="button" id="dn" data-act="dn" aria-label="Lower the dose">−</button><input id="rmg" type="text" inputmode="numeric" autocomplete="off" enterkeyhint="done" value="${r.mg}"><button type="button" id="up" data-act="up" aria-label="Raise the dose"${r.mg>=CAP?' disabled':''}>+</button></div></div><div><label for="rtau">Every</label><select id="rtau">${TAUS.map(n=>`<option value="${n}"${n===r.tau?' selected':''}>${n} h</option>`).join('')}</select></div><div><label for="rt">Infuse over</label><select id="rt">${ts.map(n=>`<option value="${n}"${n===r.t?' selected':''}>${n} h</option>`).join('')}</select></div></div>`;
  const w=[];
  if(r.auc<399.5)w.push(`Predicted AUC is ${num(r.auc)}, below 400.`);if(r.auc>600.5)w.push(`Predicted AUC is ${num(r.auc)}, above 600.`);
  const T=r.from?`${r.from} trough`:'Predicted trough';
  const tr=Math.round(r.tr*10)/10;
  if(tr>20)w.push(`${T} is ${d1(r.tr)}, above 20.`);
  else if(tr<goal.lo&&!under(r.tr))w.push(`${T} is ${d1(r.tr)}, below ${goal.lo}.`);
  if(maxDay<Infinity&&r.day>maxDay+.5)w.push(`This is ${mg(r.day)} a day. Starting doses in obesity typically stay at or under ${mg(maxDay)}.`);
  const n=swap&&!m?[`The current dose has an AUC at goal, but a trough of ${d1(now.tr)}. This one reaches 15 to 20 for meningitis.`]:[];
  if(under(r.tr)&&!level)n.unshift(`${T} is ${d1(r.tr)}, just under the goal of ${goal.lo} to ${goal.hi}.`);
  if(r.tau>24&&!level)n.push('The AUC for an interval over 24 hours is a daily average. The first 24 hours run higher.');
  if(tr>15&&tr<=20&&!level)(men?n:n).unshift(`${T} is ${d1(r.tr)}.${men?' This is the meningitis goal. AKI risk rises above 15.':' AKI risk rises above 15.'}`);
  if(!ped&&wtOff(r.mg/kg)&&!level)(m?w:n).unshift(`This is ${d1(r.mg/kg)} mg/kg per dose, outside the preferred 10 to 20.`);
  if(!level&&kg&&!doable(r.mg,kg,ped?'ped':'adult'))w.unshift(`${d1(r.mg/kg)} mg/kg per dose is ${r.mg/kg<10?'lower':'higher'} than this guideline's ${ped?'tables go':'doses go'}. Check the numbers.`);
  return{t,adj,r,n,w:level?[]:w,mine:!!m,kept:!m&&!!cur,level,fits:any,near:nearly(r),plan,goal};
}
/* the steps every regimen shares */
/* children: how the interval was reached */
const pedTau=(p,ch,r=ch.r,c=ch.plan)=>row('Interval',`q${r.tau}h`,ch.kept?'':`${fr('ln(40 / 10)',K)} + <i>t</i> = ${fr('ln(4)',d3(p.k))} + ${trim(c.calc-L(4)/p.k)} = ${hr(r1(c.calc))}`,
  ch.mine?'Your choice':ch.kept?'The current dose, kept because its AUC is at goal':r.tau===c.now?'The current interval, with the daily dose changed in proportion to the AUC':r.tau===c.pref?'The standard interval closest to the calculated one':`${c.now?'The current interval':'The interval closest to that'} has no dose that meets both goals within 22.5 mg/kg. This one comes closest, with the trough nearest to 10`);
const regMath=(p,ch,kg,r=ch.r)=>[
  ...(ch.goal.t?[row('Trough goal',ch.goal.t,'',ch.goal.n)]:[]),
  ch.plan?pedTau(p,ch):row('Interval',`q${r.tau}h`,'',ch.mine?'Your choice':ch.kept?'The current dose, kept because its AUC is at goal':ch.near?`No dose has an AUC of 400 to 600 and a trough of ${ch.goal.lo} to ${ch.goal.hi}, so this is the best with a trough up to 1 under it`:`AUC of 400 to 600 and trough of ${ch.goal.lo} to ${ch.goal.hi}, then a dose worth ordering, then q8h, q12h or q24h, then the trough closest to ${ch.goal.plo} to ${ch.goal.phi}, then 10 to 20 mg/kg`),
  row('Dose for an AUC of 500',mg(p.tdd*r.tau/24),`${fr('daily dose × '+TAU,'24')} = ${fr(`${num(p.tdd)} × ${r.tau}`,'24')}`,`Using ${mg(r.mg)}${kg?`, ${d1(r.mg/kg)} mg/kg`:''}, over ${hr(r.t)}`),
  row('AUC of the chosen regimen',num(r.auc),`${fr('dose given per day','Cl')} = ${fr(num(r.day),d2(p.cl))}`),
  ...(r.from?[row('Peak and trough on this dose',`${d1(r.pk)} and ${d1(r.tr)}`,'',r.from==='Measured'?'The true peak and trough above':'From the trough and the k above')]:[
  row('Predicted peak',d1(r.pk)+' mcg/mL',`${fr(`(dose / <i>t</i>) × (1 − ${ex('<i>kt</i>')})`,`${K} × ${VD} × (1 − ${ex('<i>kτ</i>')})`)} = ${fr(`${num(r.mg/r.t)} × (1 − ${ex(`${d3(p.k)} × ${trim(r.t)}`)})`,`${d3(p.k)} × ${d1(p.vd)} × (1 − ${ex(`${d3(p.k)} × ${r.tau}`)})`)}`),
  row('Predicted trough',d1(r.tr)+' mcg/mL',`peak × ${ex('<i>k</i>(<i>τ</i> − <i>t</i>)')} = ${d1(r.pk)} × ${ex(`${d3(p.k)} × ${trim(r.tau-r.t)}`)}`)])];
const isSlow=k=>k<=kFromCrcl(30.49);
const slow=(k,ch)=>!isSlow(k)?[]:ch.plan?[`Clearance is slow. The calculated interval is ${num(ch.plan.calc)} h, longer than any schedule here, so ${ch.level?`dose by level.${ch.fits?' If you need a schedule, tap one in the table.':''}`:'consider extending the interval or dosing by level.'}`]:[ch.level?`Clearance this slow matches a CrCl of 30 or below, so dose by level. ${ch.fits?'If you need a schedule, tap one in the table.':'No schedule meets both the AUC and trough goals.'}`:'Clearance this slow matches a CrCl of 30 or below, where scheduled doses aren\'t recommended. Consider dosing by level.'];
/* the answer bar when there is no schedule to give: when the level is low enough to dose again */
const byLevel=(from,t,p)=>`<p><b>Dose by level</b></p>`+cells([['Level under 20',from<20?'Now':at(t,L(from/20)/p.k)],['Half-life',d1(p.half)+' h']]).replace('cells','cells two');
const vdWarn=(vd,kg)=>+d2(vd/kg)<.5||+d2(vd/kg)>.9?[`Vd is ${d2(vd/kg)} L/kg. The usual range is 0.5 to 0.9, so recheck the dose, times and levels.`]:[];
/* a half-life near an hour, or a volume a patient can't have, means a mistyped level or time */
const impossible=(p,kg)=>p.k>.6||p.vd/kg<.1||p.vd/kg>2?{...stop('These levels and times don\'t fit together'),w:[`They work out to a half-life of ${p.half<.05?'under 0.1':d1(p.half)} h and a Vd of ${d2(p.vd/kg)} L/kg, which isn't possible. Recheck the dose, times and levels.`]}:null;
const fall=(from,t,k,label)=>[20,15,10].filter(x=>from>x).map(x=>{const h=L(from/x)/k;return row(`Level falls to ${x} mcg/mL`,at(t,h),'',`${d1(h)} h after ${label}`)});
/* when a new dose can start: the time the level gets down to that dose's own trough, with 20, 15 and 10 as well when the level is high */
const starts=(from,t,k,label,tr,high,due)=>{
  const one=x=>{const h=L(from/x)/k,own=x===tr;return row(own?`Level falls to the new trough, ${d1(x)}`:`Level falls to ${x} mcg/mL`,h<=.05?'Now':at(t,h),'',h<=.05?`It was already there at ${label}`:`${d1(h)} h after ${label}${own?', with no more doses':''}`)};
  return{rows:[row(due[0]<-.05?due[1].replace(' due',' was due'):due[1],at(t,due[0]),'',due[0]<-.05?`${due[2]}. Already past when ${label} was drawn`:due[2]),one(tr)],more:(high?[20,15,10]:[]).filter(x=>from>x).map(one)}};
/* the card above the dose table: when the level gets low enough, and what a dose adds when dosing by level */
const fallCard=(rows,ch,vd)=>ch.level?{l:led('Dosing by level',[...rows,row('Each 500 mg raises the level by',d1(500/vd)+' mcg/mL',`${fr('dose',VD)} = ${fr('500',d1(vd))}`)])}:rows?{f:led('When to start the new dose',rows.rows,rows.more.length?`<details class="math more"${S.more?' open':''}><summary id="more"><b>When it reaches 20, 15 and 10</b></summary><ul class="led">${rows.more.join('')}</ul></details>`:'')}:{};
/* what CrCl would have predicted, when the Start tab has been filled in */
function expected(){if(S.v.kid!=='stable'||isPed()||S.t==='pediatric')return null;const m=val('crcl').n,r=need(m?[]:['age','sex','ht','wt','scr']);if(!r.ok)return null;const c=m??crcl({age:r.o.age,sex:r.o.sex,cm:r.o.ht,kg:r.o.wt,scr:r.o.scr}).v;return{c,k:kFromCrcl(c),own:m!=null}}
const kSub=(p,x)=>`Half-life ${d1(p.half)} h${x?`. Expected from CrCl of ${num(x.c)}: <i>k</i> ${d3(x.k)}, half-life ${d1(.693/x.k)} h`:isPed()?'':'. Fill in the Start tab to compare with CrCl.'}`;
/* what a dose adds before any levels: a typical Vd */
const raises=kg=>row('Each 500 mg raises the level by about',d1(500/(.7*kg))+' mcg/mL',`${fr('500 mg',`0.7 L/kg × ${kg} kg`)}`,'From a typical Vd');
/* levels close together. After one dose, 5% lab error moves AUC up to 24% at half a half-life apart and 63% below that.
   At steady state it stays within 7% at any spacing, so only very close levels get a note */
const apart=(h,half,once)=>{const r=h/half,t=`C1 and C2 are ${d1(h)} h apart, and the half-life is ${d1(half)} h.`;
  return{w:once&&r<.75?[`${t} This close together, small lab errors change the AUC a lot.`]:[],n:once&&r>=.75&&r<1?[`${t} Small lab errors matter more when levels are this close.`]:!once&&r<.5?[`${t} The AUC is still sound, but k and the troughs at other intervals are less sure.`]:[]}};
/* measured k far from what CrCl predicts: 2-fold either way */
const kWarn=(p,x)=>{if(!x)return[];const f=p.k/x.k;return f>2||f<.5?[`Measured k is ${d3(p.k)}, but a CrCl of ${num(x.c)} predicts ${d3(x.k)}. Recheck the levels, times and creatinine.`]:[]};

const bmiWarn=b=>r1(b)>=45?[`BMI is ${d1(b)}. Check that the weight is in kg, not pounds, and that the height is right.`]:b<14?[`BMI is ${d1(b)}. Check height and weight.`]:[];

const heavy=kg=>kg>=140?[`Weight is ${trim(kg)} kg. Check that it is in kg, not pounds.`]:[];
/* typical weight by age in years (CDC growth charts, rounded). Far off means a decimal slip or pounds */
const TYP=[[0,3.5],[.25,6],[.5,7.8],[1,9.8],[2,12.5],[4,16.5],[6,21],[8,26],[10,33],[12,42],[14,51],[16,59],[19,66]];
const kidWt=(y,kg)=>{let i=1;while(i<TYP.length-1&&TYP[i][0]<y)i++;const[a,b]=[TYP[i-1],TYP[i]],m=a[1]+(b[1]-a[1])*Math.min(1,(y-a[0])/(b[0]-a[0]));return kg>1.9*m||kg<.55*m?[`Typical weight at this age is about ${m<10?d1(m):num(m)} kg. Check that ${trim(kg)} kg is right, and in kg.`]:[]};
const neoWt=(w,kg)=>{const[lo,hi]=w<=28?[.3,2]:w<=32?[.4,3.2]:w<=36?[.8,4.8]:w<=43?[1.3,6.5]:[1.8,12];return kg<lo||kg>hi?[`${trim(kg)} kg is far from typical at ${w} weeks. Check the decimal, and that it is in kg.`]:[]};

/* ---------- screens ---------- */
const OUT={
'start'(){
  const v=S.v,max='Maximum 2,500 mg';
  if(v.kid==='hd'){
    const r=need(['wt']);if(!r.ok)return wait(r);
    const q=need(['wt'],['hdl','ld']),hdl=q.o.hdl,T={after:{high:[25,10,10],low:[25,7.5,7.5]},during:{high:[35,10,15],low:[30,7.5,10]}}[v.hdt][v.hdp],kg=r.o.wt,ld=Math.min(CAP,near(T[0]*kg,250)),a=Math.min(CAP,near(T[1]*kg,250)),b=Math.min(CAP,Math.max(a,near(T[2]*kg,250))),per=T[1]===T[2]?T[1]:T[1]+' to '+T[2];
    const vd=.7*kg,lvl=hdl!=null?(()=>{const d=q.o.ld,want=r1(hdl)<15,lt=r1(hdl)<20;
      return{want,lt,rows:[row('Level before dialysis',d1(hdl)+' mcg/mL','',`Goal 15 to 20${d?`, after ${mg(d)}`:''}`),
        row(want?'Give the scheduled dose':lt?'Your judgment':'Hold this session',want?span(a,b):lt?span(a,b)+'?':'No dose','',
          want?'Under 15 is the usual trigger to re-dose':lt?'15 to 20 is the goal. Under 20 can still be re-dosed for a life-threatening infection':'Above 20. Recheck before the next session'),
        row('This dose would raise the level by',d1(a/vd)+(a===b?'':' to '+d1(b/vd))+' mcg/mL',`${fr('dose',VD)} = ${fr(num(a),d1(vd))}`,'Before any dialysis removes it')]}})():null;
    return{a:hdl!=null?line('',lvl.want?'Give the scheduled dose':lvl.lt?'Re-dose or hold':'Hold this dose')+`<p class="st"><span>level <strong>${d1(hdl)}</strong>, goal 15 to 20</span></p>`:line('Load',mg(ld)+' once',1)+line('Then',span(a,b))+`<p class="st"><span>${v.hdt==='after'?'after':'during'} each dialysis, three times a week</span></p>`,w:heavy(kg),f:lvl?led('From the level before dialysis',lvl.rows):'',h:
      steps([row('Loading dose',mg(ld),`${T[0]} mg/kg × ${kg} kg = ${mg(T[0]*kg)}`,`Rounded to 250 mg. ${max}.`),row('Maintenance, three times a week',span(a,b),`${per} mg/kg × ${kg} kg = ${T[1]===T[2]?mg(T[1]*kg):num(T[1]*kg)+' to '+mg(T[2]*kg)}`,`Rounded to 250 mg. ${max}.`)])+
      led('Targets',[row('Re-dose if pre-HD level','under 15 mcg/mL','','Under 20 mcg/mL for a life-threatening infection'),row('Goal before HD','15 to 20 mcg/mL','','Likely an AUC of 400 to 600 over the previous 24 hours'),raises(kg)])};
  }
  if(v.kid==='crrt'){
    const r=need(['wt']);if(!r.ok)return wait(r);const kg=r.o.wt,ld=loading(kg,20,25,false);
    return{a:line('Load',mg(ld.mg)+' once')+line('Then','dose from two levels',1),w:heavy(kg),h:
      steps([row('Loading dose',mg(ld.mg),`20 to 25 mg/kg × ${kg} kg = ${num(20*kg)} to ${mg(25*kg)}`,`Range ${span(ld.a,ld.b)}. Rounded to 250 mg. ${max}.`)])+
      led('Maintenance dose',[row('Calculate it in the','<a href="#first-dose">First dose tab</a>','','CrCl can\'t predict clearance on CRRT, so it takes two levels. Choose "A re-dose" if drug was already on board.'),row('AUC goal','400 to 600')])};
  }
  if(v.kid==='aki'){
    const r=need(['ht','wt']);if(!r.ok)return wait(r);const kg=r.o.wt,bmi=kg/(r.o.ht/100)**2,ob=r1(bmi)>=30,lo=ob?20:25,hi=ob?25:30,ld=loading(kg,lo,hi,!ob);
    return{a:line('Load',mg(ld.mg)+' once')+line('Then','re-dose when level is under 20',1),w:bmiWarn(bmi),h:
      steps([row('BMI',d1(bmi),fr(kg+' kg',`(${d2(r.o.ht/100)} m)<sup>2</sup>`),ob?'30 or more: load with 20 to 25 mg/kg':'Under 30: load with 25 to 30 mg/kg'),row('Loading dose',mg(ld.mg),`${lo} to ${hi} mg/kg × ${kg} kg = ${num(lo*kg)} to ${mg(hi*kg)}`,`Range ${span(ld.a,ld.b)}. Rounded to 250 mg. ${max}.`)])+
      led('Targets',[row('Re-dose when level is','under 20 mcg/mL','','No standard mg/kg amount is set for the re-dose. Use your judgment.'),row('Trough','15 to 20 mcg/mL'),raises(kg),row('Two levels after a dose','<a href="#first-dose">First dose tab</a>','','Choose "A re-dose" if drug was already on board.')])};
  }
  const r=val('crcl').n?need(['wt','ht'],['crcl','age','scr','sex']):need(['age','wt','scr','sex','ht'],['crcl']);
  if(!r.ok){ /* the loading dose needs only height and weight, so don't make it wait for the creatinine */
    const kg=r.o.wt,cm=r.o.ht;if(!kg||!cm||val('age').err)return wait(r);
    const bmi=kg/(cm/100)**2,ob=r1(bmi)>=30,lo=ob?20:25,hi=ob?25:30,ld=loading(kg,lo,hi,!ob);
    return{a:line('Load',mg(ld.mg)+' once')+`<p class="st"><span>${r.miss.length?`Next doses need ${list(r.miss)}`:'Fix the entry marked in red'}</span></p>`+idle(),w:bmiWarn(bmi),h:
      steps([row('BMI',d1(bmi),fr(kg+' kg',`(${d2(cm/100)} m)<sup>2</sup>`)),row('Loading dose',mg(ld.mg),`${lo} to ${hi} mg/kg × ${kg} kg = ${num(lo*kg)} to ${mg(hi*kg)}`,`${ld.a===ld.b?'':`Range ${span(ld.a,ld.b)}. `}BMI ${ob?'30 or more':'under 30'}. Rounded to 250 mg${kg<=60&&!ob?', held to 1,500 mg up to 60 kg':''}. ${max}.`)])};
  }
  const o=r.o,kg=o.wt,male=o.sex==='m',mine=o.crcl!=null,all=o.age&&o.sex&&o.scr,c0=all?crcl({age:o.age,sex:o.sex,cm:o.ht,kg,scr:o.scr}):null,c=mine?{...c0,m:o.ht/100,v:o.crcl}:c0,bmi=kg/c.m**2,ob=r1(bmi)>=30,lo=ob?20:25,hi=ob?25:30,ld=loading(kg,lo,hi,!ob),w=bmiWarn(bmi),n=[];
  const calc=all?`${c0.big?'Salazar-Corcoran':'Cockcroft-Gault'} gives ${num(c0.v)}.`:'';
  if(mine)n.push(`Using the CrCl you entered, ${num(c.v)} mL/min.${calc?' '+calc:''}`);
  if(Math.round(c.v)>120)n.push(`CrCl is ${num(c.v)} mL/min. The dose is based on a maximum of 120, so clearance could be higher.`);
  if(o.scr<.7&&!mine)w.push('Low creatinine can overstate CrCl, especially with low muscle mass.');
  const m2=`${d2(c.m)}<sup>2</sup>`;
  const body=[row('BMI',d1(bmi),fr(kg+' kg',`(${d2(c.m)} m)<sup>2</sup>`),all?`Ideal weight ${d1(c.ibw)} kg. Actual is ${num(kg/c.ibw*100)}% of ideal.`:''),
    mine?row('CrCl, entered',num(c.v)+' mL/min','',calc):row(`CrCl, ${c.big?'Salazar-Corcoran':'Cockcroft-Gault'}`,num(c.v)+' mL/min',c.big?(male?fr(`(137 − ${o.age}) × (0.285 × ${kg} + 12.1 × ${m2})`,`51 × ${o.scr}`):fr(`(146 − ${o.age}) × (0.287 × ${kg} + 9.74 × ${m2})`,`60 × ${o.scr}`)):fr(`(140 − ${o.age}) × ${kg}`,`72 × ${o.scr}`)+(male?'':' × 0.85'),c.big?'Used because actual weight is over 125% of ideal':'Uses actual weight')];
  body.push(row('Loading dose',mg(ld.mg),`${lo} to ${hi} mg/kg × ${kg} kg = ${num(lo*kg)} to ${mg(hi*kg)}`,`${ld.a===ld.b?'':`Range ${span(ld.a,ld.b)}. `}BMI ${ob?'30 or more':'under 30'}. Rounded to 250 mg${kg<=60&&!ob?', held to 1,500 mg up to 60 kg':''}. ${max}.`));
  if(Math.round(c.v)<=30)return{a:line('Load',mg(ld.mg)+' once')+line('Then','dose by level',1),w:[`CrCl is ${num(c.v)} mL/min. At 30 or below, dose by level instead of on a schedule.`,...w],h:steps(body)+led('Targets',[row('Re-dose when level is','under 20 mcg/mL'),raises(kg)])};
  const ck=Math.min(c.v,120),k=kFromCrcl(c.v),vd=.7*kg,p={k,vd,cl:k*vd,half:.693/k,tdd:GOAL*k*vd},ch=chooser({k,vd,kg,maxDay:ob?4500:Infinity}),R=ch.r;
  if(R.day>4500&&!ob)w.unshift(`This is ${mg(R.day)} a day. Check the creatinine and weight before using it.`);
  n.push('Predicted from CrCl and a typical Vd. The real AUC can land well above or below this.');
  if(ob&&500*p.cl>4500&&!S.reg[S.t])(R.auc<399.5?w:n).unshift(`Held to 4,500 mg a day, the usual limit for starting doses in obesity. An AUC of 500 would take about ${mg(near(p.tdd,250))} a day by these equations.`);
  if(ob)n.push('With a BMI of 30 or more, Vd and clearance are hard to predict. Two levels after the first dose are highly recommended.');
  return{a:line('Load',mg(ld.mg)+' once',1)+line('Then',`${mg(R.mg)} q${R.tau}h`)+stats(R,kg,1),w:[...w,...ch.w],n:[...n,...ch.n],t:ch.t,adj:ch.adj,f:led('When to give it',[row('First maintenance dose',`${hr(R.tau)} after the load`,'','One interval later')]),h:
    steps([...body,
      row(`Elimination rate, ${K}`,k.toFixed(4)+' /h',`0.00083 × ${num(ck)} + 0.0044`,`Half-life ${d1(p.half)} h${Math.round(c.v)>120?'. CrCl held at 120':''}`),
      row(`Volume, ${VD}`,d1(vd)+' L',`0.7 L/kg × ${kg} kg`,'Usual range 0.5 to 0.9 L/kg'),
      row('Clearance, Cl',d2(p.cl)+' L/h',`${K} × ${VD} = ${k.toFixed(4)} × ${d1(vd)}`),
      row('Daily dose for an AUC of 500',mg(p.tdd),`Cl × 500 = ${d2(p.cl)} × 500`),...regMath(p,ch,kg)],`CrCl\u00a0${num(c.v)}, `+keys(p,kg))};
},
'first-dose'(){
  const re=S.v.rd==='re',r=need([...(re?['c0','tp']:[]),'mgd','inf','t0','c1','t1','c2','t2','wt',...(isPed()?['trg']:[])]),o=r.o;let a,b,g=0;
  if(re&&o.tp!=null&&o.t0!=null){g=mod(o.t0-o.tp)/60;gap('tp',g?`${hr(g)} before the dose`:'As the dose started')}else gap('tp','');
  if(o.t0!=null&&o.t1!=null&&o.inf){a=mod(o.t1-o.t0)/60-o.inf;gap('t1',a>0?`${hr(a)} after infusion${o.t1<o.t0?', <b>next day</b>':''}`:'Before the infusion ended',a<=0)}else gap('t1','');
  if(o.t1!=null&&o.t2!=null){b=mod(o.t2-o.t1)/60+24*S.v.c2d;gap('t2',b>0?`${hr(b)} after C1${o.t2<o.t1&&S.v.c2d==='0'?', <b>next day</b>':''}`:'Same time as C1',b<=0)}else gap('t2','');
  if(!r.ok)return wait(r);
  if(a<=0||b<=0)return stop('Check the draw times');
  if(o.c1<=o.c2)return stop('C1, the peak, must be higher than C2');
  const ped=isPed(),kg=o.wt,p=firstDose({mg:o.mgd,inf:o.inf,c1:o.c1,c2:o.c2,after:a,gap:b,...(re?{c0:o.c0,before:g}:{})}),no=!(p.cmax>p.left)?{...stop('These levels don\'t fit together'),w:[`${d1(p.left)} mcg/mL would be left from the level before the dose, and the peak was ${d1(p.cmax)}. Recheck the levels and times.`]}:impossible(p,kg);if(no)return no;
  const ch=chooser({k:p.k,vd:p.vd,ped,kg,step:stepFor(ped,kg),slow:isSlow(p.k)}),R=ch.r;
  if(!R.mg)return stop('No regimen fits. Check the dose, levels and times');
  const x=expected(),w=[...(R.day>4500?[`This is ${mg(R.day)} a day. Check the dose, times and levels.`]:[]),...vdWarn(p.vd,kg),...kWarn(p,x),...slow(p.k,ch),...ch.w],end=o.t0+(o.inf+a+b)*60;
  if(a>6)w.unshift(`C1 is being read as ${hr(a)} after the infusion ended. Check the times.`);
  if(a<(ped?1:2)-.01)w.unshift(`C1 was drawn ${hr(a)} after the infusion. Allow ${ped?1:2} h for the drug to distribute. Drawn sooner, k may read high.`);
  const close=apart(b,p.half,1);w.unshift(...close.w);
  if(o.t2<o.t1&&b>=18&&S.v.c2d==='0')w.unshift(`C2 at ${hm(o.t2)} is being read as the next day, ${hr(b)} after C1. Check the time.`);
  const fl=ch.level?fall(o.c2,end,p.k,'C2'):starts(o.c2,end,p.k,'C2',R.tr,o.c2>=20,[(o.t0+R.tau*60-end)/60,'Next dose due','One new interval after the dose that was given']);
  return{a:ch.level?byLevel(o.c2,end,p):line('Give',`${mg(R.mg)} q${R.tau}h`)+stats(R,kg),w,n:[...close.n,...ch.n],...fallCard(fl,ch,p.vd),t:ch.t,adj:ch.adj,h:
    steps([
      row(`Elimination rate, ${K}`,p.k.toFixed(4)+' /h',`${fr('ln(C1 / C2)','hours between')} = ${fr(`ln(${o.c1} / ${o.c2})`,trim(b))}`,kSub(p,x)),
      row('Peak at the end of the infusion',d1(p.cmax)+' mcg/mL',`${fr('C1',ex('<i>kt</i>′'))} = ${fr(o.c1,ex(`${d3(p.k)} × ${trim(a)}`))}`),
      ...(re?[row('Left from earlier doses',d1(p.left)+' mcg/mL',`level before × ${ex('<i>kt</i>')} = ${o.c0} × ${ex(`${d3(p.k)} × ${trim(g+o.inf)}`)}`,'At the end of the infusion')]:[]),
      row(`Volume, ${VD}`,d1(p.vd)+' L',`${fr(`(dose / <i>t</i>) × (1 − ${ex('<i>kt</i>')})`,`${K} × ${re?'(peak − left)':'peak'}`)} = ${fr(`${num(o.mgd/o.inf)} × (1 − ${ex(`${d3(p.k)} × ${o.inf}`)})`,`${d3(p.k)} × ${re?`(${d1(p.cmax)} − ${d1(p.left)})`:d1(p.cmax)}`)}`,`${d2(p.vd/kg)} L/kg. Usual range 0.5 to 0.9`),
      row('Clearance, Cl',d2(p.cl)+' L/h',`${K} × ${VD} = ${d3(p.k)} × ${d1(p.vd)}`),
      row('Daily dose for an AUC of 500',mg(p.tdd),`Cl × 500 = ${d2(p.cl)} × 500`),...(ch.level?[]:regMath(p,ch,kg))],keys(p,kg,x))};
},
'steady-state'(){
  if(S.v.pat==='tr')return troughOnly();
  const pre=S.v.pat==='pre',r=need(['smg','sinf',...(pre?['s2','ts2','ts0','s1','ts1']:['ts0','s1','ts1','s2','ts2']),'wt','nd',...early_(),...(isPed()?['trg']:[])]),o=r.o,tau=+S.v.iv;let a,b,T,toTr;
  if(o.ts0!=null&&o.ts1!=null&&o.sinf){a=mod(o.ts1-o.ts0)/60-o.sinf;gap('ts1',a>0?`${hr(a)} after infusion`:'Before the infusion ended',a<=0)}else gap('ts1','');
  if(pre){if(o.ts0!=null&&o.ts2!=null){b=mod(o.ts0-o.ts2)/60;gap('ts2',b<=tau/2?(b?`${hr(b)} before the dose`:'As the dose started'):'Not just before the dose',b>tau/2);toTr=b;if(a!=null)T=tau-(a+o.sinf+b)}else gap('ts2','')}
  else if(o.ts1!=null&&o.ts2!=null&&o.ts0!=null&&o.sinf){b=mod(o.ts2-o.ts1)/60;if(tau>24&&b<6)b+=24;T=b;toTr=tau-(a+o.sinf+b);gap('ts2',toTr>=-.01?`${hr(b)} after C1`:'After the next dose was due',b<=0||toTr<-.01)}else gap('ts2','');
  if(!r.ok)return wait(r);
  if(a<=0||!(T>0)||toTr<-.01||(pre&&b>tau/2))return stop('Check the draw times');
  if(o.s1<=o.s2)return stop('C1, the peak, must be higher than C2');
  toTr=Math.max(0,toTr);
  const ped=isPed(),kg=o.wt,nd=S.v.nd==='ss'?0:+S.v.nd; /* levels before steady state: count the doses instead of assuming one */
  const ld=o.sld||0,e=nd?early({mg:o.smg,tau,inf:o.sinf,load:ld,gapL:o.gl,kg,n:nd,c1:o.s1,c2:o.s2,t1:a+o.sinf,t2:pre?-b:b+a+o.sinf}):null;
  if(e?.two)return{...stop('These two levels aren\'t enough'),w:['This soon after a load, they fit two different clearances. A second level after the same dose would settle it. Check the load and dose number too.']};
  if(e&&!e.k)return{...stop('These levels don\'t fit the doses given'),w:['No clearance fits both levels after these doses. Check the load, dose number, times and levels.']};
  const p=e||steady({mg:o.smg,tau,inf:o.sinf,c1:o.s1,c2:o.s2,after:a,gap:T,toTr}),no=impossible(p,kg);if(no)return no;
  const ok=p.auc>=399.5&&p.auc<=600.5,over=o.smg>CAP;
  const cur=ok&&!over?predict(o.smg,tau,o.sinf,p.k,p.vd):null,at_=predict(o.smg,tau,o.sinf,p.k,p.vd),ch=chooser({k:p.k,vd:p.vd,ped,kg,step:stepFor(ped,kg),keep:tau,cur,slow:isSlow(p.k),now:{mg:o.smg,tau,auc:p.auc,pk:nd?at_.pk:p.cmax,tr:nd?at_.tr:p.ctr,t:o.sinf,from:nd?'Predicted':'Measured'}}),R=ch.r;
  if(!R.mg)return stop('No regimen fits. Check the dose, levels and times');
  const x=expected(),same=R.mg===o.smg&&R.tau===tau,w=[...(R.day>4500?[`This is ${mg(R.day)} a day. Check the dose, times and levels.`]:[]),...small(ld,o.smg),...vdWarn(p.vd,kg),...kWarn(p,x),...slow(p.k,ch),...ch.w];
  if(over)w.unshift('The current dose is over the 2,500 mg per-dose cap.');
  if(a>6)w.unshift(`C1 is being read as ${hr(a)} after the infusion ended. Check the times.`);
  if(a<(ped?1:2)-.01)w.unshift(`C1 was drawn ${hr(a)} after the infusion. Allow ${ped?1:2} h for the drug to distribute. Drawn sooner, k may read high.`);
  const close=nd&&pre?{w:[],n:[]}:apart(T,p.half,nd);w.unshift(...close.w);
  const last=pre?[o.s1,o.ts1,'C1']:[o.s2,o.ts2,'C2'],hold=ch.level?fall(last[0],last[1],p.k,last[2]):same?null:starts(last[0],last[1],p.k,last[2],R.tr,p.auc>600.5||p.ctr>20,[tau-o.sinf-a-(pre?0:b),'Next dose due','On the current schedule']),s=st(p.auc);
  return{a:`<p class="st"><span data-s="${s[0]}">AUC${nd?' on this dose':' now'} <strong>${num(p.auc)}</strong> <em>${s[1]}</em></span></p>`+(ch.level?byLevel(last[0],last[1],p):line(same?(ok?'Keep':'Same'):'New',`${mg(R.mg)} q${R.tau}h`)+stats(R,kg)),w,n:[...edge(p.auc),...(nd?[firstDoses(nd,ld,tau,o.gl)]:[]),...close.n,...ch.n],...fallCard(hold,ch,p.vd),t:ch.t,adj:ch.adj,h:
    steps([
      ...(nd?[row(`Elimination rate, ${K}`,p.k.toFixed(4)+' /h','',`The only ${K} that gives C1 / C2 = ${d1(o.s1/o.s2)} after ${nd} doses${ld?`, the first a ${mg(ld)} load`:''}. ${kSub(p,x)}`)]:[
      row('Hours between levels, <i>T</i>′',hr(T),pre?`${TAU} − (C1 time − C2 time) = ${tau} − ${trim(a+o.sinf+b)}`:'C2 time − C1 time',pre?'Assumes earlier doses were given on time':''),
      row(`Elimination rate, ${K}`,p.k.toFixed(4)+' /h',`${fr('ln(C1 / C2)','<i>T</i>′')} = ${fr(`ln(${o.s1} / ${o.s2})`,trim(T))}`,kSub(p,x))]),
      nd?row('Peak and trough at dose '+nd,`${d1(p.cmax)} and ${d1(p.ctr)}`,'',`From the doses given. At steady state this dose reaches ${d1(at_.pk)} and ${d1(at_.tr)}`):row('True peak',d1(p.cmax)+' mcg/mL',`${fr('C1',ex('<i>kt</i>′'))} = ${fr(o.s1,ex(`${d3(p.k)} × ${trim(a)}`))}`),
      nd?'':row('True trough',d1(p.ctr)+' mcg/mL',`C2 × ${ex('<i>kt</i>′')} = ${o.s2} × ${ex(`${d3(p.k)} × ${trim(toTr)}`)}`,pre?'':'Projected to when the next dose was due'),
      nd?row(`Volume, ${VD}`,d1(p.vd)+' L','',`The Vd that makes C1 come out at ${o.s1}. ${d2(p.vd/kg)} L/kg, usual range 0.5 to 0.9`):row(`Volume, ${VD}`,d1(p.vd)+' L',`${fr(`(dose / <i>t</i>) × (1 − ${ex('<i>kt</i>')})`,`${K} × peak × (1 − ${ex('<i>kτ</i>')})`)} = ${fr(`${num(o.smg/o.sinf)} × (1 − ${ex(`${d3(p.k)} × ${o.sinf}`)})`,`${d3(p.k)} × ${d1(p.cmax)} × (1 − ${ex(`${d3(p.k)} × ${tau}`)})`)}`,`${d2(p.vd/kg)} L/kg. Usual range 0.5 to 0.9`),
      row('Clearance, Cl',d2(p.cl)+' L/h',`${K} × ${VD} = ${d3(p.k)} × ${d1(p.vd)}`),
      row(nd?'AUC on this dose':'AUC now',num(p.auc),`${fr('dose given per day','Cl')} = ${fr(num(p.day),d2(p.cl))}`),
      row('Daily dose for an AUC of 500',mg(p.tdd),`${fr('daily dose now','AUC now')} × 500 = ${fr(num(p.day),num(p.auc))} × 500`),...(ch.level?[]:regMath(p,ch,kg))],keys(p,kg,x))};
},
'pediatric'(){
  const v=S.v,q=n=>n<10?d1(n):num(n),one=(a,b)=>(a===b?q(a):q(a)+' to '+q(b))+'\u00a0mg',raw='Round to what your pharmacy can measure.';
  const goals=led('Targets',[row('AUC','400 to 600'),row('Trough, CNS infection','15 to 20 mcg/mL'),row('Trough, bone, joint or MRSA lung','10 to 20 mcg/mL'),row('Trough, other infections','7 mcg/mL or higher')]);
  if(v.pk==='neo'){
    const r=need(['gaw','pna','pwt'],['gad']);if(!r.ok)return wait(r);const o=r.o,g=o.gad||0,days=Math.floor(o.pna),n=neonate(o.gaw,g,days);
    return{a:line('Give',`${q(15*o.pwt)}\u00a0mg q${n.tau}h`)+`<p class="st"><span><strong>15</strong> mg/kg per dose</span><span>PMA <strong>${n.w} weeks ${n.d} days</strong></span></p>`,w:neoWt(n.w,o.pwt),n:['Assumes normal kidney function. Extend the interval if it isn\'t.',...(n.w>=44?['At 44 weeks or more, also check the Child table, which gives higher daily doses from 1 month of age.']:[])],h:
      steps([row('Postmenstrual age',`${n.w} weeks ${n.d} days`,`${o.gaw} weeks ${g} days + ${days} days`,'Uses completed weeks, so 28 weeks 6 days counts as 28'),row('Interval',`q${n.tau}h`,'',`PMA ${n.w<=28?'28 weeks or less':n.w<=43?'29 to 43 weeks':'44 weeks or more'}${n.w<=43?`, ${days<=14?'14 days old or less':'over 14 days old'}`:''}`),row('Dose',q(15*o.pwt)+' mg',`15 mg/kg × ${o.pwt} kg`,raw),row('Infuse over','at least 1\u00a0h')])+goals};
  }
  const r=need(['page','pwt'],['pht','pscr']);if(!r.ok)return wait(r);
  const o=r.o,y=o.page,kg=o.pwt,w=kidWt(y,kg),n=[],extra=[];
  if(o.pht&&o.pscr){const f=y<1?.45:.413,c=f*o.pht/o.pscr;extra.push(row('CrCl, Schwartz',num(c)+' mL/min/1.73 m²',fr(`${f} × ${o.pht}`,o.pscr)));const low=c<(y<1?50:y<2?62:89);(low?w:n).push(low?`CrCl is about ${num(c)} mL/min/1.73 m², below normal for this age. Extend the interval.`:`CrCl is about ${num(c)} mL/min/1.73 m². These doses assume normal kidney function.`)}else n.push('Assumes normal kidney function. Extend the interval if it isn\'t.');
  let t,lo,hi,sub,math,lv;
  const daily=(d,tau)=>{t=tau;lo=hi=d*kg*tau/24;sub=`${d} mg/kg/day`;math=fr(`${d} mg/kg/day × ${kg} kg × ${tau} h`,'24 h')},each=(a,b,tau)=>{t=tau;lo=a*kg;hi=b*kg;sub=`${a===b?a:a+' to '+b} mg/kg per dose`;math=`${a===b?a:a+' to '+b} mg/kg × ${kg} kg`};
  if(y<1/12)return stop('Under 1 month old: use the Neonate table');
  if(v.chd==='cpb')each(15,15,12);
  else if(v.chd==='hf')each(15,15,'8 to 12');
  else{const z=child(y,v.ind==='deep');if(z.adult)each(15,20,'8 to 12');else daily(z.day,z.tau)}
  if(hi>CAP){lo=Math.min(lo,CAP);hi=CAP;sub+=', held to 2,500 mg per dose'}
  lv=goals;extra.push(row('Loading dose in obesity',q(Math.min(CAP,20*kg))+' mg',`20 mg/kg × ${kg} kg`,'To consider if BMI is above the 95th percentile'));
  const perDay=hi*24/(typeof t==='number'?t:8);if(perDay>4000)w.unshift(`That is up to ${mg(perDay)} a day. This table has no daily maximum, so check your own limit.`);
  return{a:line('Give',one(lo,hi)+(typeof t==='number'?` q${t}h`:` every ${t} h`.replace(/(\S) /g,'$1\u00a0')))+`<p class="st"><span>${sub}</span></p>`,w,n,h:steps([row('Dose',one(lo,hi),math,`${sub}. ${raw}`),row('Infuse over',`at least ${hr(autoInf(hi))}`),...extra])+lv};
}};
/* steady state, when the peak was missed */
function troughOnly(){
  const r=need(['smg','sinf','tl','s2','ts2','age','wt','nd',...early_()]),o=r.o;r.miss=r.miss.map(x=>x.replace('C2','trough'));const tau=+S.v.iv;let t;
  if(o.tl!=null&&o.ts2!=null){ /* the longest reading that still fits the interval, so 11.5 h on q36h is read as 35.5 h */
    t=mod(o.ts2-o.tl)/60;while(t+24<=tau+2)t+=24;gap('ts2',t<tau/2||t>tau+2?`${hr(t)} after that dose, so not a trough`:`${hr(t)} after that dose`,t<tau/2||t>tau+2)}else gap('ts2','');
  if(!r.ok)return wait(r);
  if(t<tau/2||t>tau+2||t<=o.sinf)return stop('Check the draw time');
  const kg=o.wt,vd=popVd(o.age,kg),nd=S.v.nd==='ss'?0:+S.v.nd,ld=o.sld||0,d={mg:o.smg,tau,inf:o.sinf,c:o.s2,t},pick=v=>nd?earlyTrough({...d,n:nd,load:ld,gapL:o.gl,vd:v}):trough({...d,vd:v}),p=pick(vd);
  if(!p)return{...stop('This level doesn\'t fit the doses given'),w:[`After these ${nd} doses, no clearance gives a level of ${o.s2} at ${hr(t)}. Check the load, dose number, time and level.`]};
  const no=impossible(p,kg);if(no)return no;
  const vk=vd/kg,lo=Math.min(.5,vk),hi=Math.max(.9,vk),
    ends=[pick(lo*kg),pick(hi*kg)].map(x=>x?x.auc:p.auc).sort((a,b)=>a-b),ok=p.auc>=399.5&&p.auc<=600.5,over=o.smg>CAP,
    cur=ok&&!over?predict(o.smg,tau,o.sinf,p.k,vd):null,at_=predict(o.smg,tau,o.sinf,p.k,vd),ch=chooser({k:p.k,vd,kg,keep:tau,cur,slow:isSlow(p.k),now:{mg:o.smg,tau,auc:p.auc,pk:nd?at_.pk:p.cmax,tr:nd?at_.tr:p.ctr,t:o.sinf,from:'Estimated'}}),R=ch.r,x=expected(),same=R.mg===o.smg&&R.tau===tau,s=st(p.auc),
    w=[`AUC ${nd?'on this dose':'now'} is an estimate, because Vd is assumed. If Vd is really ${trim(lo)} to ${trim(hi)} L/kg, AUC is ${num(ends[0])} to ${num(ends[1])}.`,...(R.day>4500?[`This is ${mg(R.day)} a day. Check the dose, time and level.`]:[]),...small(ld,o.smg),...kWarn(p,x),...slow(p.k,ch),...ch.w];

  if(tau-t>1.01)w.splice(1,0,`The trough was drawn ${hr(tau-t)} before the next dose was due. The estimate is most reliable within 1 h of it.`);
  if(over)w.unshift('The current dose is over the 2,500 mg per-dose cap.');
  const hold=ch.level?fall(o.s2,o.ts2,p.k,'the trough'):same?null:starts(o.s2,o.ts2,p.k,'the trough',R.tr,p.auc>600.5||p.ctr>20,[tau-t,'Next dose due','On the current schedule']);
  return{a:`<p class="st"><span data-s="${s[0]}">AUC${nd?' on this dose':' now'}, estimated <strong>${num(p.auc)}</strong> <em>${s[1]}</em></span></p>`+(ch.level?byLevel(o.s2,o.ts2,p):line(same?(ok?'Keep':'Same'):'New',`${mg(R.mg)} q${R.tau}h`)+stats(R,kg)),
    w,n:[...edge(p.auc),...(nd?[firstDoses(nd,ld,tau,o.gl)]:[]),...ch.n,'Trough only is for stable adults. Use two levels in ICU, burn and hematologic malignancy patients, or when kidney function is changing.'],...fallCard(hold,ch,vd),t:ch.t,adj:ch.adj,h:
    steps([
      row(`Volume, ${VD}, assumed`,d1(vd)+' L',`0.29 × ${o.age} + 0.33 × ${kg} + 11`,`From age and weight. ${d2(vk)} L/kg`),
      row(`Elimination rate, ${K}`,p.k.toFixed(4)+' /h',nd?'':`${o.s2} = ${fr(`(dose / <i>t</i>) × (1 − ${ex('<i>kt</i>')})`,`${K} × ${VD} × (1 − ${ex('<i>kτ</i>')})`)} × ${ex('<i>k</i>(<i>T</i> − <i>t</i>)')}`,`The only ${K} that gives this trough ${hr(t)} (<i>T</i>) after ${nd?`dose ${nd} of `:''}the dose started. ${kSub(p,x)}`),
      row('Clearance, Cl',d2(p.cl)+' L/h',`${K} × ${VD} = ${d3(p.k)} × ${d1(vd)}`),
      row(nd?'AUC on this dose, estimated':'AUC now, estimated',num(p.auc),`${fr('dose given per day','Cl')} = ${fr(num(p.day),d2(p.cl))}`),
      row('Daily dose for an AUC of 500',mg(p.tdd),`${fr('daily dose now','AUC now')} × 500 = ${fr(num(p.day),num(p.auc))} × 500`),...(ch.level?[]:regMath(p,ch,kg))],keys(p,kg,x))};
}
function gap(k,t,bad){const g=$(`[data-t="${S.t}"] [data-gap="${k}"]`);if(g){g.innerHTML=t;g.classList.toggle('err',!!bad)}}

/* ---------- wiring ---------- */
const save=()=>{try{sessionStorage.setItem('vanc-dosing',JSON.stringify({v:S.v,reg:S.reg,math:S.math,ex:S.ex,edited:S.edited,at:S.at}))}catch{}};
function fill(){document.querySelectorAll('[data-k]').forEach(e=>{const x=S.v[e.dataset.k]??'';if(e.type==='radio')e.checked=e.value===x;else if(e.value!==String(x))e.value=x})}
function draw(){
  const T=S.t,box=$(`[data-t="${T}"]`),sh=SHOW[T](S.v);
  document.querySelectorAll('.task').forEach(e=>{e.hidden=e!==box;if(e.hidden)e.querySelectorAll('[data-o]').forEach(x=>x.textContent='')});
  document.querySelectorAll('.tabs a').forEach(a=>a.hash==='#'+T?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  if(sh!=null){const on=sh.split(' '),top={start:'kid',pediatric:'pk'}[T];box.querySelectorAll('[data-f]').forEach(e=>e.hidden=!(e.dataset.f===top||on.includes(e.dataset.f)))}
  if(T==='pediatric'&&S.v.chd!=='no'&&S.v.pk==='kid')box.querySelector('[data-f=ind]').hidden=true;
  box.querySelectorAll('.grp').forEach(g=>g.hidden=![...g.querySelectorAll('[data-f]')].some(e=>!e.hidden));
  box.querySelectorAll('.lv').forEach(l=>l.hidden=![...l.querySelectorAll('[data-f]')].some(e=>!e.hidden));
  if(T==='steady-state'){ /* levels in the order they were drawn */
    const pre=S.v.pat==='pre',[a,b]=(pre?[2,1]:[1,2]).map(n=>box.querySelector(`[data-lv="${n}"]`));
    if(!(a.compareDocumentPosition(b)&4))b.before(a);
    const only=S.v.pat==='tr';
    box.querySelector('[data-f=s2] label').textContent=only?'Trough':pre?'C2, trough':'C2, later'}
  const hint=box.querySelector('[data-hint]');if(hint){hint.hidden=!+S.v.nd;hint.textContent='The number of the dose above, counting any load as the 1st. Assumes the other doses were given on time.'}
  const x=box.querySelector('.ex');x.hidden=!S.ex;x.classList.toggle('info',!S.edited&&S.ex===T);if(S.ex)x.textContent=S.edited||S.ex!==T?"Some numbers here came from the sample patient. Tap New patient before entering a real one.":TASKS[T].exn;
  const tr=box.querySelector('.try');if(tr)tr.hidden=Object.keys(S.v).some(k=>!(k in DEF)&&S.v[k]);
  const c=box.querySelector('[data-cmp]'),y=c&&expected(); /* whose creatinine the levels are compared with */
  if(c){c.hidden=!y;c.innerHTML=y?`<p>Compared with a <b>CrCl of ${num(y.c)}</b> ${y.own?'that you entered on the Start tab':`from the Start tab: ${trim(+S.v.age)} years, ${S.v.sex==='m'?'male':'female'}, creatinine ${S.v.scr}`}${S.v.ind2==='men'?'. Infection: meningitis':''}.</p><button type="button" data-act="nocmp">Not this patient</button>`:''}
  CH=null;const f=document.activeElement?.id,r=OUT[T]();
  const n=r.w.length,bar=$('#ans');bar.dataset.n=rows();bar.innerHTML=r.a;
  if(n){ /* the warning count goes on the first line with room for it */
    const ps=[...bar.querySelectorAll('p')],hot=r.w.some(t=>BIG.test(t)),tag=`<button type="button" data-act="warn"${hot?' class="hot"':''} aria-label="${n} ${hot?'important ':''}${n>1?'warnings':'warning'}, below"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 22 20.500H2ZM12 10v4.500M12 17.600v.1"/></svg>${n}</button>`;
    for(const p of ps){const h=p.offsetHeight;p.insertAdjacentHTML('beforeend',tag);if(p.offsetHeight<=h+4||p===ps[ps.length-1])break;p.lastElementChild.remove()}}
  if(r.t){ /* a shortcut to the dose list, where there is room */
    const ps=[...bar.querySelectorAll('p')];jump:for(const x of ['Doses ↓','↓'])for(const p of ps){const h=p.offsetHeight;p.insertAdjacentHTML('beforeend',`<button type="button" class="go" data-act="doses" aria-label="Go to the dose list">${x}</button>`);if(p.offsetHeight<=h+4)break jump;p.lastElementChild.remove()}}
  const put=(k,x)=>box.querySelector(`[data-o="${k}"]`).innerHTML=x||'';
  const ws=[...r.w].sort((a,b)=>BIG.test(b)-BIG.test(a));put('w',ws.length?`<ul class="warns" id="warns">${ws.map(t=>`<li${BIG.test(t)?' class="big"':''}>${t}</li>`).join('')}</ul>`:'');put('l',r.l);put('f',r.f);put('t',r.t);put('n',r.n?.length?`<ul class="notes">${r.n.map(t=>`<li>${t}</li>`).join('')}</ul>`:'');if(!S.typing)put('adj',r.adj);put('h',r.h);
  marks();document.documentElement.style.scrollPaddingTop=bar.offsetHeight+12+'px';
  if(f&&document.activeElement?.id!==f)document.getElementById(f)?.focus({preventScroll:true});
}
function marks(){
  $(`[data-t="${S.t}"]`).querySelectorAll('input[data-k]:not([type=radio])').forEach(e=>{const w=e.closest('[data-f]').querySelector('.err'),r=e===document.activeElement&&!S.blur?{}:val(e.dataset.k),bad=!!r.err;w.hidden=!bad;w.textContent=r.err||'';e.setAttribute('aria-invalid',bad)});
}
const fields=()=>[...$(`[data-t="${S.t}"]`).querySelectorAll('.form input:not([type=radio])')].filter(x=>!x.closest('[hidden]'));
const nextOf=x=>{const f=fields();return f[f.indexOf(x)+1]};
document.addEventListener('keydown',e=>{ /* the keyboard's Next key */
  if(e.key!=='Enter'||e.target.tagName!=='INPUT'||e.target.type==='radio')return;e.preventDefault();
  const n=e.target.id==='rmg'?null:nextOf(e.target);if(n){n.focus();n.select()}else e.target.blur()});
document.addEventListener('focusout',e=>{if(e.target.id==='rmg'&&CH)e.target.value=CH.r.mg});
document.addEventListener('input',e=>{
  if(e.target.id==='rmg'){ /* a typed dose: everything but this row redraws, so the keyboard stays up */
    const n=+e.target.value.replace(/[^\d.]/g,'');if(!(n>=(CH.ped?5:100)))return;
    S.reg[S.t]={mg:Math.min(n,CAP),tau:CH.r.tau,t:0};S.at=Date.now();save();S.typing=true;draw();S.typing=false;
    const t=$('#rt'),v=String(CH.r.t);if(![...t.options].some(x=>x.value===v))t.add(new Option(v+' h',v));t.value=v;$('#up').disabled=CH.r.mg>=CAP;return}
  const k=e.target.dataset?.k;if(!k)return;const prev=S.v[k];S.v[k]=e.target.value;hideUndo();
  if(k==='htu'&&!S.ex){unit=e.target.value;try{localStorage.setItem('vanc-htu',unit)}catch{}}
  if(k==='mgd'||k==='smg'){const i=k==='mgd'?'inf':'sinf',g=x=>+String(x||'').replace(',',''),n=g(e.target.value),o=g(prev);if(n>=100&&(!S.v[i]||S.v[i]===String(autoInf(o))))S.v[i]=String(autoInf(n))}
  S.reg={};
  if(S.ex)S.edited=true;S.blur=e.target.type==='radio';S.at=Date.now();$('#back').hidden=true;fill();save();draw();
  if(TIMES.includes(k)&&/^insert/.test(e.inputType||'')&&/^\d{4}$/.test(e.target.value)&&clock(e.target.value)!=null){const n=nextOf(e.target);if(n&&!n.value)n.focus()}
});
document.addEventListener('change',e=>{
  if(e.target.id==='rtau'||e.target.id==='rt'){const r=CH.r;S.reg[S.t]={mg:r.mg,tau:e.target.id==='rtau'?+e.target.value:r.tau,t:e.target.id==='rt'?+e.target.value:0};save();draw()}
  else if(e.target.dataset?.k){S.blur=true;marks();S.blur=false}
});
document.addEventListener('toggle',e=>{if(e.target.matches?.('.more')){if(e.target.isConnected)S.more=e.target.open}else if(e.target.matches?.('.math')&&e.target.isConnected&&S.math!==e.target.open){S.math=e.target.open;save()}},true);
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');if(!b)return;const a=b.dataset.act,r=CH?.r;
  if(a==='doses'){const w=$(`[data-t="${S.t}"] [data-o=t]`);scrollTo({top:w.getBoundingClientRect().top+scrollY-$('#ans').offsetHeight});return}
  if(a==='warn'){const w=$('#warns');scrollTo({top:w.getBoundingClientRect().top+scrollY-$('#ans').offsetHeight-8});return}
  if(a==='up'||a==='dn'){const n=a==='up'?down(r.mg,CH.step)+CH.step:Math.ceil(r.mg/CH.step-1e-9)*CH.step-CH.step;if(n>0&&n<=CAP)S.reg[S.t]={mg:n,tau:r.tau,t:0}}
  if(a==='nocmp'){offer();S.v={...S.v,sex:'',scr:'',ht:'',crcl:'',ind2:'std',...(S.t==='steady-state'&&S.v.pat==='tr'?{}:{age:''})};fill()} /* the weight and levels stay */
  if(a==='op')S.reg[S.t]={mg:+b.dataset.mg,tau:+b.dataset.tau,t:0};
  if(a==='ex'){hideUndo();S.v={...blank(),...TASKS[S.t].ex};S.reg={};S.ex=S.t;S.edited=false;$('#back').hidden=true;fill();scrollTo(0,0)}
  save();draw();
});
/* one tap back after New patient, until the next number goes in */
let gone=null,goneT=0;function hideUndo(){gone=null;clearTimeout(goneT);$('#undo').hidden=true;document.body.classList.remove('room')}
const typed=()=>Object.keys(S.v).some(k=>S.v[k]&&(!(k in DEF)||k!=='htu'&&S.v[k]!==DEF[k]));
$('#undo button').onclick=()=>{if(!gone)return;const g=gone;hideUndo();S={...S,...g};fill();save();draw()};
function offer(){hideUndo();gone={v:S.v,reg:S.reg,ex:S.ex,edited:S.edited,at:S.at};$('#undo').hidden=false;document.body.classList.add('room');goneT=setTimeout(hideUndo,1e4)}
$('#clear').onclick=()=>{hideUndo();if(typed())offer();
  S.v=blank();S.reg={};S.ex='';S.edited=false;S.at=0;$('#back').hidden=true;fill();save();scrollTo(0,0);draw()};
/* numbers left from earlier may belong to another patient, so say how old they are */
const old=()=>{const m=Math.round((Date.now()-S.at)/6e4);if(!S.at||S.ex||m<10||!Object.keys(S.v).some(k=>!(k in DEF)&&S.v[k]))return;
  $('#back span').textContent=`These numbers were entered ${m<60?`${m} minutes`:m<120?'over an hour':`${Math.floor(m/60)} hours`} ago.`;$('#back').hidden=false};
$('#keep').onclick=()=>{S.at=Date.now();$('#back').hidden=true;save()};$('#fresh').onclick=()=>$('#clear').click();
document.addEventListener('visibilitychange',()=>{if(!document.hidden)old()});
setInterval(()=>{if(!document.hidden)old()},3e4);
/* iPhones slide the page under the keyboard, so keep the answer at the top of the part you can see */
const vv=window.visualViewport;if(vv){const pin=()=>{$('#ans').style.top=(vv.scale>1.01?0:Math.max(0,Math.round(vv.offsetTop)))+'px'};vv.addEventListener('scroll',pin);vv.addEventListener('resize',pin)}
const dlg=$('#about');$('#open-about').onclick=()=>dlg.showModal?dlg.showModal():dlg.setAttribute('open','');$('#close-about').onclick=()=>dlg.close?dlg.close():dlg.removeAttribute('open');dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
function route(){const h=location.hash.slice(1);S.t=TASKS[h]?h:'start';scrollTo(0,0);draw()}
addEventListener('hashchange',route);
function boot(d){
  let s=d&&d.v?d:null;if(!s)try{const x=JSON.parse(sessionStorage.getItem('vanc-dosing')||'null');if(x&&Date.now()-x.at<36e5)s=x}catch{}
  if(s){S.v={...blank(),...s.v};if(!['neo','kid'].includes(S.v.pk))S.v.pk='neo';S.reg=s.reg||{};S.math=!!s.math;S.at=s.at||0;S.ex=s.ex||'';S.edited=!!s.edited}
  fill();route();old();
}
const hot=window.claude?.hot;hot?.snapshot?.(()=>({v:S.v,reg:S.reg,math:S.math,ex:S.ex,edited:S.edited,at:S.at}));
if(hot?.ready)hot.ready(boot);else boot(hot?.data);
