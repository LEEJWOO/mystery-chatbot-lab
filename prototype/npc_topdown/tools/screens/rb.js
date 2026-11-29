const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);
await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),+process.argv[3]);await W(1000);
console.log(await p.evaluate(()=>document.body.innerText.slice(0,400).replace(/\s+/g,' ')));
console.log('mag:',await p.evaluate(()=>[...document.querySelectorAll('.tr-ns-mag button')].map(b=>b.textContent).join('|')));
await p.evaluate(()=>{const d=document.querySelectorAll('.tr-ns-dots i');d[d.length-1].click()});await W(4000);
await p.evaluate(()=>{[...document.querySelectorAll('.tr-ns-mag button')].find(b=>b.textContent.includes('팔찌 기록')).click()});await W(200);
const segs=await p.evaluate(()=>[...document.querySelectorAll('.tr-nseg')].map(s=>s.textContent));console.log('segs',segs);
await p.evaluate(()=>{const s=[...document.querySelectorAll('.tr-nseg')].find(s=>s.textContent.includes('확인된'));s&&s.click()});await W(1800);
console.log(await p.evaluate(()=>document.body.innerText.slice(0,300).replace(/\s+/g,' ')));
await p.screenshot({path:'/tmp/pt/rb.png'});console.log(errs.join('\n'));await b.close();})();
