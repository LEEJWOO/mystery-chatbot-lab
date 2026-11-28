const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text().slice(0,200))});
await p.goto('file://'+process.argv[2]);await W(2000);
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t));if(x){x.click();return true}return false},t);
const btns=()=>p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).join(' | '));
console.log(await click('체크인'));await W(800);await click('≡');await W(500);console.log(await btns());await click('설정');await W(400);
const rows=await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).join(' | '));console.log(rows.slice(0,3000));
console.log(errs.join('\n'));await b.close();})();
