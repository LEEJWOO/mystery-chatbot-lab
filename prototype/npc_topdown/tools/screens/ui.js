const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
await p.goto('file://'+F);await W(1200);await click('체크인');await W(400);await click('≡');await W(400);await p.screenshot({path:'/tmp/pt/u_home.png'});
await click('설정');await W(300);await p.screenshot({path:'/tmp/pt/u_set.png'});
const jump=async i=>{await p.goto('file://'+F);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),i);await W(900);};
await jump(2);await W(800);await p.screenshot({path:'/tmp/pt/u_ns.png'});
await jump(32);await p.screenshot({path:'/tmp/pt/u_vote.png'});
await jump(16);for(let k=0;k<6;k++){await p.evaluate(()=>{const d=document.querySelectorAll('.tr-ns-dots i');if(d.length)d[d.length-1].click()});await W(300);}
await W(3500);await p.evaluate(()=>{const m=[...document.querySelectorAll('.tr-ns-mag button')].find(b=>b.textContent.includes('팔찌와 전지'));m&&m.click()});await W(200);
await p.evaluate(()=>{const s=[...document.querySelectorAll('.tr-nseg')].find(s=>s.textContent.includes('허풍'));s&&s.click()});await W(2500);
for(let k=0;k<4;k++){await p.mouse.click(210,300);await W(400);}
await p.screenshot({path:'/tmp/pt/u_rb.png'});console.log(errs.join('\n'));await b.close();})();
