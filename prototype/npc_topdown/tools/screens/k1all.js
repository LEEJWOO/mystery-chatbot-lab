const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t));if(x){x.click();return true}return false},t);
const N=+process.argv[3]||34;
for(const i of (process.argv[4]||"").split(",").filter(Boolean).map(Number)){errs=[];
 await p.goto('file://'+process.argv[2]);await W(1200);await require('./ckhelp.js')(p,W,click);await click('≡');await W(300);await click('설정');await W(300);
 const ok=await p.evaluate(i=>{const g=document.querySelectorAll('.tr-grid.h')[1];if(!g)return false;g.querySelectorAll('button')[i].click();return true},i);
 await W(900);
 // advance a few taps
 for(let k=0;k<3;k++){await p.mouse.click(210,700);await W(250);}
 await p.screenshot({path:`/tmp/pt/k1_${String(i).padStart(2,'0')}.png`});
 const txt=await p.evaluate(()=>document.body.innerText.replace(/\s+/g,' ').slice(0,160));
 console.log(i,ok?'':'NOJUMP',errs.length?'ERR '+errs.join(' / '):'',txt);
}
await b.close();})();
