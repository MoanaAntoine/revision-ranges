// Simulateur : joueurs, mises, board, pot, et range de l'adversaire rue après rue
const {chromium,devices}=require('playwright'),A=require('assert'),O=process.env.OUT;
(async()=>{const b=await chromium.launch(),errs=[],p=await(await b.newContext({...devices['Pixel 7']})).newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
const t=x=>p.tap(x),txt=x=>p.textContent(x),sim=()=>p.evaluate(()=>JSON.parse(localStorage['ranges-v1']).sim),n=x=>p.locator(x).count(),act=x=>t('.turn >> text='+x),shot=i=>p.screenshot({path:O+'/sim'+i+'.png',fullPage:i===3}),c=h=>p.getAttribute(`.g [data-h="${h}"]`,'class');
const fits=async w=>A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('nav button,.acts button,.seg button')].every(b=>b.scrollWidth<=b.clientWidth+1)),w);
await p.goto('http://localhost:8124/docs/');await t('text=Importer mes ranges');await p.fill('#bulk','Défense | BB vs CO 100 bb | 3-bet = QQ+, AKs / Call = JJ-22, AQs-A2s, KTs+');await t('[data-a=import]');
await t('nav >> text=Simulateur');A(await p.isDisabled('[data-a=deal]'));A.match(await p.getAttribute('.k0','aria-label'),/CO, toi/);A.match(await p.getAttribute('.k3','aria-label'),/^BB/);A.equal(await n('.k1 u'),1);
await t('.tbl >> text=BB');await t('.tbl >> text=SB');await t('.tbl >> text=SB');A.deepEqual((await sim()).vs,['BB']);await fits('installation');await shot(0);
await t('text=Commencer le coup');A.match(await txt('.say'),/À toi de parler/);A.equal(await n('.g .on'),0);await fits('préflop');
await act('Ouvrir');await fits('tailles');await t('.acts >> text=2,5');A.match(await txt('.pot'),/5$/);A.match(await txt('.say'),/À BB/);
await p.selectOption('#h-from',{label:'BB vs CO 100 bb, Call'});A.match(await c('JJ'),/on/);A.doesNotMatch(await c('AA'),/on/);A.match(await txt('#read'),/^\d+ combos/);
await act('Call');A.match(await txt('.story'),/Toi open 2,5.*BB call 2,5/);A.match(await txt('.say'),/Flop : choisis 3 cartes/);await shot(1);
for(const x of['As','Kd','7h'])await t(`[data-v="${x}"]`);A.match(await txt('.say'),/À BB/);A.equal(await n('.deck52'),0);
// la range du préflop est reprise au flop ; ce qu'on retire reste repéré, le préflop ne bouge pas
A.match(await c('JJ'),/on/);const before=await txt('#read');A.equal(await txt('[data-a=mode][aria-pressed=true]'),'Main par main');A.match(await txt('#hint'),/déjà cochées/);await p.tap('.g [data-h="22"]');await p.tap('.g [data-h="33"]');A.match(await c('22'),/was/);A.notEqual(await txt('#read'),before);await t('#undo');A.match(await c('33'),/on/);
await t('.many4 >> text=Préflop');A.match(await c('22'),/on/);await p.tap('.g [data-h="T9s"]');A.match((await sim()).r.BB[1],/T9s/);await p.tap('.g [data-h="T9s"]');A.doesNotMatch((await sim()).r.BB[1],/T9s/);await t('.many4 >> text="Flop"');A.match(await c('22'),/was/);
// annotations : seulement dans la range, retoucher enlève la couleur mais garde la main
const br=k=>t(`.brushes [data-v="${k}"]`),hit=h=>p.tap(`.g [data-h="${h}"]`);
A.match(await c('72o'),/gone/);
// value et bluff repliés au départ, chacun s'ouvre avec sa flèche
A.equal(await p.locator('.brushes [data-a=act]:visible').count(),1);await t('text=Value');A.equal(await p.locator('.brushes [data-a=act]:visible').count(),7);await br(4);await hit('AQs');await hit('AJs');A.match(await c('AQs'),/m4/);await hit('72o');A.doesNotMatch(await c('72o'),/ on/);A.match(await txt('#toast'),/72o n’est pas dans la range/);A.match(await txt('[data-g=v]'),/6 combos/);await t('.fam >> text=Bluff');await br(7);for(const h of['88','66','55'])await hit(h);await br(9);await hit('KTs');await br(10);await hit('JJ');await hit('JJ');A.match(await c('JJ'),/on a0/);A.match(await txt('#mix'),/Value 6 \(.*bluff 21 \(/);A.equal(await txt('[data-n="7"]'),'18');
await p.locator('.whose').scrollIntoViewIfNeeded();await p.evaluate(()=>scrollTo(0,document.querySelector('.whose').offsetTop-10));await p.screenshot({path:O+'/sim5.png'});await fits('palette');
await t('.fam >> text=Bluff');A.match(await txt('[data-cur=b]'),/Over cards/);A.match(await txt('[data-g=b]'),/21 combos/);await t('.fam >> text=Value');A.equal(await p.locator('.brushes [data-a=act]:visible').count(),1);await p.evaluate(()=>scrollTo(0,document.querySelector('.whose').offsetTop-10));await p.screenshot({path:O+'/sim7.png'});await fits('replié');
await br(0);A.equal(await txt('[data-cur=b]'),'');await hit('55');A.match(await c('55'),/was/);await t('text=Enlever les couleurs');A.equal(await n('.g .m4'),0);await t('#undo');A.match(await c('AQs'),/m4/);A.match((await sim()).r.BB[1],/AQs:4/);
await act('Check');await act('Miser');await shot(2);await p.fill('#bet','3,25');await t('[data-a=own]');A.match(await txt('.story h3'),/pot 6,5/);A.match(await txt('.log'),/BB check, Toi mise 3,25 \(50 % du pot\)/);await act('Relancer');await p.fill('#bet','2');await t('[data-a=own]');A.match(await txt('#toast'),/au-dessus de 3,25/);await p.fill('#bet','10');await p.press('#bet','Enter');await act('Call');A.match(await txt('.log'),/pot 26,5/);
await t('[data-v="2c"]');await t('.board [data-v="3"]');A(await p.isDisabled('[data-a=card][data-v="As"]'));await t('[data-a=card][data-v="3c"]');A.deepEqual((await sim()).board,['As','Kd','7h','3c']);
// turn : couleurs reprises, mains foldées au flop estompées
A.match(await c('AQs'),/m4/);A.match(await c('55'),/gone/);A.match(await c('22'),/gone/);
await act('Check');await act('Check');await t('[data-v="9d"]');A.match(await txt('.say'),/À BB/);A.match(await txt('.log'),/Turn/);
// défaire : la carte river, puis le check
await hit('TT');A.match(await c('TT'),/was/);await t('[data-a=simback]');A.equal((await sim()).board.length,4);A.equal((await sim()).r.BB[3],undefined);A.match(await c('TT'),/on/);await t('[data-a=simback]');A.match(await txt('.say'),/À toi/);await act('Check');await t('[data-v="9d"]');await shot(3);
// rechargement : le coup est gardé
await p.reload();await t('nav >> text=Simulateur');A.match(await txt('.pot'),/26,5/);A.match(await c('22'),/gone/);
await act('Check');await act('All-in');await act('Fold');A.match(await txt('.say'),/Tu remportes 26,5 bb/);
await t('nav >> text=Ranges');await t('.item');await t('text=Réviser cette range');A.equal(await txt('#swapmode'),'Par bottom');await t('text=Quitter');await t('nav >> text=Simulateur');
await t('text=Nouveau coup');A.equal((await sim()).on,true);await t('[data-a=redeal]');A.equal((await sim()).acts.length,0);
// trois joueurs, chacun sa range
await t('.chips >> text=BB');await t('.tbl >> text=CO');await t('.tbl >> text=BU');await p.fill('#h-stack','20');await p.fill('#h-ante','0');await t('text=Commencer le coup');A.match(await txt('.pot'),/1,5$/);A.match(await txt('.say'),/À CO/);await act('All-in');await t('.whose >> text=BU');await p.tap('.g [data-h="99"]');A.equal((await sim()).r.BU[0],'AA KK QQ JJ TT 99');await t('.whose >> text=CO');A.equal(await n('.g .on'),0);await act('Call');await act('Fold');A.match(await txt('.say'),/Flop/);
// Draw : complète la rue sans toucher aux cartes déjà choisies, puis turn et river une à une
await t('[data-v="As"]');await p.screenshot({path:O+'/sim6.png'});await fits('draw');await t('.draw');let B=(await sim()).board;A.equal(B.length,3);A.equal(B[0],'As');await t('.board [data-v="1"]');await t('.draw');const B2=(await sim()).board;A.equal(B2.length,3);A.notEqual(B2[1],B[1]);A.equal(B2[2],B[2]);
await t('.draw');A.equal((await sim()).board.length,4);await t('.draw');B=(await sim()).board;A.equal(new Set(B).size,5);A.equal(await n('.draw'),0);A.match(await txt('.say'),/Abattage, pot de 41,5 bb/);
await p.setViewportSize({width:360,height:640});await fits('360');await p.evaluate(()=>{const b=document.createElement('button');b.textContent='Amis';document.querySelector('nav .in').append(b)});await fits('six onglets');await p.screenshot({path:O+'/sim4.png'});
console.log('sim OK',errs);await b.close();if(errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)})
