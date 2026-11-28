const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const shot=async n=>p.screenshot({path:'/tmp/pt/ck_'+n+'.png',clip:{x:0,y:0,width:330,height:440}});
await p.goto('file://'+process.argv[2]);await W(1200);
await shot(0);await click('다음');await W(300);await shot(1);await click('다음');await W(300);
await click('상한 쪽의 마음부터');await click('직접 문을 열어');await W(200);await shot(2);await click('다음');await W(300);
await click('신중 쪽');await W(200);await shot(3);
const r=await p.evaluate(()=>{const e=document.querySelector('.ck-sigpad').getBoundingClientRect();return [e.left,e.top,e.width,e.height]});
await p.mouse.move(r[0]+10,r[1]+30);await p.mouse.down();for(let i=0;i<20;i++){await p.mouse.move(r[0]+10+i*6,r[1]+30+Math.sin(i)*12);}await p.mouse.up();await W(200);
await shot(4);await click('체크인');await W(1600);await shot(5);await W(1800);
await click('≡');await W(300);await click('수첩');await W(400);await shot(6);
console.log(errs.join('\n')||'ok');await b.close();})();
