const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();
for(const[n,h]of[['post',1350],['story',1920]]){const p=await b.newPage({viewport:{width:1080,height:h},deviceScaleFactor:2});await p.goto('file://'+__dirname+'/index.html#'+n);await p.evaluate(()=>document.fonts.ready);await p.screenshot({path:`${__dirname}/jeu-du-jour-${n}.png`});
console.log(n,await p.evaluate(()=>[...document.querySelectorAll('.in>*')].map(e=>{const r=e.getBoundingClientRect();return[r.top|0,r.bottom|0,e.scrollWidth>e.clientWidth]})))}
await b.close()})()
