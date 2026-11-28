const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1200);await click('다음');await W(200);await click('다음');await W(300);
await p.evaluate(()=>{const q=document.querySelectorAll('.ck-lk5');q[0].children[0].click();});await W(100);await p.evaluate(()=>{const q=document.querySelectorAll('.ck-lk5');q[1].children[4].click();q[2].children[1].click();});await W(200);
await p.screenshot({path:'/tmp/pt/ck2_a.png',clip:{x:0,y:0,width:330,height:440}});await click('다음');await W(300);
await p.screenshot({path:'/tmp/pt/ck2_b.png',clip:{x:0,y:0,width:330,height:440}});
console.log(errs.join('\n')||'ok');await b.close();})();
