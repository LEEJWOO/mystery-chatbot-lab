const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
for(const ph of [3,5,17,25]){
 await p.goto('file://'+F);await W(900);await click('체크인');await W(300);await click('≡');await W(250);await click('설정');await W(250);
 await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),ph-1);await W(1500);
 const n=await p.evaluate(()=>document.querySelectorAll('.tr-ns-dots i').length);
 for(let k=0;k<n;k++){await p.evaluate(k=>{document.querySelectorAll('.tr-ns-dots i')[k].click()},k);await W(6500);
  const r=await p.evaluate(()=>{const s=document.querySelector('.tr-ns-say'),g=document.querySelector('.tr-ns-gun');if(!s||!g)return null;const a=s.getBoundingClientRect(),c=g.getBoundingClientRect();return {sayBottom:Math.round(a.bottom),gunTop:Math.round(c.top),over:Math.round(a.bottom-c.top),text:s.innerText.replace(/\s+/g,' ').slice(0,60)}});
  console.log('phase',ph,'line',k+1,JSON.stringify(r));}
 if(ph===17){await p.screenshot({path:'/tmp/pt/rb17.png',clip:{x:0,y:0,width:330,height:560}});}
}
await b.close();})();
