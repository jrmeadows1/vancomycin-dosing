const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const PAGE='file://'+require('path').resolve(__dirname,'../../index.html');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route('**/*',r=>/^(file|data)/.test(r.request().url())?r.continue():r.abort());await p.goto(PAGE);await p.waitForTimeout(200);
const o=await p.evaluate(()=>{const out=[];const add=(k,vd,kg,keep)=>{const g=PK.regimens({k,vd,kg,keep});out.push([k,vd,kg,keep||0,g.best.mg,g.best.tau,(x=>{const f=x.filter(r=>PK.doable(r.mg,kg));return(f.length?f:x).slice(0,5).map(r=>[r.mg,r.tau])})(g.filter(r=>r.auc>=399.5&&r.auc<=600.5&&PK.inGoal(r.tr,10,20))),g.filter(r=>r.auc>=399.5&&r.auc<=600.5&&PK.justUnder(r.tr,10)&&PK.doable(r.mg,kg)).map(r=>[r.mg,r.tau])])};
for(let c=31;c<=120;c+=3)for(let w=40;w<=200;w+=8)add(PK.kFromCrcl(c),.7*w,w);for(let i=0;i<1500;i++)add(.02+.23*((i*37)%997)/997,15+110*((i*91)%983)/983,40+130*((i*53)%991)/991,[0,8,12,24][i%4]);return out});
require('fs').writeFileSync('picks.json',JSON.stringify(o));await b.close()})();
