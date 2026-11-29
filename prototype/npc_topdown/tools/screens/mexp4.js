const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];const got={};
for(const ph of [4,7,10,12,19,24,27]){
await p.goto('file://'+F);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),ph);await W(1500);
for(let k=0;k<10;k++){await p.mouse.click(160,250);await W(600);
 const who=await p.evaluate(()=>{const names=['바룬','저스틴','프레디','킬리언','카림'];for(const e of document.querySelectorAll('*')){if(e.children.length)continue;const t=e.textContent.trim();for(const n of names)if(t.startsWith(n)&&t.length<12)return n;}return ''});
 if(who&&!got[who]){got[who]=1;await p.screenshot({path:'/tmp/pt/mw_'+who+'.png',clip:{x:0,y:0,width:320,height:420}});}}
}
console.log(Object.keys(got));await b.close();})();
