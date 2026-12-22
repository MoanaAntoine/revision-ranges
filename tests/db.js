const {chromium,devices}=require('playwright'),A=require('assert');(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7']}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{let D=JSON.parse(localStorage.fake||'{}'),cb,fail=1;const emit=(f=false)=>cb({metadata:{fromCache:f},docs:f?[]:Object.entries(D).map(([id,d])=>({id,data:()=>Object.freeze({...d})}))});
const w=f=>new Promise((r,j)=>setTimeout(()=>{if(fail-->0)return j(Error('net'));f();localStorage.fake=JSON.stringify(D);emit();r()},30));
const col={onSnapshot(f){cb=f;setTimeout(()=>emit(true),50);setTimeout(()=>emit(),300)},doc:id=>({set:d=>w(()=>D[id]=JSON.parse(JSON.stringify(d))),delete:()=>w(()=>delete D[id])})};
window.claude={use:async n=>n==='db'?{collection:x=>{if(x!=='data/users/u1')throw 1;return col}}:{id:async()=>'u1'}}});
await p.goto('http://localhost:8123/');await p.tap('text=Charger 6 ranges');await p.tap('text=Commencer');await p.tap('[data-h="22"]');await p.tap('[data-a=check]');await p.tap('.grades button:nth-child(4)');await p.waitForTimeout(1800);
let d=await p.evaluate(()=>JSON.parse(localStorage.fake));A.equal(Object.keys(d).length,7);A.equal(Object.values(d).filter(x=>x.s?.st==='review').length,1);
await p.reload();await p.waitForSelector('.big');A.equal(await p.textContent('.big'),'4');
await p.tap('nav >> text=Ranges');await p.tap('.item >> nth=0');await p.tap('text=Modifier');await p.tap('text=Supprimer');await p.tap('text=Confirmer');await p.waitForTimeout(1500);
d=await p.evaluate(()=>JSON.parse(localStorage.fake));A.equal(Object.keys(d).length,6);A.equal(await p.locator('.item').count(),5);
console.log('db OK',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
