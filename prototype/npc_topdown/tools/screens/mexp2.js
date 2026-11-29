const pp=require('puppeteer-core');const W=ms=>new Promise(r=>setTimeout(r,ms));(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
const click=async t=>p.evaluate(t=>{const x=[...document.querySelectorAll('button')].find(b=>b.textContent.trim().includes(t)&&!b.disabled);if(x){x.click();return true}return false},t);
const F=process.argv[2];
await p.goto('file://'+F);await W(1200);await click('체크인');await W(400);await click('≡');await W(300);await click('설정');await W(300);await p.evaluate(()=>document.querySelectorAll('.tr-grid.h')[1].querySelectorAll('button')[5].click());await W(1500);
let n=0;for(let k=0;k<14&&n<3;k++){await p.mouse.click(210,520);await W(700);const who=await p.evaluate(()=>document.body.innerText.slice(0,400));
 if(!who.includes("\n나\n")&&/바룬|저스틴|프레디|킬리언|카림/.test(who)){await p.screenshot({path:'/tmp/pt/my'+n+'.png'});n++;}}
console.log(n);await b.close();})();
