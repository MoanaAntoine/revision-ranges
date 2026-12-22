const {chromium,devices}=require('playwright'),A=require('assert');(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7'],colorScheme:'light'}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const O=process.env.OUT,shot=n=>p.screenshot({path:O+'/'+n+'.png'});
await p.goto('http://localhost:8123/');await shot('0');
await p.tap('text=Charger 6 ranges');await shot('1');
await p.tap('text=Commencer');
for(const h of ['55','A2s','K9s','QTs','JTs','T9s','87s','ATo','KTo'])await p.tap(`[data-h="${h}"]`);
A.match(await p.textContent('#read'),/55\+, A2s\+, K9s\+/);await shot('2');
await p.tap('[data-a=check]');await shot('3');
A.match(await p.textContent('.fix'),/Oubliées.*98s.*En trop.*87s, KTo/s);
await p.tap('.grades button:nth-child(1)');A.match(await p.textContent('h2'),/HJ/);
await p.tap('text=Quitter');await p.tap('nav >> text=Ranges');await shot('4');
await p.tap('text=Créer');await p.fill('#a-h-0','TT+, A5s-A4s, zz');A.match(await p.textContent('#bad'),/zz/);await p.fill('#a-h-0','TT+, A5s-A4s');await p.fill('#f-name','3-bet <b>x');await p.fill('#f-cat','BB');await p.tap('text=Enregistrer');
A.equal(await p.locator('.item').count(),7);await p.reload();await p.tap('nav >> text=Ranges');A.equal(await p.locator('.item').count(),7);
await p.tap('.item >> text=3-bet <b>x');await p.tap('text=Modifier');await shot('5');await p.tap('text=Supprimer');await p.tap('text=Confirmer');A.equal(await p.locator('.item').count(),6);
await p.tap('nav >> text=Progrès');await shot('6');
// session complète : réponses exactes jusqu'à file vide
await p.tap('nav >> text=Réviser');await p.tap('text=Commencer');let n=0;
while(await p.locator('[data-a=check]').count()&&n++<30){
 const sol=await p.evaluate(()=>{const d=Object.values(JSON.parse(localStorage['ranges-v1']));return d.find(r=>r.name===document.querySelector('.quiz h2').textContent).h.split(' ')});
 if(await p.locator('text=Main par main').count())await p.tap('text=Main par main');for(const h of sol.slice(0,3))await p.tap(`[data-h="${h}"]`);
 await p.tap('[data-a=check]');await p.tap('.grades button:nth-child(3)')}
console.log('cartes',n);await shot('7');
for(const w of [360]){await p.setViewportSize({width:w,height:640});A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))}
console.log('erreurs',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
