const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860,deviceScaleFactor:2});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
for(const [ph,wait,name] of [[2,3000,'ns3z']]){
 await p.goto('file://'+F);await W(900);await click('체크인');await W(300);await click('≡');await W(250);await click('설정');await W(250);
 await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),ph);await W(wait);
 for(let k=0;k<4;k++){await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n){n.click();n.click()}});await W(300);}
 await W(1500);await p.screenshot({path:'/tmp/pt/'+name+'.png',clip:{x:20,y:20,width:300,height:420}});
 if(name==='dr30'){const info=await p.evaluate(()=>{const e=document.querySelector('.tr-dr');const cs=getComputedStyle(e);return [e.className,cs.height,cs.maxHeight,cs.overflow,e.scrollHeight]});console.log(info);}
}
await b.close();})();
