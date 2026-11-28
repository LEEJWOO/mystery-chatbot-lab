const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
const jump=async i=>{await p.goto('file://'+F);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),i);await W(1500);};
for(const i of [1,5,9]){await jump(i);await p.screenshot({path:'/tmp/pt/mx'+i+'.png'});}
console.log(errs.join('\n')||'no errors');await b.close();})();
