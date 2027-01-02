// children: the app's choices for 3,000 made-up children, saved for peds.py to work out separately
const {chromium}=require(process.env.PLAYWRIGHT||'playwright');
const PAGE='file://'+require('path').resolve(__dirname,'../../index.html');
(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.route('**/*',r=>/^(file|data)/.test(r.request().url())?r.continue():r.abort());await p.goto(PAGE);await p.waitForTimeout(200);
const o=await p.evaluate(()=>{let s=17;const R=()=>(s=s*16807%2147483647)/2147483647,U=(a,b)=>a+R()*(b-a),G=[[7,Infinity],[10,20],[15,20]],out=[];
 for(let i=0;i<3000;i++){const kg=[U(3,10),U(10,40),U(40,90)][i%3],step=kg>=40?250:kg>=10?25:5,k=U(.04,.32),vd=kg*U(.4,.95),[lo,hi]=G[Math.floor(R()*3)],tau=[0,6,8,12,18,24][Math.floor(R()*6)],g=PK.pedRegimens({k,vd,step,lo,hi,tau,kg});out.push([k,vd,step,lo,hi===Infinity?999:hi,tau,g.calc,g.pref,kg,g.map(r=>[r.mg,r.tau,r.t,r.auc,r.pk,r.tr])])}return out});
require('fs').writeFileSync('peds.json',JSON.stringify(o));await b.close()})();
