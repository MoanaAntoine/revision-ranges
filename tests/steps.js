// Range combinée par positions. IMAGE=fichier : importe aussi une vraie table d'opens LJ-BU
const {chromium,devices}=require('playwright'),A=require('assert'),O=process.env.OUT;
const LJ='44+, A2s+, K8s+, Q9s+, J9s+, T8s+, 98s, 87s, 76s, 65s, ATo+, KJo+',HJ='33, K7s-K6s, Q8s, J8s, T7s, 97s, 86s, A9o, KTo, QJo-QTo, JTo',CO='22, K5s-K3s, Q7s-Q6s, J7s, 96s, 75s, A8o, K9o',BU='K2s, Q5s-Q2s, J6s-J4s, T6s-T5s, 95s, 85s, 64s, 54s-53s, 43s, A7o-A2o, K8o-K6o, Q9o-Q8o, J9o-J8o, T9o-T8o, 98o, 87o';
const TXT=`Opens | LJ à BU | LJ = ${LJ} > HJ = ${HJ} > CO = ${CO} > BU = ${BU} | 75 bb`;
(async()=>{const b=await chromium.launch(),errs=[],p=await(await b.newContext({...devices['Pixel 7'],permissions:['clipboard-read','clipboard-write']})).newPage();p.on('pageerror',e=>errs.push(e.message));
const U=process.env.U||'http://localhost:8124/docs/',shot=n=>p.screenshot({path:`${O}/s${n}.png`}),t=x=>p.tap(x),h=x=>p.tap(`.g [data-h="${x}"]`);
const all=()=>p.evaluate(()=>Object.values(JSON.parse(localStorage['ranges-v1']||'{}'))),io=async()=>{await t('nav >> text=Ranges');await t('text=Importer, sauvegarder')};
await p.goto(U);await io();await p.fill('#bulk',TXT);await t('[data-a=import]');let r=(await all()).find(x=>x.k==='range');A.equal(r.seq,true);A.deepEqual(r.acts.map(a=>a.n),['LJ','HJ','CO','BU']);const want=JSON.stringify(r.acts.map(a=>a.h));
if(process.env.IMAGE){await io();await p.setInputFiles('#photo',process.env.IMAGE);await p.waitForSelector('text=Vérifie la table',{timeout:20000});await shot(0);await p.fill('#f-name','Image');await t('[data-a=store]');
  const i=(await all()).find(x=>x.name==='Image');A.equal(JSON.stringify(i.acts.map(a=>a.h)),want);A.equal(i.seq,true);A.deepEqual(i.acts.map(a=>a.n),['LJ','HJ','CO','BU']);console.log('image : 169 mains sur 169')}
// révision : LJ exact, HJ avec erreurs, CO et BU exacts
await t('nav >> text=Réviser');await t('text=Commencer');A.match(await p.textContent('.quiz'),/Commence par LJ/);await shot(1);
const fill=async i=>{await p.evaluate(()=>{});for(const x of r.acts[i].h.split(' '))if(!/ on a/.test(await p.getAttribute(`.g [data-h="${x}"]`,'class')))await h(x)};
if(await p.locator('[data-a=mode][data-v=m]').count())await t('[data-a=mode][data-v=m]');else if(/bottom/.test(await p.textContent('#swapmode')))await t('#swapmode');
await fill(0);await t('[data-a=check]');A.match(await p.textContent('#verdict'),/LJ : exact/);A.equal(await p.locator('.grades').count(),0);
A(!/HJ ajoute|K7s-K6s/.test(await p.textContent('.fix')));
await t('text=Continuer avec HJ');A.match(await p.textContent('.quiz'),/Et HJ \? Ajoute/);A.equal(await p.locator('.g .a0').count(),r.acts[0].h.split(' ').length);
await h('AA');A.match(await p.getAttribute('.g [data-h="AA"]','class'),/a0/); // LJ verrouillé
await t('#swapmode');await h('K6s');A.match(await p.textContent('#read'),/ajoute K7s-K6s/);await h('Q7s');await shot(2);
await t('[data-a=clear]');A.equal(await p.locator('.g .a1').count(),0);A(await p.locator('.g .a0').count()>40);await t('[data-a=undo]');
await t('[data-a=check]');A.equal(await p.locator('.g .extra').count(),1);A.equal(await p.locator('.g .miss').count(),10);await shot(3);
await t('[data-a=see] >> nth=1');A.equal(await p.locator('.g .a2').count(),0); // ne dévoile pas la suite
await t('text=Continuer avec CO');A.equal(await p.locator('.g .a1').count(),13);await t('#swapmode');await fill(2);await t('[data-a=check]');await t('text=Continuer avec BU');await fill(3);await t('[data-a=check]');
A.match(await p.textContent('.quiz'),/Toute la table : \d+ %/);A.match(await p.textContent('.quiz'),/LJ 100 %, HJ \d+ %, CO 100 %, BU 100 %/);await shot(4);
await t('.grades button:nth-child(4)');const day=(await all()).find(x=>x.k==='day');A.equal(day.n,1);const d=(await all()).find(x=>x.s?.reps===1);A(d.last<100&&d.miss.Q7s===1&&d.miss.A9o===1);
// création à la main, aller-retour texte, sauvegarde
if(await p.locator('text=Quitter').count())await t('text=Quitter');await t('nav >> text=Ranges');await t('text=Créer');await p.fill('#a-h-0','99+');await t('text=Ajouter une position');A.equal(await p.inputValue('#a-n-0'),'LJ');A.equal(await p.inputValue('#a-n-1'),'HJ');
await p.fill('#a-h-1','55+');await p.locator('#a-h-1').blur();A.equal(await p.inputValue('#a-h-1'),'88-55');A.equal(await p.inputValue('#a-h-0'),'99+');await p.fill('#f-name','Main');await t('[data-a=store]');A.equal((await all()).find(x=>x.name==='Main').seq,true);await shot(5);
await t('.item >> text=Main');await shot(6);await t('text=M’entraîner sans noter');A.match(await p.textContent('.quiz'),/Commence par LJ/);await t('text=Quitter');
await io();await t('text=Copier mes ranges en texte');await p.waitForTimeout(100);const c=await p.evaluate(()=>navigator.clipboard.readText());A.match(c,/Main \| LJ = 99\+ > HJ = 88-55/);
await t('text=Copier la sauvegarde complète');await p.waitForTimeout(100);const full=await p.evaluate(()=>navigator.clipboard.readText());
await p.evaluate(()=>localStorage.clear());await p.reload();await io();await p.fill('#bulk',full);await t('[data-a=import]');A.equal((await all()).filter(x=>x.seq).length,process.env.IMAGE?3:2);
console.log('steps OK',errs);await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)})
