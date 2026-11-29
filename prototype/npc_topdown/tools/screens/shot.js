const pp=require('puppeteer-core');(async()=>{
const b=await pp.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});const p=await b.newPage();await p.setViewport({width:420,height:860});
const errs=[];p.on('pageerror',e=>errs.push('PE '+e.message));p.on('console',m=>{if(m.type()==='error')errs.push('CE '+m.text())});
await p.goto('file://'+process.argv[2]);await new Promise(r=>setTimeout(r,2500));await p.screenshot({path:'/tmp/pt/s0.png'});
console.log(errs.join('\n'));console.log((await p.evaluate(()=>[...document.querySelectorAll('button')].map(b=>b.textContent.trim()).filter(Boolean).slice(0,40).join(' | '))));await b.close();})();
