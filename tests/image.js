// Dessine des tables de styles variés, les importe par l'interface et compare à la vérité
const {chromium,devices}=require('playwright'),A=require('assert'),fs=require('fs'),O=process.env.OUT;
const lib=new Function(fs.readFileSync(__dirname+'/../logic.js','utf8')+';return{HANDS,parseActs,toSel}')();
const T1='22+, A2s+, K4s+, Q8s+, J8s+, T8s+, 97s+, 87s, 76s, 65s, A8o+, KTo+, QTo+, JTo',T2='3-bet = TT+, ATs+, A5s-A4s, KJs+, QJs, AJo+, KQo / Call = 99-22, A9s-A6s, A3s-A2s, KTs-K2s, QTs-Q4s, J7s+, T7s+, 96s+, 86s+, 75s+, 64s+, 53s+, 43s, ATo-A3o, KJo-K9o, Q9o+, J9o+, T9o, 98o';
const st={
 solveur:{t:T2,bg:'#16181d',col:['#d9423f','#3fa35b'],fold:()=>'#3d6fa8',ink:'#fff',cell:'border:1px solid #101216;',w:46,h:40,ui:1,mix:['A5o','K9s','Q9o']},
 clair:{t:T1,bg:'#fff',col:['#f4c430'],fold:h=>h.length<3?'#d5d5d5':h[2]==='s'?'#f2f2f2':'#e6e6e6',ink:'#222',cell:'border:1px solid #999;',w:34,h:34},
 espace:{t:T1,bg:'#0f172a',col:['#22c55e'],fold:()=>'#1e293b',ink:'#e2e8f0',cell:'margin:2px;border-radius:5px;',w:42,h:42,ui:1},
 sansbord:{t:T1,bg:'#fafafa',col:['#e8743b'],fold:()=>'#dfe3ea',ink:'#111',cell:'',w:40,h:40,ui:1},
 jpeg:{t:T2,bg:'#222',col:['#c0392b','#27ae60'],fold:()=>'#ecf0f1',ink:'#111',cell:'border:1px solid #444;',w:27,h:27,jpg:1,ui:1},
 serre:{t:T1,bg:'#fff',col:['#8e44ad'],fold:()=>'#fff',ink:'#333',cell:'border:1px solid #bbb;',w:38,h:38,crop:1},
};
(async()=>{const b=await chromium.launch(),errs=[],bad=[];
await Promise.all(Object.entries(st).map(async([n,s])=>{
  const truth=lib.toSel(lib.parseActs(s.t).acts.map(a=>a.h)),mix=s.mix||[];
  const cells=lib.HANDS.map(h=>{const k=truth[h],c=mix.includes(h)?`linear-gradient(90deg,${s.col[1]} 55%,${s.fold(h)} 55%)`:k===undefined?s.fold(h):s.col[k];return`<div style="box-sizing:border-box;width:${s.w}px;height:${s.h}px;background:${c};${s.cell}display:grid;place-items:center">${h}</div>`}).join('');
  const g=`<div id="g" style="display:grid;grid-template-columns:repeat(13,max-content);width:max-content;color:${s.ink};font:600 ${s.w*.33}px Arial">${cells}</div>`;
  const d=await b.newPage({viewport:{width:900,height:900},deviceScaleFactor:s.jpg?1:1.5});
  await d.setContent(`<body style="margin:0;background:${s.bg};color:#888;font:16px Arial">${s.ui?'<div style="padding:14px;background:#4567;border-bottom:2px solid #789"><b>UTG</b> 100bb <button>Raise 2.5</button> <button>Call</button> <button>Fold</button></div>':''}<div style="display:flex;gap:24px;padding:${s.crop?0:18}px">${g}${s.ui?'<div style="width:190px"><p>Stratégie</p><div style="height:22px;background:#c33;width:60%"></div><div style="height:22px;background:#3a5"></div><p>Fréquences et combos affichés ici</p></div>':''}</div>${s.ui?'<p>Texte sous la grille 45,3 %</p>':''}`);
  const f=`${O}/i-${n}.${s.jpg?'jpg':'png'}`,o={path:f,...(s.jpg?{type:'jpeg',quality:55}:{})};s.crop?await d.locator('#g').screenshot(o):await d.screenshot(o);
  const p=await b.newPage({...devices['Pixel 7']});p.on('pageerror',e=>errs.push(n+' '+e.message));
  await p.goto('http://localhost:8124/docs/');await p.tap('text=Importer mes ranges');const t=Date.now();await p.setInputFiles('#photo',f);
  await p.waitForFunction(()=>/Vérifie la table|Lire l’image/.test(document.querySelector('h1').textContent),null,{timeout:20000});
  const title=await p.textContent('h1'),got=await p.evaluate(()=>Object.fromEntries([...document.querySelectorAll('.g button')].map(b=>[b.dataset.h,/a(\d)/.exec(b.className)?.[1]])));
  const wrong=lib.HANDS.filter(h=>(mix.includes(h)?1:truth[h])!=(got[h]===undefined?undefined:+got[h]));
  const chk=await p.locator('.g .chk').count();console.log(n,title,'| erreurs',wrong.length,'| à vérifier',chk,'|',Date.now()-t,'ms');
  if(wrong.length)bad.push(n+' '+wrong.slice(0,12));if(chk!==mix.length)bad.push(n+' chk '+chk);
  await p.screenshot({path:`${O}/r-${n}.png`});
  if(n==='solveur'&&!wrong.length){
    // corriger une case, régler les couleurs, bouger un coin, enregistrer
    await p.tap('.g [data-h="K9s"]');A.equal(await p.locator('.g .chk').count(),2);await p.fill('#f-name','Depuis image');
    await p.tap('text=Corriger la lecture');await p.screenshot({path:`${O}/r-regler.png`,fullPage:true});
    const x=await p.locator('[data-k=b]').boundingBox();await p.mouse.move(x.x+24,x.y+24);await p.mouse.down();await p.mouse.move(x.x+26,x.y+25);await p.mouse.up();
    const i=await p.evaluate(()=>[...document.querySelectorAll('.hue select')].findIndex(s=>s.selectedOptions[0].textContent==='Call'));await p.selectOption('#hue-'+i,'-1');
    await p.tap('text=Continuer vers la table');A.equal(await p.inputValue('#f-name'),'Depuis image');A.equal(await p.locator('.g .a1').count(),0);A(await p.locator('.g .a0').count()===18);
    await p.tap('[data-a=store]');A.equal(await p.locator('.item').count(),1);
  }
}));
// images inutilisables : pas de plantage
const p=await b.newPage({...devices['Pixel 7']});p.on('pageerror',e=>errs.push(e.message));await p.goto('http://localhost:8124/docs/');await p.tap('text=Importer mes ranges');
fs.writeFileSync(O+'/faux.png','pas une image');await p.setInputFiles('#photo',O+'/faux.png');await p.waitForSelector('text=Image illisible');
await p.screenshot({path:O+'/vide.png'});await p.setInputFiles('#photo',O+'/vide.png');await p.waitForSelector('h1:has-text("Lire")',{timeout:20000});
console.log('echecs',bad,'erreurs JS',errs);await b.close();if(bad.length||errs.length)process.exit(1)})().catch(e=>{console.error(e);process.exit(1)});
