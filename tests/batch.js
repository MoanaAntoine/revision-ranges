// Import de plusieurs images d'un coup : lecture en série, vérification, enregistrement groupé
const {chromium,devices}=require('playwright'),A=require('assert'),fs=require('fs'),O=process.env.OUT;
const lib=new Function(fs.readFileSync(__dirname+'/../logic.js','utf8')+';return{HANDS,parse}')();
const P=['LJ','HJ','CO','BTN','SB','BB'],R={LJ:'55+, A2s+, KTs+, AJo+',HJ:'44+, A2s+, K8s+, ATo+',CO:'22+, A2s+, K5s+, A8o+'};
const html=(pos,d,t,band=1)=>{const s=lib.parse(t).set;return`<body style="margin:0;background:#121212;font:600 16px Inter,Arial;color:#9f9f9f">${band?`<div style="padding:14px 8px;white-space:nowrap">MTT &nbsp;Avg. ${d}<small>bb</small> ${P.map(p=>`<span style="margin-left:26px;${p===pos?'color:#aafbb2':''}">${p} &nbsp;${d}</span>`).join('')}</div>`:''}<div style="display:grid;grid-template-columns:repeat(13,64px);gap:1px;width:max-content;margin:20px 8px;color:#fff">${lib.HANDS.map(h=>`<div style="height:38px;padding:3px 5px;box-sizing:border-box;background:${s.has(h)?'#f23c3c':'#3d7cb8'}">${h}</div>`).join('')}</div>`};
(async()=>{const b=await chromium.launch(),errs=[],d=await b.newPage({viewport:{width:860,height:590}}),F=[];
const shot=async(n,...a)=>{await d.setContent(html(...a));await d.screenshot({path:`${O}/n-${n}.png`});F.push(`${O}/n-${n}.png`)};
await shot('lj','LJ',40,R.LJ);await shot('hj','HJ',40,R.HJ);await shot('co','CO',25,R.CO);await shot('nu','',0,'99+',0);fs.writeFileSync(O+'/n-faux.png','pas une image');F.push(O+'/n-faux.png');
const p=await(await b.newContext({...devices['Pixel 7']})).newPage();p.on('pageerror',e=>errs.push(e.message));const t=x=>p.tap(x),all=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage['ranges-v1']||'{}')).filter(x=>x.k==='range')),row=i=>p.locator('.bat').nth(i),names=()=>p.locator('.bat b').allTextContents(),done=()=>p.waitForSelector('text=Ajouter des images',{timeout:60000}),io=async()=>{await t('nav >> text=Ranges');await t('text=Importer, sauvegarder')};
await p.goto('http://localhost:8124/docs/');await io();const t0=Date.now();await p.setInputFiles('#photo',F);await p.waitForSelector('text=/Lecture de l’image \\d sur 5/');
// Ouvrir une range pendant la lecture met celle-ci en pause, puis elle reprend
await p.waitForSelector('.bat >> text=Open LJ 40 bb',{timeout:20000});await t('.bat >> text=Open LJ 40 bb');await p.waitForSelector('text=Vérifie la table');await t('text=Annuler');await done();console.log('5 images en',Date.now()-t0,'ms');
A.deepEqual(await names(),['Open LJ 40 bb','Open HJ 40 bb','Open CO 25 bb','n-nu.png','n-faux.png']);A.match(await row(3).textContent(),/Nom à compléter/);A.match(await row(4).textContent(),/illisible/);A.equal((await all()).length,0);await p.screenshot({path:O+'/n0.png',fullPage:true});
// Modifier puis valider ; annuler ne change rien
await row(1).locator('.item').tap();const m=()=>p.locator('.g .on').count(),n0=await m();await t('.g [data-h="72o"]');await t('text=Annuler');await row(1).locator('.item').tap();A.equal(await m(),n0);await t('.g [data-h="72o"]');await t('text=Valider cette range');A.match(await row(1).textContent(),/Vérifiée/);
// Corriger la lecture depuis la liste, puis nommer celle sans bandeau
await row(3).locator('.item').tap();await t('text=Corriger la lecture');await p.waitForSelector('h1:has-text("Lire l’image")');await t('text=Continuer vers la table');await p.fill('#f-name','Mon spot');await t('text=Valider cette range');A.equal((await names())[3],'Mon spot');
await row(4).locator('.bx').tap();A.equal((await names()).length,4);
await t('nav >> text=Réviser');await io();await t('text=Reprendre l’import en cours (4 images)');await t('text=Enregistrer 4 ranges');
let r=await all();A.deepEqual(r.map(x=>x.name).sort(),['Mon spot','Open CO 25 bb','Open HJ 40 bb','Open LJ 40 bb']);A(r.find(x=>/HJ/.test(x.name)).h.split(' ').includes('72o'));for(const[n,k]of[['Open LJ 40 bb','LJ'],['Open CO 25 bb','CO']])A.equal(r.find(x=>x.name===n).h,lib.HANDS.filter(h=>lib.parse(R[k]).set.has(h)).join(' '));
await t('nav >> text=Librairie');A.deepEqual(await p.locator('.chips button').allTextContents(),['40 bb','25 bb']);A.deepEqual(await p.locator('.share b:first-child').allTextContents(),['LJ','HJ']);
// Réimporter : la même est ignorée, l'autre signalée
await io();await p.setInputFiles('#photo',F.slice(0,2));await done();A.match(await row(0).textContent(),/Déjà enregistrée, ignorée/);A.match(await row(1).textContent(),/Nom déjà utilisé/);await t('text=Enregistrer 1 range');A.equal((await all()).length,5);A.equal(await p.locator('.bat').count(),0);
await io();await p.setInputFiles('#photo',[F[4],F[0]]);await done();await p.setViewportSize({width:360,height:640});A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));await t('text=Abandonner');await t('text=Confirmer');A.equal((await all()).length,5);
console.log('batch OK',errs);await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)})
