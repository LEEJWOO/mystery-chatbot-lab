module.exports=async(p,W,click)=>{await click('다음');await W(150);await click('다음');await W(150);if(await click('다음'))await W(250);
const r=await p.evaluate(()=>{const e=document.querySelector('.ck-sigpad');if(!e)return null;const b=e.getBoundingClientRect();return [b.left,b.top]});
if(r){await p.mouse.move(r[0]+10,r[1]+30);await p.mouse.down();for(let i=0;i<10;i++)await p.mouse.move(r[0]+10+i*8,r[1]+20+i%3*8);await p.mouse.up();}
await click('체크인');await W(3200);};
