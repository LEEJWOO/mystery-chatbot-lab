const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1200);
await click('다음');await W(200);await click('다음');await W(200);await click('다음');await W(300);
const r=await p.evaluate(()=>{const e=document.querySelector('.ck-sigpad').getBoundingClientRect();return [e.left,e.top]});
await p.mouse.move(r[0]+10,r[1]+30);await p.mouse.down();for(let i=0;i<12;i++)await p.mouse.move(r[0]+10+i*8,r[1]+20+i%3*8);await p.mouse.up();await click('체크인');await W(3300);
await click('≡');await W(300);await click('설정');await W(300);
// 프레디 신뢰 낮춤
await p.evaluate(()=>{const box=[...document.querySelectorAll('.tr-relbox')].find(b=>b.textContent.includes('프레디'));const bt=box.querySelectorAll('button');for(let i=0;i<3;i++)bt[0].click();});await W(200);
await p.evaluate(()=>{const lab=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('대사 분기 색'));lab.querySelector('input').click();});await W(200);
await p.evaluate(()=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[23].click());await W(1500);
for(let k=0;k<3;k++){await p.mouse.click(160,380);await W(400);}
console.log(await p.evaluate(()=>{const t=document.querySelector('.tr-ttext');return t?t.className+' | '+t.innerText:''}));
// J1
await p.goto('file://'+process.argv[2]);await W(900);
await click('다음');await W(200);await click('다음');await W(200);await click('다음');await W(300);
const r2=await p.evaluate(()=>{const e=document.querySelector('.ck-sigpad').getBoundingClientRect();return [e.left,e.top]});
await p.mouse.move(r2[0]+10,r2[1]+30);await p.mouse.down();for(let i=0;i<12;i++)await p.mouse.move(r2[0]+10+i*8,r2[1]+20+i%3*8);await p.mouse.up();await click('체크인');await W(3300);
await click('≡');await W(300);await click('설정');await W(300);await click('재판 시제품 시작 · 바위틈의 저스틴');await W(1200);
for(let k=0;k<14;k++){const has=await p.evaluate(()=>!!document.querySelector('.tr-chs'));if(has)break;await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n){n.click();n.click();}});await W(300);}
await W(500);await p.screenshot({path:'/tmp/pt/j1c_a.png',clip:{x:0,y:0,width:330,height:440}});
console.log(await click('지금 보이는 것을'));await W(600);await p.screenshot({path:'/tmp/pt/j1c_b.png',clip:{x:0,y:0,width:330,height:440}});
console.log(errs.join('\n')||'ok');await b.close();})();
