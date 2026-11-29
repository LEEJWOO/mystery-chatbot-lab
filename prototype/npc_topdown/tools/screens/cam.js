const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
await p.goto('file://'+F);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),23);
for(const [t,n] of [[300,'a'],[400,'b'],[1300,'c'],[1500,'d']]){await W(t-(n=='a'?0:0));await p.screenshot({path:'/tmp/pt/cam_'+n+'.png',clip:{x:0,y:0,width:320,height:420}});}
// tap through line 1 to freddie
await p.mouse.click(160,380);await W(200);await p.mouse.click(160,380);await W(1500);await p.screenshot({path:'/tmp/pt/cam_e.png',clip:{x:0,y:0,width:320,height:420}});
console.log(errs.join('\n')||'ok');await b.close();})();
