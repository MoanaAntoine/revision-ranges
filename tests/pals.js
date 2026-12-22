const {chromium,devices}=require('playwright'),A=require('assert');(async()=>{
const b=await chromium.launch(),D={},subs=[],errs=[];
// base commune simulée, avec les règles déclarées
const emit=()=>subs.forEach(f=>f().catch(()=>{}));
async function client(uid,level,seed){
  const c=await b.newContext({...devices['Pixel 7']}),p=await c.newPage();p.on('pageerror',e=>errs.push(uid+': '+e.message));
  await p.exposeFunction('__w',(path,d)=>{const ok=level!=='view'&&(path.startsWith('data/users/'+uid+'/')||path==='shared/'+uid);if(!ok)return false;if(d)D[path]=d;else delete D[path];setTimeout(emit,5);return true});
  await p.exposeFunction('__r',col=>Object.entries(D).filter(([k])=>k.startsWith(col+'/')&&!k.slice(col.length+1).includes('/')).map(([k,d])=>[k.slice(col.length+1),d]).filter(([k])=>col==='shared'||col==='data/users/'+uid));
  await p.addInitScript(uid=>{const L=[];window.__emit=async()=>{for(const[c,f]of L){const r=await __r(c);f({metadata:{fromCache:false},docs:r.map(([id,d])=>({id,data:()=>d}))})}};
    const doc=path=>{if(path.split('/').length%2)throw TypeError(path);const w=async d=>{if(!await __w(path,d))throw{code:'invalid_argument'}};return{set:w,delete:()=>w(null)}};
    window.claude={use:async n=>n==='db'?{doc,collection:c=>{if(!(c.split('/').length%2))throw TypeError(c);return{doc:i=>doc(c+'/'+i),onSnapshot(f){const e=[c,f];L.push(e);setTimeout(__emit,20);return()=>L.splice(L.indexOf(e),1)}}}}:n==='user'?{id:async()=>uid}:null}},uid);
  subs.push(()=>p.evaluate(()=>window.__emit()));
  await p.goto('http://localhost:8123/');await p.waitForSelector('nav button');return p}
const w=p=>p.waitForTimeout(150),shot=(p,n)=>p.screenshot({path:process.env.OUT+'/p'+n+'.png'}),tab=(p,t)=>p.tap('nav >> text='+t);
const me=await client('u1','admin'),ami=await client('u2','admin');
await me.tap('text=Charger 6');await w(me);await tab(me,'Amis');await me.fill('#nick','Toine');await me.locator('#nick').blur();await me.tap('text=Partager mes 6');await w(me);
A.equal(D['shared/u1'].ranges.length,6);A.equal(D['shared/u1'].name,'Toine');A(!/miss|ease|last|reps/.test(JSON.stringify(D['shared/u1'])));
await tab(ami,'Amis');A.match(await ami.textContent('#app'),/Toine/);await shot(ami,0);
await ami.tap('.item >> text=BB vs open BTN');await shot(ami,1);
await ami.tap('text=M’entraîner sans noter');await ami.tap('.g [data-h="22"]');await ami.tap('[data-a=check]');await ami.tap('text=Terminer');
await ami.tap('text=Ajouter à mes révisions');await w(ami);await tab(ami,'Amis');await ami.tap('text=Ajouter les 5 autres');await w(ami);
await tab(ami,'Réviser');A.equal(await ami.textContent('.big'),'5');
const before=JSON.stringify(Object.entries(D).filter(([k])=>k.startsWith('data/users/u1')));
await ami.tap('text=Commencer');await ami.tap('.g [data-h="22"]');await ami.tap('[data-a=check]');await ami.tap('.grades button:nth-child(4)');await w(ami);
// l'essai de l'ami ne change rien chez moi
A.equal(JSON.stringify(Object.entries(D).filter(([k])=>k.startsWith('data/users/u1'))),before);A(Object.keys(D).some(k=>k.startsWith('data/users/u2/d-')));
await tab(me,'Progrès');A.match(await me.textContent('.trio'),/0jour/);
const gname=await ami.textContent('.quiz h2').catch(()=>null);await ami.tap('text=Quitter');
// je modifie ma range : l'ami voit la mise à jour et garde sa progression
const nm=Object.values(D).find(r=>r.k==='range'&&r.from&&r.s.st==='review').name;
await tab(me,'Ranges');await me.tap('.item >> text='+nm);await me.tap('text=Modifier');A(await me.isChecked('#f-pub'));await me.fill('#a-h-0','AA');await me.fill('#f-name',nm+' v2');await shot(me,2);await me.tap('[data-a=store]');await w(me);
await tab(ami,'Ranges');await ami.tap('text=Modifiée');await shot(ami,3);await ami.tap('text=Prendre sa nouvelle version');await w(ami);
let c=Object.values(D).find(r=>r.k==='range'&&r.from&&r.name===nm+' v2');A.equal(c.s.st,'review');A.equal(c.s.reps,1);
// l'ami crée la sienne avec une injection dans le nom
await tab(ami,'Ranges');await ami.tap('text=Créer');await ami.tap('.g [data-h="TT"]');await ami.fill('#f-name','<img src=x onerror=alert(1)>');await ami.tap('text=Partager avec mes amis');await ami.tap('[data-a=store]');await w(ami);
await tab(me,'Amis');await w(me);A.equal(await me.locator('#app img').count(),0);A.match(await me.textContent('#app'),/Ami sans pseudo/);await shot(me,4);A.equal(D['shared/u2'].ranges.length,1);
// carte malformée ignorée ; retrait du partage
D['shared/x']={k:'share',name:{},ranges:[null,{id:'a',name:'z',acts:[{n:'',h:'zz'}]},{id:'b',name:'z',acts:[{n:'a',h:'AA'},{n:'b',h:'AA'}]}]};emit();await w(me);
await tab(me,'Ranges');await me.tap('.item >> text=Open UTG');await me.tap('text=Ne plus partager');await w(me);A.equal(D['shared/u1'].ranges.length,5);
await tab(ami,'Ranges');A.equal(await ami.locator('.item').count(),7);
// l'ami modifie une copie : elle devient la sienne
await ami.tap('.item >> text=Open CO');await ami.tap('text=Modifier');A.match(await ami.textContent('#app'),/vient de Toine/);await ami.tap('[data-a=store]');await w(ami);A(Object.entries(D).some(([k,r])=>k.startsWith('data/users/u2')&&r.name==='Open CO'&&!r.from));
// un simple lecteur : progression locale conservée
const v=await client('u3','view');await tab(v,'Amis');await v.tap('text=Tout ajouter');await v.waitForTimeout(400);await v.reload();await v.waitForSelector('nav button');await v.waitForTimeout(400);await tab(v,'Ranges');A.equal(await v.locator('.item').count(),5);
await v.setViewportSize({width:360,height:640});await tab(v,'Amis');A(await v.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
await tab(me,'Ranges');await me.tap('text=Importer, sauvegarder');await me.fill('#bulk','S | Pos | LJ = 99+ > HJ = 55+');await me.tap('[data-a=import]');await me.tap('.item >> text=Pos');await me.tap('text=Partager avec mes amis');await w(me);
await tab(ami,'Amis');await ami.tap('.item >> text=Pos');await ami.tap('text=Ajouter à mes révisions');await w(ami);const sq=Object.entries(D).find(([k,r])=>k.startsWith('data/users/u2')&&r.name==='Pos')[1];A.equal(sq.seq,true);A.equal(sq.acts.length,2);A.equal(await ami.locator('text=Prendre sa nouvelle').count(),0);
console.log('amis OK',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
