const {chromium,devices}=require('playwright'),A=require('assert'),fs=require('fs');(async()=>{
const b=await chromium.launch(),errs=[],U='http://localhost:8124/docs/';
const mk=async()=>{const c=await b.newContext({...devices['Pixel 7'],acceptDownloads:true,permissions:['clipboard-read','clipboard-write']}),p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>/Content Security|Refused/.test(m.text())&&errs.push(m.text()));return p};
// version Claude simulée : une réponse puis copie complète
const a=await mk();await a.addInitScript(()=>{const D={};const doc=p=>({set:async d=>{D[p]=d},delete:async()=>{delete D[p]}});window.claude={use:async n=>n==='db'?{doc,collection:c=>({doc:i=>doc(c+'/'+i),onSnapshot(f){setTimeout(()=>f({metadata:{fromCache:false},docs:[]}),20);return()=>{}}})}:{id:async()=>'u1'}}});
await a.goto('http://localhost:8124/index.html');await a.tap('text=Charger 6');await a.tap('text=Commencer');await a.tap('.g [data-h="55"]');await a.tap('[data-a=check]');await a.tap('.grades button:nth-child(4)');await a.tap('text=Quitter');
await a.tap('nav >> text=Ranges');await a.tap('text=Importer, sauvegarder');A.equal(await a.locator('text=Enregistrer un fichier').count(),0);await a.tap('text=Copier la sauvegarde complète');await a.waitForTimeout(100);
const j=await a.evaluate(()=>navigator.clipboard.readText());const J=JSON.parse(j);A.equal(Object.values(J.store).filter(x=>x.k==='range').length,6);
// version installable
const p=await mk();await p.goto(U);A.equal(await p.locator('nav >> text=Amis').count(),0);
await p.evaluate(()=>navigator.serviceWorker.ready);await p.waitForTimeout(500);
await p.tap('text=Importer mes ranges');await p.screenshot({path:O()+'/w0.png'});
await p.fill('#bulk','{"app":"autre"}');await p.tap('[data-a=import]');A.match(await p.textContent('#toast'),/pas une sauvegarde/);
await p.fill('#bulk',j);await p.tap('[data-a=import]');A.match(await p.textContent('#toast'),/6 ranges et ta progression/);A.equal(await p.textContent('.big'),'4');
const st=()=>p.evaluate(()=>JSON.parse(localStorage['ranges-v1']));let s=await st();for(const[k,x]of Object.entries(J.store))if(x.k==='range')A.deepEqual(s[k].s,x.s);
// hors ligne
await p.context().setOffline(true);await p.reload();A.equal(await p.textContent('.big'),'4');A(await p.evaluate(async()=>{await document.fonts.ready;return document.fonts.check('700 30px "Barlow Condensed"')&&[...document.fonts].some(f=>f.status==='loaded')}));await p.screenshot({path:O()+'/w1.png'});
await p.tap('text=Commencer');await p.tap('.g [data-h="22"]');await p.tap('[data-a=check]');await p.tap('.grades button:nth-child(4)');await p.tap('text=Quitter');
// fichier, puis restauration sur un appareil neuf ; ancienne sauvegarde sans régression
await p.tap('nav >> text=Ranges');await p.tap('text=Importer, sauvegarder');const[d]=await Promise.all([p.waitForEvent('download'),p.tap('text=Enregistrer un fichier')]);const f=O()+'/'+d.suggestedFilename();await d.saveAs(f);A.match(d.suggestedFilename(),/^ranges-\d{4}-\d\d-\d\d\.json$/);
await p.fill('#bulk',j);await p.tap('[data-a=import]');s=await st();A.equal(Object.values(s).filter(x=>x.s?.reps===1).length,2);A.equal(Object.values(s).find(x=>x.k==='day').n,2);
await p.tap('nav >> text=Progrès');A.match(await p.textContent('#app'),/Dernière sauvegarde/);
const n=await mk();await n.goto(U);await n.tap('text=Importer mes ranges');await n.setInputFiles('#restore',f);await n.waitForSelector('.big');A.equal(await n.textContent('.big'),'3');
// sauvegarde trafiquée
await n.tap('nav >> text=Ranges');await n.tap('text=Importer, sauvegarder');await n.fill('#bulk',JSON.stringify({app:'ranges',store:{'r-x1':{k:'range',name:'<img src=x>',h:'AA ZZ',s:{due:'<b>'},last:'<i>'},'r-x2':{k:'range',name:'k',h:'zz'},'"><b>':{k:'range',name:'z',h:'AA'},__proto__x:1}}));await n.tap('[data-a=import]');await n.tap('nav >> text=Ranges');A.equal(await n.locator('.item').count(),7);A.equal(await n.locator('#app img, #app i').count(),0);
const cdp=await n.context().newCDPSession(n);const e=await cdp.send('Page.getInstallabilityErrors');console.log('installable',JSON.stringify(e.installabilityErrors));
console.log('pwa OK',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)});function O(){return process.env.OUT}
