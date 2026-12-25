// node render.js <sortie> <fps> [t1,t2,…] | [worker/n] [première image] [dernière image]
const{chromium}=require('playwright'),path=require('path');(async()=>{
const[,,out,fps,sel,from=0,to=1e9]=process.argv;const b=await chromium.launch(),p=await b.newPage({viewport:{width:1080,height:1920}});
p.on('pageerror',e=>console.log(e.message));
await p.goto('file://'+path.join(__dirname,'index.html'));await p.evaluate(()=>init());
const D=await p.evaluate(()=>DURATION),n=Math.round(D*fps);let J;
if(sel&&sel.includes('/')){const[k,m]=sel.split('/').map(Number);J=[...Array(n).keys()].filter(i=>i%m==k&&i>=from&&i<=to).map(i=>[i,i/fps])}
else J=sel.split(',').map((t,i)=>[i,+t]);
for(const[i,t]of J){await p.evaluate(t=>render(t*VIT),t);await p.screenshot({path:`${out}/${String(i).padStart(5,'0')}.jpg`,type:'jpeg',quality:93})}
await b.close()})()
