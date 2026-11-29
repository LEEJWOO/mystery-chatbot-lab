const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);
await click('재판 시제품 시작 · 바위틈의 저스틴');await W(1200);
const out=[];for(let k=0;k<12;k++){await p.mouse.click(160,380);await W(150);await p.mouse.click(160,380);await W(250);
 const t=await p.evaluate(()=>{const n=document.querySelector('.tr-tbox2');return n?n.innerText.replace(/\s+/g,' '):''});out.push(t);if(k==4)await p.screenshot({path:'/tmp/pt/j1.png',clip:{x:0,y:0,width:320,height:420}});}
console.log([...new Set(out)].join('\n'));console.log(errs.join('\n')||'ok');await b.close();})();
