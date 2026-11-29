const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1000);await require('./ckhelp.js')(p,W,click);
await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(()=>document.querySelectorAll('.tr-grid.h')[0].querySelectorAll('button')[3].click());await W(1500);
for(let k=0;k<4;k++){await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n){n.click();n.click();}});await W(400);}
await W(800);
let gotF=false,gotC=0;
for(let k=0;k<160;k++){
  const st=await p.evaluate(()=>({fetch:!![...document.querySelectorAll('button')].find(b=>b.textContent.includes('같이 가자')),news:!!document.querySelector('.tr-news.me'),adv:!!document.querySelector('[data-adv]'),txt:(document.querySelector('.tr-line')||{}).innerText||''}));
  if(st.news&&gotC<2){gotC++;await W(1800);await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n)n.click();});await W(300);await p.screenshot({path:'/tmp/pt/g_call'+gotC+'.png',clip:{x:0,y:0,width:330,height:440}});await click('넘기고 닫기');await click('대화 끝');await W(300);continue;}
  if(st.adv&&!st.fetch){for(let j=0;j<4;j++){await p.evaluate(()=>{const n=document.querySelector('[data-adv]');if(n)n.click();});await W(200);}}
  const st2=await p.evaluate(()=>!![...document.querySelectorAll('button')].find(b=>b.textContent.includes('같이 가자')));
  if(st2&&!gotF){gotF=true;await p.screenshot({path:'/tmp/pt/g_fetch.png',clip:{x:0,y:0,width:330,height:440}});await click('조금만 있다 갈게');await W(300);continue;}
  if(st2){await click('조금만 있다 갈게');await W(300);continue;}
  if(!(await click('+10초'))){await click('넘기고 닫기');await click('대화 끝');}
  await W(120);
  if(gotC>=2)break;
}
console.log('fetch',gotF,'calls',gotC);console.log(errs.join('\n')||'ok');await b.close();})();
