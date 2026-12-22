const {chromium,devices}=require('playwright'),A=require('assert');(async()=>{
const b=await chromium.launch(),c=await b.newContext({...devices['Pixel 7']}),p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
const O=process.env.OUT,shot=n=>p.screenshot({path:O+'/m'+n+'.png'});
// données de l'ancienne version
await p.addInitScript(()=>{if(!localStorage['ranges-v1'])localStorage['ranges-v1']=JSON.stringify({'r-old':{k:'range',cat:'Vieux',name:'Ancienne',ask:'',h:'AA KK',t:1,s:{st:'new',step:0,ivl:0,ease:2.5,due:0,reps:0,lapses:0},miss:{}}})});
await p.goto('http://localhost:8123/');
const tap=x=>p.tap(x),h=x=>p.tap(`.g [data-h="${x}"]`),stored=n=>p.evaluate(n=>Object.values(JSON.parse(localStorage['ranges-v1'])).find(r=>r.name===n),n);
await tap('nav >> text=Ranges');await tap('text=Ancienne');A.match(await p.textContent('.read'),/0,9 % · KK\+/);
// créer 3-bet / call
await tap('nav >> text=Ranges');await tap('text=Créer');await h('QQ');await tap('text=Ajouter une action');
await h('22');A.equal(await p.inputValue('#a-h-1'),'JJ-22');A.equal(await p.inputValue('#a-h-0'),'QQ+');
await p.fill('#a-h-0','QQ+, A5s, 77');await p.locator('#a-h-0').blur();A.equal(await p.inputValue('#a-h-1'),'JJ-88, 66-22');
await p.fill('#f-name','Test');await shot(0);await tap('text=Enregistrer');
let r=await stored('Test');A.deepEqual(r.acts.map(a=>a.n),['3-bet','Call']);A.equal(r.h.split(' ').length,14);
await tap('.item >> text=Test');await shot(1);
await tap('text=M’entraîner sans noter');await h('JJ');await tap('[data-a=act] >> nth=1');await h('55');await h('KQs');await shot(2);
await tap('[data-a=check]');await shot(3);const fix=await p.textContent('.fix');console.log(fix.replace(/\s+/g,' '));
A.match(fix,/3-bet au lieu de Call.*JJ/s);A.match(fix,/Call au lieu de 3-bet.*77/s);A.match(fix,/Oubliées en Call.*44-22/s);A.match(fix,/En trop.*KQs/s);
await tap('[data-a=see] >> nth=1');await shot(4);
// aller-retour export/import
await tap('text=Terminer');await tap('nav >> text=Ranges');await tap('text=Importer, sauvegarder');await tap('text=exemple BB');A.equal((await stored('BB vs open BTN')).acts.length,2);await shot(5);
await tap('text=Importer, sauvegarder');await p.fill('#bulk','G | Dup | 3-bet = QQ+ / Call = QQ-22');await tap('[data-a=import]');A.match(await p.textContent('#bad'),/QQ dans deux/);
await p.fill('#bulk','G | Bon | 3-bet = QQ+ / Call = JJ-22 | Que faire ?');await tap('[data-a=import]');A.equal((await stored('Bon')).acts[1].n,'Call');
// 4 actions, 360 px
await tap('text=Bon');await tap('text=Modifier');await tap('[data-a=addact]');await h('A9s');await tap('[data-a=addact]');await h('K9s');await tap('text=Enregistrer');A.equal((await stored('Bon')).acts.length,4);
await p.setViewportSize({width:360,height:640});await tap('text=M’entraîner sans noter');await shot(6);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await tap('text=Quitter');await tap('text=Modifier');for(const x of [3,2,1]){await tap(`[data-a=rmact][data-v="${x}"]`);await tap(`[data-a=rmact][data-v="${x}"]`)}await tap('text=Enregistrer');r=await stored('Bon');A.deepEqual(r.acts.map(a=>a.n),['3-bet']);A.equal(r.h,'AA KK QQ');
console.log('multi OK',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
