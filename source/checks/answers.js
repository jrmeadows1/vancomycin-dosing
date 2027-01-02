// fixed answers worked out by hand from the dose tables, for the screens the other checks don't cover
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const PAGE='file://'+require('path').resolve(__dirname,'../../index.html');
const HD=(hdt,hdp,wt)=>({kid:'hd',hdt,hdp,wt}),NEO=(gaw,gad,pna,pwt)=>({pk:'neo',gaw,gad,pna,pwt}),KID=(page,pwt,ind='std',chd='no')=>({pk:'kid',page,pwt,ind,chd});
const T=[ // tab, entries, what the answer bar must show
['start',HD('after','high',70),'Load 1,750 mg once Then 750 mg after each'],            // 25 and 10 mg/kg
['start',HD('after','low',80),'Load 2,000 mg once Then 500 mg after each'],             // 25 and 7.5
['start',HD('during','high',80),'Load 2,500 mg once Then 750 to 1,250 mg during each'], // 35, capped, and 10 to 15
['start',HD('during','low',80),'Load 2,500 mg once Then 500 to 750 mg during each'],    // 30 and 7.5 to 10
['start',{kid:'crrt',wt:80},'Load 2,000 mg once Then dose from two levels'],            // 20 to 25, 25 mg/kg
['start',{kid:'aki',wt:84,ht:70},'Load 2,000 mg once Then re-dose when level is under 20'], // 25 to 30, 25 mg/kg
['start',{kid:'aki',wt:100,ht:66},'Load 2,500 mg once'],                                // BMI 35.6: 20 to 25
['start',{wt:50,ht:64},'Load 1,250 mg once Next doses need age, creatinine and sex'],
['start',{age:70,sex:'m',wt:78,ht:70,scr:2.5},'Then dose by level'],                    // CrCl 30.3
['start',{age:70,sex:'m',wt:78,ht:70,scr:2.4},' mg q'],                                 // CrCl 31.6
['first-dose',{wt:80,mgd:2000,inf:2,t0:'1000',c1:30,t1:'1400',c2:28,t2:'1400',c2d:1},'Dose by level Level under 20 1103 +5 days Half-life 241.1 h'],
['first-dose',{wt:80,mgd:2000,inf:2,t0:'1000',c1:20,t1:'1400',c2:28,t2:'2200'},'C1, the peak, must be higher than C2'],
['first-dose',{wt:80,mgd:2000,inf:2,t0:'1000',c1:40,t1:'1400',c2:2,t2:'1600'},"These levels and times don't fit together"],
['steady-state',{pat:'tr',age:60,wt:80,smg:1000,iv:12,sinf:1,tl:'0600',s2:15,ts2:'1730'},'AUC now, estimated 525 at goal Keep 1,000 mg q12h'],
['steady-state',{pat:'tr',age:60,wt:80,smg:1000,iv:12,sinf:1,tl:'0600',s2:15,ts2:'0900'},'Check the draw time'],
// a re-dose with 16 on board: k 0.02 and Vd 56 L in, 9.7 h of decay to 20 out. Next dose times. The guideline's 16-year-old
['first-dose',{rd:'re',c0:16,tp:'0600',wt:80,mgd:1000,inf:1,t0:'0800',c1:31.5,t1:'1100',c2:21.1,t2:'0700'},'Dose by level Level under 20 0940 Half-life 34.6 h'],
['first-dose',{rd:'re',c0:50,tp:'0600',wt:80,mgd:1000,inf:1,t0:'0800',c1:31.5,t1:'1100',c2:21.1,t2:'0700'},"These levels don't fit together"],
['first-dose',{rd:'re',wt:80,mgd:1000,inf:1,t0:'0800',c1:31.5,t1:'1100',c2:21.1,t2:'0700'},'Still needs level before the dose and its draw time'],
['first-dose',{wt:84,mgd:2000,inf:2,t0:'0800',c1:32,t1:'1200',c2:19,t2:'2000'},'Give 750 mg q12h','Level falls to the new trough, 12.7 0210 +1 day'],
['steady-state',{pat:'post',smg:1500,iv:8,sinf:1.5,ts0:'0256',s1:35.8,ts1:'0611',s2:11.8,ts2:'1017',wt:86.5,whos:'ped'},'Still needs infection'],
['steady-state',{pat:'post',smg:1500,iv:8,sinf:1.5,ts0:'0256',s1:35.8,ts1:'0611',s2:11.8,ts2:'1017',wt:86.5,whos:'ped',trg:'bone'},'New 1,250 mg q8h','No dose meets both goals. Closest:'],
// meningitis, own CrCl, obesity limit, dialysis level, next dose time, early levels
['start',{age:67,sex:'m',wt:78,ht:69,scr:1.1,ind2:'men'},'Then 1,000 mg q12h','This is the meningitis goal'],
['start',{age:67,sex:'m',wt:78,ht:69,scr:1.1,crcl:55},'Then 1,250 mg q24h','Using the CrCl you entered, 55 mL/min. Cockcroft-Gault gives 72.'],
['start',{age:45,sex:'f',wt:150,ht:64,scr:.8},'Then 1,500 mg q8h','First maintenance dose 8 h after the load'],  // 4,500 mg/day limit in obesity
['steady-state',{nd:'3',sld:2000,gl:12,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:29.26,ts1:'1200',s2:16.77,ts2:'0900',wt:78},/AUC on this dose 5(5|6)\d at goal/], // trough drawn as the dose started
// the dose after the load came early or late, and the other rules added in 2.2
['steady-state',{nd:'2',sld:2000,gl:7,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:35.73,ts1:'1200',s2:25.45,ts2:'0830',wt:78},/AUC on this dose 5(5[5-9]|6[0-3]) at goal|aren't enough/],
['steady-state',{nd:'2',sld:2000,gl:7,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:35.73,ts1:'1200',s2:20.56,ts2:'2030',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'3',sld:2000,gl:7,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:31.84,ts1:'1200',s2:20.56,ts2:'0830',wt:78},/AUC on this dose 5(5[5-9]|6[0-3]) at goal|aren't enough/],
['steady-state',{nd:'3',sld:2000,gl:7,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:31.84,ts1:'1200',s2:18.32,ts2:'2030',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'2',sld:2000,gl:9,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:33.26,ts1:'1200',s2:22.35,ts2:'0830',wt:78},/AUC on this dose 5(5[5-9]|6[0-3]) at goal|aren't enough/],
['steady-state',{nd:'2',sld:2000,gl:9,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:33.26,ts1:'1200',s2:19.14,ts2:'2030',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'3',sld:2000,gl:9,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30.7,ts1:'1200',s2:19.14,ts2:'0830',wt:78},/AUC on this dose 5(5[5-9]|6[0-3]) at goal|aren't enough/],
['steady-state',{nd:'3',sld:2000,gl:9,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30.7,ts1:'1200',s2:17.67,ts2:'2030',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'2',sld:2000,gl:15,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:27.51,ts1:'1200',s2:15.13,ts2:'0830',wt:78},/AUC on this dose 5(5[5-9]|6[0-3]) at goal|aren't enough/],
['steady-state',{nd:'2',sld:2000,gl:15,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:27.51,ts1:'1200',s2:15.83,ts2:'2030',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'3',sld:2000,gl:15,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:28.07,ts1:'1200',s2:15.83,ts2:'0830',wt:78},/AUC on this dose 5(5[5-9]|6[0-3]) at goal|aren't enough/],
['steady-state',{nd:'3',sld:2000,gl:15,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:28.07,ts1:'1200',s2:16.15,ts2:'2030',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'3',pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30,ts1:'1200',s2:15,ts2:'2030',wt:78,sld:2000},'Still needs hours from load to next dose'],
['steady-state',{nd:'3',pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30,ts1:'1200',s2:15,ts2:'2030',wt:78,sld:200},'Fix the entry marked in red'],
['steady-state',{nd:'3',pat:'post',smg:1500,iv:12,sinf:1,ts0:'0900',s1:30,ts1:'1200',s2:15,ts2:'2030',wt:78,sld:1000,gl:12},'AUC on this dose','is smaller than the current dose. Check it.'],
['steady-state',{pat:'post',smg:1250,iv:12,sinf:1.5,ts0:'0900',s1:28,ts1:'1230',s2:11,ts2:'2030',wt:78,ind2:'men'},'AUC now 498 at goal New 1,000 mg q8h','This one reaches 15 to 20 for meningitis. When to start the new dose Next dose due 2100 On the current schedule'],
['steady-state',{pat:'post',smg:1250,iv:12,sinf:1.5,ts0:'0900',s1:28,ts1:'1230',s2:11,ts2:'2030',wt:78},'AUC now 498 at goal Keep 1,250 mg q12h'],
['first-dose',{wt:16,mgd:300,inf:1,t0:'0800',c1:21.5,t1:'1000',c2:10.2,t2:'1500',who:'ped',trg:'other'},'Give 275 mg q8h'],
['first-dose',{wt:84,mgd:2000,inf:2,t0:'0800',c1:30,t1:'1200',c2:9,t2:'2200'},'Give 1,500 mg q12h','Next dose was due 2000 One new interval after the dose that was given. Already past when C2 was drawn'],
['start',{wt:78,ht:69,crcl:55},'Then 1,250 mg q24h','Using the CrCl you entered, 55 mL/min.'],
['start',{age:60,sex:'m',wt:190,ht:70,scr:.9},'Then 1,500 mg q8h AUC, low 325','Held to 4,500 mg a day'],
// a trough just under the goal
['steady-state',{pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:29,ts1:'1200',s2:15,ts2:'2030',wt:78,ind2:'men'},'AUC now 550 at goal Keep 1,000 mg q12h','trough is 14.4, just under the goal of 15 to 20.'],
['start',{wt:50,ht:65,crcl:41,ind2:'men'},'Then 750 mg q24h','No dose meets both goals Tap to pick mg/kg AUC Peak Trough Just under the trough goal of 15 750 mg q24h'],
// a true AUC of 559 after a 2,000 mg load, from levels around doses 2, 3 and 4
['steady-state',{nd:'2',sld:2000,gl:12,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30.11,ts1:'1200',s2:17.33,ts2:'2030',wt:78},'AUC on this dose 560 at goal'],
['steady-state',{nd:'2',sld:2000,gl:12,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30.11,ts1:'1200',s2:18.39,ts2:'0830',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'3',sld:2000,gl:12,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:29.26,ts1:'1200',s2:16.84,ts2:'2030',wt:78},'AUC on this dose 559 at goal'],
['steady-state',{nd:'3',sld:2000,gl:12,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:29.26,ts1:'1200',s2:17.33,ts2:'0830',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'4',sld:2000,gl:12,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:28.87,ts1:'1200',s2:16.61,ts2:'2030',wt:78},'AUC on this dose 559 at goal'],
['steady-state',{nd:'4',sld:2000,gl:12,pat:'pre',smg:1000,iv:12,sinf:1,ts0:'0900',s1:28.87,ts1:'1200',s2:16.84,ts2:'0830',wt:78},/AUC on this dose 5(59|60) at goal/],
['steady-state',{nd:'3',pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30,ts1:'1200',s2:15,ts2:'2030',wt:78},'Still needs loading dose (0 if none)'],
['steady-state',{nd:'',pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:30,ts1:'1200',s2:15,ts2:'2030',wt:78},'Still needs dose number'],
['first-dose',{wt:84,mgd:2000,inf:2,t0:'0800',c1:42,t1:'1200',c2:26,t2:'2000'},'Give 1,250 mg q24h','Next dose due 0800 +1 day'],
['start',{kid:'hd',wt:78,hdl:11.4},'Give the scheduled dose','Under 15 is the usual trigger to re-dose'],
['start',{kid:'hd',wt:78,hdl:18},'Re-dose or hold','Under 20 can still be re-dosed'],
['start',{kid:'hd',wt:78,hdl:24},'Hold this dose','Above 20. Recheck before the next session'],
['steady-state',{nd:'2',sld:0,pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:22.5,ts1:'1200',s2:9.2,ts2:'2030',wt:78},'AUC on this dose 433 at goal Keep 1,000 mg q12h','Counted 2 doses so far, with no load'],
['steady-state',{nd:'ss',pat:'post',smg:1000,iv:12,sinf:1,ts0:'0900',s1:22.5,ts1:'1200',s2:9.2,ts2:'2030',wt:78},'AUC now 399 just below goal','within 5% of 400'],
['start',{kid:'aki',wt:84,ht:70},'Load 2,000 mg once','Each 500 mg raises the level by about 8.5 mcg/mL'],
['start',{kid:'hd',wt:84},'Load 2,000 mg once','Each 500 mg raises the level by about 8.5 mcg/mL'],
['start',{age:84,sex:'f',wt:58,ht:62,scr:1.6},'Then dose by level','Each 500 mg raises the level by about 12.3 mcg/mL'],
['pediatric',KID(10,30),'Give 450 mg q6h','Trough, other infections 7 mcg/mL or higher'],
['pediatric',NEO(28,0,5,1),'Give 15 mg q18h'],['pediatric',NEO(25,0,21,1),'Give 15 mg q12h'],['pediatric',NEO(27,0,16,1),'Give 15 mg q8h'],
['pediatric',NEO(40,0,20,4),'Give 60 mg q8h'],['pediatric',NEO(40,0,10,4),'Give 60 mg q12h'],['pediatric',NEO(40,0,35,4),'Give 60 mg q6h'],
['pediatric',KID(6,20),'Give 350 mg q6h'],['pediatric',KID(6,20,'deep'),'Give 450 mg q6h'],['pediatric',KID(10,30),'Give 450 mg q6h'],['pediatric',KID(10,30,'deep'),'Give 525 mg q6h'],
['pediatric',KID(14,50),'Give 1,000 mg q8h'],['pediatric',KID(14,50,'deep'),'Give 875 mg q6h'],['pediatric',KID(6,20,'std','cpb'),'Give 300 mg q12h'],['pediatric',KID(6,20,'std','hf'),'Give 300 mg every 8 to 12 h']];
(async()=>{const b=await chromium.launch(),errs=[];const p=await b.newPage({viewport:{width:390,height:780}});p.on('pageerror',e=>errs.push(e.message));await p.goto(PAGE);await p.waitForTimeout(200);let bad=0;
for(const [tab,o,want,also] of T){if(tab==='steady-state'&&!('nd' in o))o.nd='ss';const got=await p.evaluate(async([tab,o])=>{if(location.hash!=='#'+tab){location.hash=tab;await new Promise(r=>setTimeout(r,40))}document.querySelector('#clear').click();const x=document.querySelector(`[data-t="${tab}"]`);
 for(const [k,v] of Object.entries(o)){const e=[...x.querySelectorAll(`[data-k="${k}"]`)].find(y=>y.type!=='radio'||y.value===String(v));if(e.type==='radio')e.checked=true;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))}document.querySelectorAll('#ans button').forEach(e=>e.remove());return document.querySelector('#ans').innerText.replace(/\s+/g,' ')},[tab,o]);
 if(also){const all=(await p.evaluate(t=>document.querySelector(`[data-t="${t}"] .out`).innerText,tab)).replace(/\s+/g,' ');if(!all.includes(also)){bad++;console.log('WRONG below the bar',tab,JSON.stringify(o),'\n   want',also,'\n   got ',all.slice(0,900))}}
 if(want.test?!want.test(got):!got.includes(want)){bad++;console.log('WRONG',tab,JSON.stringify(o),'\n   want',want,'\n   got ',got)}}
// the sample patients must give the answer their note promises
for(const tab of ['first-dose','steady-state']){await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(40);await p.evaluate(()=>document.querySelector('#clear').click());
 const [note,got]=await p.evaluate(t=>{const x=document.querySelector(`[data-t="${t}"]`);x.querySelector('[data-act=ex]').click();return[x.querySelector('.ex').textContent,document.querySelector('#ans').innerText+' '+x.querySelector('.math').textContent].map(s=>s.replace(/\s+/g,' '))},tab);
 const want=[/[\d,]+ mg q\d+h/,/(?<=peak )[\d.]+\d/,/(?<=trough )[\d.]+\d/,/(?<=k )[\d.]+\d/,/(?<=Vd )[\d.]+\d/,/(?<=AUC )\d+/].map(r=>(r.exec(note)||[])[0]).filter(Boolean);
 for(const x of want)if(!got.includes(x)){bad++;console.log('WRONG sample patient',tab,'promises',x)}if(want.length<3){bad++;console.log('WRONG sample note not read',note)}}
// the last patient's creatinine: shown on the levels screens, taken off with one tap, and brought back with Undo. The weight and levels stay
{const enter=(tab,o)=>p.evaluate(async([tab,o])=>{location.hash=tab;await new Promise(r=>setTimeout(r,40));const x=document.querySelector(`[data-t="${tab}"]`);for(const [k,v] of Object.entries(o)){const e=[...x.querySelectorAll(`[data-k="${k}"]`)].find(y=>y.type!=='radio'||y.value===String(v));if(e.type==='radio')e.checked=true;else e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}))}},[tab,o]);
 await p.evaluate(()=>document.querySelector('#clear').click());await enter('start',{age:84,sex:'f',wt:58,ht:62,scr:1.6});await enter('steady-state',{nd:'ss',pat:'post',smg:1250,iv:12,sinf:1.5,ts0:'0900',s1:31,ts1:'1230',s2:11,ts2:'2030',wt:82});
 const box='[data-t="steady-state"] ',cmp=p.locator(box+'[data-cmp]'),warn=()=>p.locator(box+'[data-o=w]').innerText();const say=(ok,t)=>{if(!ok){bad++;console.log('WRONG comparison with Start:',t)}};
 say((await cmp.innerText()).replace(/\s+/g,' ').startsWith('Compared with a CrCl of 31 from the Start tab: 84 years, female, creatinine 1.6.'),await cmp.innerText());say(/CrCl of 31 predicts/.test(await warn()),'no warning');
 await p.click(box+'[data-act=nocmp]');say(!await cmp.isVisible(),'still shown');say(!/CrCl of/.test(await warn()),'still warned');say(await p.inputValue('#wt-t')==='82'&&await p.inputValue('#s1')==='31','weight or level lost');
 await p.click('#undo button');say(await cmp.isVisible(),'not back after Undo');await p.selectOption('#whos','ped');say(!await cmp.isVisible(),'adult CrCl used for a child')}
// infusion times: filled in when a dose is typed, and shown for a dose set by hand
const HOURS={250:'1',500:'1',750:'1',1000:'1',1250:'1.5',1500:'2',1750:'2',2000:'2',2250:'2.25',2500:'2.5'};
const set=(sel,v,ev)=>p.evaluate(([sel,v,ev])=>{const e=document.querySelector(sel);e.value=v;e.dispatchEvent(new Event(ev,{bubbles:true}))},[sel,v,ev]);
for(const [mg,h] of Object.entries(HOURS)){for(const [tab,dose,inf] of [['first-dose','#mgd','#inf'],['steady-state','#smg','#sinf']]){await p.evaluate(t=>location.hash=t,tab);await p.waitForTimeout(40);await p.evaluate(()=>document.querySelector('#clear').click());await set(dose,mg,'input');const got=await p.inputValue(inf);if(got!==h){bad++;console.log('WRONG infusion time filled in for',mg,tab,got)}}
 await p.evaluate(()=>location.hash='start');await p.waitForTimeout(40);await p.evaluate(()=>document.querySelector('#clear').click());for(const [k,v] of Object.entries({age:62,scr:1.1,ht:70}))await set(`[data-t="start"] [data-k="${k}"]`,v,'input');await set('#wt-s','84','input');await p.evaluate(()=>{const e=document.querySelector('#sex-m');e.checked=true;e.dispatchEvent(new Event('input',{bubbles:true}))});
 await set('#rmg',mg,'input');await set('#rmg',mg,'change');const got=await p.inputValue('#rt');if(got!==h){bad++;console.log('WRONG infusion time for a dose set by hand',mg,got)}}
console.log(`wrong: ${bad} of ${T.length}`);console.log('page errors',errs);await b.close()})();
