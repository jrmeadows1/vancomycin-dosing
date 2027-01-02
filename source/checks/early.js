// levels before steady state: made-up patients stepped through the app, saved for early.py
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const PAGE='file://'+require('path').resolve(__dirname,'../../index.html');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route('**/*',r=>/^(file|data)/.test(r.request().url())?r.continue():r.abort());await p.goto(PAGE);await p.waitForTimeout(200);
const out=await p.evaluate(()=>{let s=5;const R=()=>(s=s*16807%2147483647)/2147483647,U=(a,b)=>a+R()*(b-a),P=a=>a[Math.floor(R()*a.length)],E=Math.exp,res=[];
 let two=0,none=0;const conc=(k,vd,ds,T)=>ds.reduce((z,[t0,mg,t])=>{const x=T-t0;return x<=0?z:z+mg/t/(k*vd)*(x<t?1-E(-k*x):(1-E(-k*t))*E(-k*(x-t)))},0);
 for(let i=0;i<900;i++){const kg=U(45,140),k=U(.015,.2),vd=kg*U(.45,.95),tau=P([6,8,12,18,24,36]),load=R()<.6?P([1000,1250,1500,1750,2000,2250,2500]):0,gapL=Math.round(U(.4,1.8)*tau*4)/4,mg=P([500,750,1000,1250,1500,2000]),nd=2+Math.floor(R()*5),t=PK.autoInf(mg),ds=[];
  for(let j=0;j<nd;j++)ds.push([j||!load?(j-nd+1)*tau:(2-nd)*tau-gapL,j||!load?mg:load,j||!load?t:PK.autoInf(load)]);
  const pre=R()<.5,t1=t+2,t2=pre?(R()<.3?0:-U(.1,.5)):tau-U(.2,.6);if(!pre&&t2-t1<1)continue;
  const c1=+conc(k,vd,ds,t1).toFixed(5),c2=+conc(k,vd,ds,t2).toFixed(5);if(c2<1||c1<=c2)continue;
  const r=PK.early({mg,tau,inf:t,load,gapL,kg,n:nd,c1,c2,t1,t2});if(r.two){two++;continue}if(!r.k){none++;continue}
  res.push({load,gapL,k,vd,mg,tau,nd,t1,t2,c1,c2,k_out:r.k,vd_out:r.vd,auc:r.auc})}
 return{res,two,none}});
require('fs').writeFileSync('early.json',JSON.stringify(out.res));console.log('saved',out.res.length,'| two clearances fit',out.two,'| no answer',out.none);await b.close()})();
