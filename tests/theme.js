// Révision choisie : tout, une position à plusieurs profondeurs, une profondeur à plusieurs positions, une range ou un groupe
const {chromium,devices}=require('playwright'),A=require('assert'),O=process.env.OUT;
(async()=>{const b=await chromium.launch(),errs=[],p=await(await b.newContext({...devices['Pixel 7']})).newPage();p.on('pageerror',e=>errs.push(e.message));
const t=x=>p.tap(x),txt=x=>p.textContent(x),st=()=>p.evaluate(()=>JSON.parse(localStorage['ranges-v1']||'{}')),R=async()=>Object.values(await st()).filter(x=>x.k==='range'),seen=()=>p.textContent('.quiz h2'),by=async n=>(await R()).find(x=>x.name===n);
// répond juste (exact) ou vide, puis note
const answer=async(g,right)=>{const n=await seen();if(right){const h=(await by(n)).h.split(' ');if(/bottom/i.test(await txt('#swapmode, [data-a=mode][aria-pressed=true]')))await t('[data-a=mode][data-v=m]').catch(()=>{});for(const x of h)await t(`.g [data-h="${x}"]`)}await t('[data-a=check]');if(!right)await t('[data-a=check]');await t(`.grades button:nth-child(${g})`);return n};
await p.goto('http://localhost:8124/docs/');await t('text=Importer mes ranges');
const L=[];for(const d of[100,50,20])for(const x of['LJ','HJ','CO','BU'])L.push(`Opens | Open ${x} ${d} bb | AA`);L.push('Défense BB | BB vs open BU 50 bb | KK','Défense BB | BB vs open CO 50 bb | QQ');await p.fill('#bulk',L.join('\n'));await t('[data-a=import]');
await t('nav >> text=Réviser');A.match(await txt('#t-sum'),/14 ranges, 14 nouvelles/);await p.screenshot({path:O+'/t0.png',fullPage:true});
// une position, deux profondeurs
await t('.many4 >> text=Position');await t('.chips >> text=HJ');A.match(await txt('#t-sum'),/^3 ranges/);await t('.wrap >> text=100 bb');A.match(await txt('#t-sum'),/^1 range,/);await t('.wrap >> text=20 bb');A.match(await txt('#t-sum'),/^2 ranges/);await p.screenshot({path:O+'/t1.png',fullPage:true});
await t('text=Réviser ces 2 ranges');A.match(await txt('.top'),/Reste 2/);const got=[await answer(4,true),await answer(1,false)];A.deepEqual([...got].sort(),['Open HJ 100 bb','Open HJ 20 bb']);A.equal(await seen(),got[1]);
await t('text=Quitter');await t('text=/Reprendre : HJ à 100 bb et 20 bb \\(reste 1\\)/');await answer(4,true);A.equal(await txt('h1'),'Révision terminée');A.match(await txt('#app'),/50 %.*2 ranges/s);await p.screenshot({path:O+'/t2.png'});
let r=await by(got[0]);A.equal(r.s.st,'review');A.equal(r.s.reps,1);const day=Object.values(await st()).find(x=>x.k==='day');A.equal(day.n,3);
// refaire la ratée : en avance, la date ne bouge pas, mais un oubli compte
await t('text=Refaire la range');const due=(await by(got[1])).s.due;await p.locator(`.g [data-h="AA"]`).tap();await t('[data-a=check]');A.match(await txt('.grades'),/date gardée/);await t('.grades button:nth-child(4)');r=await by(got[1]);A.equal(r.s.due,due);A.equal(r.last,100);await t('text=Terminer');A.equal(await p.locator('text=Reprendre').count(),0);
// une profondeur, plusieurs positions
await t('.many4 >> text=Profondeur');await t('.chips >> text=50 bb');A.match(await txt('#t-sum'),/^4 ranges/);await t('.wrap >> text=CO');await t('.wrap >> text=BU');await t('text=Réviser ces 2 ranges');const g2=[await answer(3,true),await answer(3,true)];A.deepEqual(g2.sort(),['Open BU 50 bb','Open CO 50 bb']);await t('text=Terminer');
// groupe, puis une range
await t('.many4 >> text=Une range');await p.selectOption('#t-one',{label:'Tout le groupe Défense BB (2)'});A.match(await txt('#t-sum'),/^2 ranges/);await p.selectOption('#t-one',{label:'Open LJ 20 bb'});await t('[data-a=run]');A.equal(await seen(),'Open LJ 20 bb');await t('text=Quitter');
await t('nav >> text=Ranges');await t('.item >> text=Open LJ 100 bb');await t('text=Réviser cette range');A.equal(await seen(),'Open LJ 100 bb');A.equal(await p.locator('text=Entraînement libre').count(),0);await t('text=Quitter');
// tout : au-delà de la limite de nouvelles par jour
await t('.many4 >> text=Tout');await t('text=Réviser ces 14 ranges');A.match(await txt('.top'),/Reste 14/);await t('text=Quitter');
await p.setViewportSize({width:360,height:640});for(const x of['Tout','Position','Profondeur','Une range']){await t('.many4 >> text='+x);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.many4 button')].every(b=>b.scrollWidth<=b.clientWidth+1)),x)}
console.log('theme OK',errs);await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)})
