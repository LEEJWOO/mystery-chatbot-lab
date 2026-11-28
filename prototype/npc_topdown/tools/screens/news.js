const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1000);await require('./ckhelp.js')(p,W,click);
await click('≡');await W(300);await click('설정');await W(300);await click('재판 시제품 시작 · 바위틈의 저스틴');await W(1200);
for(let k=0;k<10;k++){const has=await p.evaluate(()=>!!document.querySelector('.tr-news'));if(has)break;await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n){n.click();n.click();}});await W(300);}
await W(2200);await p.screenshot({path:'/tmp/pt/news_a.png',clip:{x:0,y:0,width:330,height:440}});
await p.goto('file://'+process.argv[2]);await W(1000);await require('./ckhelp.js')(p,W,click);
await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(()=>document.querySelectorAll('.tr-grid.h')[0].querySelectorAll('button')[3].click());await W(2600);
await p.screenshot({path:'/tmp/pt/news_b.png',clip:{x:0,y:0,width:330,height:440}});
console.log(errs.join('\n')||'ok');await b.close();})();
