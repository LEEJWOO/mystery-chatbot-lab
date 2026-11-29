const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
await p.goto('file://'+process.argv[2]);await W(1200);
// 체크인 빠르게: 서명
await click('다음');await W(200);await click('다음');await W(200);await click('다음');await W(300);
const r=await p.evaluate(()=>{const e=document.querySelector('.ck-sigpad').getBoundingClientRect();return [e.left,e.top]});
await p.mouse.move(r[0]+10,r[1]+30);await p.mouse.down();for(let i=0;i<12;i++)await p.mouse.move(r[0]+10+i*8,r[1]+20+i%3*8);await p.mouse.up();await click('체크인');await W(3300);
await click('≡');await W(300);await click('설정');await W(300);
// 성향: 감정 쪽 2번(+20), 대담 ◀ 1번
await p.evaluate(()=>{const rows=[...document.querySelectorAll('.tr-persrow')];rows[0].querySelectorAll('button')[0].click();});await W(150);
await p.evaluate(()=>{const rows=[...document.querySelectorAll('.tr-persrow')];rows[0].querySelectorAll('button')[0].click();});await W(150);
await p.evaluate(()=>{const lab=[...document.querySelectorAll('label')].find(l=>l.textContent.includes('대사 분기 색'));lab.querySelector('input').click();});await W(200);
console.log(await p.evaluate(()=>[...document.querySelectorAll('.tr-persrow em')].map(e=>e.textContent).join(' / ')));
await p.evaluate(()=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[3].click());await W(1500);
await p.mouse.click(160,380);await W(400);console.log(await p.evaluate(()=>{const t=document.querySelector('.tr-ttext');return t?t.className+' | '+t.innerText:''}));
await p.screenshot({path:'/tmp/pt/dbg_k4.png',clip:{x:0,y:0,width:330,height:440}});
// J1 자유 선택
await p.goto('file://'+process.argv[2]);await W(900);
console.log(errs.join('\n')||'ok');await b.close();})();
