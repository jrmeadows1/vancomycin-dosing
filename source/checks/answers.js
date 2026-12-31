// fixed answers worked out by hand from the dose tables, for the screens the other checks don't cover
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const PAGE='file://'+require('path').resolve(__dirname,'../../index.html');
const HD=(hdt,hdp,wt)=>({kid:'hd',hdt,hdp,wt}),NEO=(gaw,gad,pna,pwt)=>({pk:'neo',gaw,gad,pna,pwt}),KID=(page,pwt,ind='std',chd='no')=>({pk:'kid',page,pwt,ind,chd});
const T=[ // tab, entries, what the answer bar must show
['start',HD('after','high',70),'Load 1,750 mg once Then 750 mg after each'],            // 25 and 10 mg/kg
['start',HD('after','low',80),'Load 2,000 mg once Then 500 mg after each'],             // 25 and 7.5
['start',HD('during','high',80),'Load 2,500 mg once Then 750 to 1,250 mg during each'], // 35, capped, and 10 to 15
['start',HD('during','low',80),'Load 2,500 mg once Then 500 to 750 mg during each'],    // 30 and 7.5 to 10
['start',{kid:'crrt',wt:80},'Load 1,500 to 2,000 mg once Then dose from two levels'],   // 20 to 25
['start',{kid:'aki',wt:84,ht:70},'Load 2,000 to 2,500 mg once Then re-dose when level is under 20'], // 25 to 30
['start',{kid:'aki',wt:100,ht:66},'Load 2,000 to 2,500 mg once'],                       // BMI 35.6: 20 to 25
['start',{wt:50,ht:64},'Load 1,250 to 1,500 mg once Next doses need age, creatinine and sex'],
['start',{age:70,sex:'m',wt:78,ht:70,scr:2.5},'Then dose by level'],                    // CrCl 30.3
['start',{age:70,sex:'m',wt:78,ht:70,scr:2.4},' mg q'],                                 // CrCl 31.6
['first-dose',{wt:80,mgd:2000,inf:2,t0:'1000',c1:30,t1:'1400',c2:28,t2:'1400',c2d:1},'Dose by level Level under 20 1103 +5 days Half-life 241.1 h'],
['first-dose',{wt:80,mgd:2000,inf:2,t0:'1000',c1:20,t1:'1400',c2:28,t2:'2200'},'C1, the peak, must be higher than C2'],
['first-dose',{wt:80,mgd:2000,inf:2,t0:'1000',c1:40,t1:'1400',c2:2,t2:'1600'},"These levels and times don't fit together"],
['steady-state',{pat:'tr',age:60,wt:80,smg:1000,iv:12,sinf:1,tl:'0600',s2:15,ts2:'1730'},'AUC now, estimated 525 at goal Keep 1,000 mg q12h'],
['steady-state',{pat:'tr',age:60,wt:80,smg:1000,iv:12,sinf:1,tl:'0600',s2:15,ts2:'0900'},'Check the draw time'],
['pediatric',NEO(28,0,5,1),'Give 15 mg q18h'],['pediatric',NEO(25,0,21,1),'Give 15 mg q12h'],['pediatric',NEO(27,0,16,1),'Give 15 mg q8h'],
['pediatric',NEO(40,0,20,4),'Give 60 mg q8h'],['pediatric',NEO(40,0,10,4),'Give 60 mg q12h'],['pediatric',NEO(40,0,35,4),'Give 60 mg q6h'],
['pediatric',KID(6,20),'Give 350 mg q6h'],['pediatric',KID(6,20,'deep'),'Give 450 mg q6h'],['pediatric',KID(10,30),'Give 450 mg q6h'],['pediatric',KID(10,30,'deep'),'Give 525 mg q6h'],
['pediatric',KID(14,50),'Give 1,000 mg q8h'],['pediatric',KID(14,50,'deep'),'Give 875 mg q6h'],['pediatric',KID(6,20,'std','cpb'),'Give 300 mg q12h'],['pediatric',KID(6,20,'std','hf'),'Give 300 mg every 8 to 12 h']];
(async()=>{const b=await chromium.launch(),errs=[];const p=await b.newPage({viewport:{width:390,height:780}});p.on('pageerror',e=>errs.push(e.message));await p.goto(PAGE);await p.waitForTimeout(200);let bad=0;
for(const [tab,o,want] of T){const got=await p.evaluate(async([tab,o])=>{if(location.hash!=='#'+tab){location.hash=tab;await new Promise(r=>setTimeout(r,40))}document.querySelector('#clear').click();const x=document.querySelector(`[data-t="${tab}"]`);
 for(const [k,v] of Object.entries(o)){const e=[...x.querySelectorAll(`[data-k="${k}"]`)].find(y=>y.type!=='radio'||y.value===String(v));if(e.type==='radio')e.checked=true;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))}document.querySelectorAll('#ans button').forEach(e=>e.remove());return document.querySelector('#ans').innerText.replace(/\s+/g,' ')},[tab,o]);
 if(!got.includes(want)){bad++;console.log('WRONG',tab,JSON.stringify(o),'\n   want',want,'\n   got ',got)}}
// the sample patients must give the answer their note promises
for(const tab of ['first-dose','steady-state']){await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(40);await p.evaluate(()=>document.querySelector('#clear').click());
 const [note,got]=await p.evaluate(t=>{const x=document.querySelector(`[data-t="${t}"]`);x.querySelector('[data-act=ex]').click();return[x.querySelector('.ex').textContent,document.querySelector('#ans').innerText+' '+x.querySelector('.math').textContent].map(s=>s.replace(/\s+/g,' '))},tab);
 const want=[/[\d,]+ mg q\d+h/,/(?<=peak )[\d.]+\d/,/(?<=trough )[\d.]+\d/,/(?<=k )[\d.]+\d/,/(?<=Vd )[\d.]+\d/,/(?<=AUC )\d+/].map(r=>(r.exec(note)||[])[0]).filter(Boolean);
 for(const x of want)if(!got.includes(x)){bad++;console.log('WRONG sample patient',tab,'promises',x)}if(want.length<3){bad++;console.log('WRONG sample note not read',note)}}
// infusion times: filled in when a dose is typed, and shown for a dose set by hand
const HOURS={250:'1',500:'1',750:'1',1000:'1',1250:'1.5',1500:'2',1750:'2',2000:'2',2250:'2.25',2500:'2.5'};
const set=(sel,v,ev)=>p.evaluate(([sel,v,ev])=>{const e=document.querySelector(sel);e.value=v;e.dispatchEvent(new Event(ev,{bubbles:true}))},[sel,v,ev]);
for(const [mg,h] of Object.entries(HOURS)){for(const [tab,dose,inf] of [['first-dose','#mgd','#inf'],['steady-state','#smg','#sinf']]){await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(40);await p.evaluate(()=>document.querySelector('#clear').click());await set(dose,mg,'input');const got=await p.inputValue(inf);if(got!==h){bad++;console.log('WRONG infusion time filled in for',mg,tab,got)}}
 await p.evaluate(()=>location.hash='start');await p.waitForTimeout(40);await p.evaluate(()=>document.querySelector('#clear').click());for(const [k,v] of Object.entries({age:62,scr:1.1,ht:70}))await set(`[data-t="start"] [data-k="${k}"]`,v,'input');await set('#wt-s','84','input');await p.evaluate(()=>{const e=document.querySelector('#sex-m');e.checked=true;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await set('#rmg',mg,'input');await set('#rmg',mg,'change');const got=await p.inputValue('#rt');if(got!==h){bad++;console.log('WRONG infusion time for a dose set by hand',mg,got)}}
console.log(`wrong: ${bad} of ${T.length}`);console.log('page errors',errs);await b.close()})();
