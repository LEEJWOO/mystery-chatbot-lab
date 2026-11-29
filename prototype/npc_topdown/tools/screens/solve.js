const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
let errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const head=()=>p.evaluate(()=>(document.body.innerText.match(/재판 · (\d+)\/34/)||[])[1]);
const jump=async i=>{await p.goto('file://'+process.argv[2]);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);
 await p.evaluate(i=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[i].click(),i);await W(800);};
// logs
await jump(22);console.log('logs at',await head());await click('16:05');await W(200);await click('이 기록과 어긋난다');await W(2500);console.log(' ->',await head());
// choice
await jump(8);console.log('choice at',await head());await click('전지가 있다고 들은 장소');await W(200);const r=await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(t=>/낸다|고른다|이것|확정|제출/.test(t)));console.log(r);
await click(r[0]||'zz');await W(2500);console.log(' ->',await head());
// table
await jump(10);console.log('table at',await head());
const cells=await p.evaluate(()=>[...document.querySelectorAll('.tr-tbl button')].map(b=>b.textContent.trim()));console.log(cells.join('|'));
const T=require('/home/claude/mystery-chatbot-lab/prototype/npc_topdown/src/world_ch1.json').trials.find(t=>t.code==='K1').phases[10];
await p.evaluate(()=>document.querySelector('.tr-tbl-c.ask').click());await W(150);
for(const r of T.rows)for(const c of r)if(c.ask){const ok=await p.evaluate(a=>{const x=[...document.querySelectorAll('.tr-dsn-opts button')].find(b=>b.textContent.trim()===a);if(x){x.click();return true}return false},c.a);if(!ok)console.log('no opt',c.a);await W(150);}
await click('이 표로 정리한다');await W(2500);console.log(' ->',await head(),await p.evaluate(()=>[...document.querySelectorAll('.tr-tbl button')].map(b=>b.textContent.trim()).join('|')));
console.log(errs.join('\n'));await b.close();})();
