// known patients in, app's answer out. The "true" levels come from numerically stepping a one-compartment model, not from the app's equations.
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');const fs=require('fs');
const PAGE='file://'+require('path').resolve(__dirname,'../../index.html');
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647,U=(a,b)=>a+R()*(b-a),P=a=>a[Math.floor(R()*a.length)];
const hm=m=>{m=((Math.round(m)%1440)+1440)%1440;return String(Math.floor(m/60)).padStart(2,'0')+String(m%60).padStart(2,'0')};
function sim(k,vd,doses,ask){const dt=1/600;let a=0,t=0,i=0;const out=[],end=Math.max(...ask),q=ask.map((x,j)=>[x,j]).sort((x,y)=>x[0]-y[0]);let n=0;
 while(n<q.length){while(n<q.length&&t>=q[n][0]-1e-9){out[q[n][1]]=a/vd;n++}let r=0;for(const d of doses)if(t>=d[0]-1e-9&&t<d[0]+d[2]-1e-9)r+=d[1]/d[2];
  const f=x=>r-k*x,k1=f(a),k2=f(a+dt/2*k1),k3=f(a+dt/2*k2),k4=f(a+dt*k3);a+=dt/6*(k1+2*k2+2*k3+k4);t+=dt}return out}
(async()=>{const b=await chromium.launch(),errs=[];const p=await b.newPage({viewport:{width:390,height:780}});p.on('pageerror',e=>errs.push(e.message));await p.route('**/*',r=>/^(file|data)/.test(r.request().url())?r.continue():r.abort());await p.goto(PAGE);await p.waitForTimeout(200);
const run=(tab,o)=>p.evaluate(async([tab,o])=>{if(location.hash!=='#'+tab){location.hash=tab;await new Promise(r=>setTimeout(r,30))}document.querySelector('#clear').click();const box=document.querySelector(`[data-t="${tab}"]`);
 for(const [k,v] of Object.entries(o)){const e=[...box.querySelectorAll(`[data-k="${k}"]`)].find(x=>x.type!=='radio'||x.value===String(v));if(e.type==='radio')e.checked=true;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))}
 const L={};box.querySelectorAll('.led li').forEach(li=>{const n=li.querySelector('span').textContent;if(!(n in L))L[n]=li.querySelector('b').textContent.replace(/\u00a0/g,' ')});return{ans:document.querySelector('#ans').innerText.replace(/\s+/g,' '),L,head:box.querySelector('[data-o=t] h2')?.textContent||'',near:[...box.querySelectorAll('.reg .near tr+tr')].map(r=>r.innerText.replace(/\s+/g,' ')),rows:[...box.querySelectorAll('.reg tbody:not(.near) tr:not([data-now])')].map(r=>r.innerText.replace(/\s+/g,' '))}},[tab,o]);
const out=[];
for(let i=0;i<150;i++){const k=U(.035,.2),wt=U(45,140)|0,vd=U(.5,.9)*wt,mgd=P([1000,1250,1500,1750,2000,2250,2500]),inf=mgd/1000,after=P([2,2.25,2.5,3]),g=Math.min(20,Math.max(6,Math.round(.8/k))),t0=U(0,1439)|0;
 const [c1,c2]=sim(k,vd,[[0,mgd,inf]],[inf+after,inf+after+g]);if(c2<1.2)continue;const x=await run('first-dose',{mgd,inf,t0:hm(t0),c1:c1.toFixed(3),t1:hm(t0+(inf+after)*60),c2:c2.toFixed(3),t2:hm(t0+(inf+after+g)*60),wt});out.push({tab:'fd',k,vd,wt,...x})}
for(let i=0;i<120;i++){const k=U(.05,.2),wt=U(45,140)|0,vd=U(.5,.9)*wt,tau=P([8,12,24]),mg=P([750,1000,1250,1500,1750]),inf=mg<1000?1:mg/1000,pre=R()<.5,n=Math.ceil(60/tau)+Math.ceil(7*.693/k/tau),T=n*tau,ds=[];for(let j=0;j<=n;j++)ds.push([j*tau,mg,inf]);const t0=U(0,1439)|0,before=.5,after=2,gap=pre?0:Math.min(tau-inf-after-.25,8);if(!pre&&gap<2)continue;
 const [pk,x2]=sim(k,vd,ds,pre?[T+inf+after,T-before]:[T+inf+after,T+inf+after+gap]);if(x2<1.2)continue;
 const o={nd:'ss',smg:mg,iv:tau,sinf:inf,pat:pre?'pre':'post',ts0:hm(t0),s1:pk.toFixed(3),ts1:hm(t0+(inf+after)*60),s2:x2.toFixed(3),ts2:hm(pre?t0-before*60:t0+(inf+after+gap)*60),wt};const x=await run('steady-state',o);
 // true AUC over one interval by the trapezoid rule on the simulated curve
 const q=[];for(let j=0;j<=240;j++)q.push(T-tau+tau*j/240);const cs=sim(k,vd,ds,q);let auc=0;for(let j=1;j<=240;j++)auc+=(cs[j]+cs[j-1])/2*tau/240;out.push({tab:'ss',k,vd,wt,mg,tau,pre,trueAUC:auc*24/tau,...x})}
for(let i=0;i<200;i++){const o={age:U(18,95)|0,sex:P(['m','f']),ht:U(58,76)|0,wt:U(42,190)|0,scr:U(.5,3).toFixed(1)};const x=await run('start',o);out.push({tab:'st',o,...x})}
// re-doses: an earlier dose, a level some hours before the next one, then two levels after it
for(let i=0;i<120;i++){const k=U(.012,.16),wt=U(45,140)|0,vd=U(.5,.9)*wt,ld=P([1000,1500,2000]),mgd=P([500,750,1000,1250,1500]),inf=mgd<1000?1:mgd/1000,wait=Math.min(48,Math.max(8,U(.6,1.3)/k)),T=Math.round(wait*4)/4,bf=P([0,.5,1,3,5.25]),after=P([2,2.5,3]),g=Math.min(20,Math.max(6,Math.round(.8/k))),t0=U(0,1439)|0;
 const [c0,c1,c2]=sim(k,vd,[[0,ld,ld/1000],[T,mgd,inf]],[T-bf,T+inf+after,T+inf+after+g]);if(c2<1.2||c0<1.2)continue;const x=await run('first-dose',{rd:'re',c0:c0.toFixed(3),tp:hm(t0-bf*60),mgd,inf,t0:hm(t0),c1:c1.toFixed(3),t1:hm(t0+(inf+after)*60),c2:c2.toFixed(3),t2:hm(t0+(inf+after+g)*60),wt});out.push({tab:'fd',re:1,k,vd,wt,...x})}
fs.writeFileSync('patients.json',JSON.stringify(out));console.log('cases',out.length,'page errors',errs);await b.close()})();
