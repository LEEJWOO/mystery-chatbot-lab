const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
const check=()=>p.evaluate(()=>{const card=document.querySelector('.tr-card');if(!card)return [];const cr=card.getBoundingClientRect();const out=[];
 for(const el of card.querySelectorAll('*')){const cs=getComputedStyle(el);if(cs.display==='none'||cs.visibility==='hidden')continue;
  const r=el.getBoundingClientRect();if(!r.height)continue;
  const txt=(el.innerText||'').trim();
  if((cs.overflowY==='hidden'||cs.overflowY==='clip'||cs.overflow==='hidden')&&el.scrollHeight>el.clientHeight+3&&txt&&!el.closest('.tr-stage')) out.push('CLIP '+el.className+' '+el.scrollHeight+'>'+el.clientHeight+' «'+txt.slice(0,50)+'»');
  if(el.children.length===0&&txt&&r.bottom>cr.bottom+1) out.push('BELOW '+el.className+' '+Math.round(r.bottom-cr.bottom)+'px «'+txt.slice(0,40)+'»');}
 return [...new Set(out)];});
for(let ph=0;ph<34;ph++){
 await p.goto('file://'+F);await W(900);await click('체크인');await W(300);await click('≡');await W(250);await click('설정');await W(250);
 await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),ph);await W(900);
 const seen=new Set();
 for(let k=0;k<14;k++){const r=await check();r.forEach(x=>seen.add(x));
  const adv=await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n){n.click();n.click();return true}return false});
  await W(adv?250:1200);}
 if(seen.size)console.log('PHASE',ph+1,'\n  '+[...seen].join('\n  '));
}
await b.close();})();
