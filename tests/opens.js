const {chromium,devices}=require('playwright'),A=require('assert'),O=process.env.OUT;
(async()=>{const b=await chromium.launch(),errs=[],p=await(await b.newContext({...devices['Pixel 7']})).newPage();p.on('pageerror',e=>errs.push(e.message));const t=x=>p.tap(x),n=x=>p.locator(x).count();
await p.goto('http://localhost:8124/docs/');await t('nav >> text=Librairie');A.match(await p.textContent('#app'),/pas encore/);await t('text=Créer une table');A.equal(await p.inputValue('#a-n-1'),'HJ');
await t('nav >> text=Ranges');await t('text=Importer, sauvegarder');
await p.fill('#bulk','Opens | 75 bb | LJ = 44+, A2s+, K8s+, Q9s+, J9s+, T8s+, 98s, 87s, 76s, 65s, ATo+, KJo+ > HJ = 33, K7s-K6s, Q8s, J8s, T7s, 97s, 86s, A9o, KTo, QJo-QTo, JTo > CO = 22, K5s-K3s, Q7s-Q6s, J7s, 96s, 75s, A8o, K9o > BU = K2s, Q5s-Q2s, J6s-J4s, T6s-T5s, 95s, 85s, 64s, 54s-53s, 43s, A7o-A2o, K8o-K6o, Q9o-Q8o, J9o-J8o, T9o-T8o, 98o, 87o\nOpens | 40 bb <b> | LJ = 55+ > BU = 22+\nx | simple | 22+');await t('[data-a=import]');
const before=await p.evaluate(()=>localStorage['ranges-v1']);
await t('nav >> text=Librairie');A.equal(await n('.chips button'),2);A.equal(await n('.share'),4);A.match(await p.textContent('.share >> nth=3'),/BU5\d,\d %/);await p.screenshot({path:O+'/o0.png'});
await t('.g [data-h="K7s"]');A.match(await p.textContent('.read'),/K7s : ouverte à partir de HJ \(HJ, CO, BU\)/);await t('.g [data-h="72o"]');A.match(await p.textContent('.read'),/fold à toutes/);await t('.g [data-h="K2s"]');A.match(await p.textContent('.read'),/seulement en BU/);await t('.g [data-h="AA"]');A.match(await p.textContent('.read'),/toutes les positions/);
await t('.pick >> text=HJ');A.equal(await n('.g .a2'),0);A.equal(await n('.g .a1'),13);A(await n('.g .a0')>40);A.match(await p.textContent('.sec'),/HJ ouvre 25,9 %.*33\+, A2s\+, K6s\+.*En plus de LJ/s);await p.screenshot({path:O+'/o1.png'});
await t('nav >> text=Progrès');await t('nav >> text=Librairie');A.match(await p.textContent('.sec'),/HJ ouvre/); // choix gardé
await t('.chips button >> nth=1');A.equal(await n('.g .on'),13);A.equal(await n('#app h1 b, .chips b'),0);A.equal(await p.evaluate(()=>localStorage['ranges-v1']),before); // rien n'est noté
await t('text=M’entraîner sans noter');A.match(await p.textContent('.quiz'),/Commence par LJ/);await t('text=Quitter');await t('nav >> text=Librairie');
await p.setViewportSize({width:360,height:640});A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
console.log('opens OK',errs);await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)})
