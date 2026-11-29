const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);
await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),22);await W(800);
await click('18:40');await W(200);await click('이 기록과 어긋난다');await W(1500);
console.log(await p.evaluate(()=>document.querySelector('.tr-chs-miss')?.innerText));await p.screenshot({path:'/tmp/pt/miss.png'});console.log(errs.join('\n'));await b.close();})();
