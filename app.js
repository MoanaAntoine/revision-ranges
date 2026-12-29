{
const $=s=>document.querySelector(s),app=$('#app'),nav=$('#nav');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const PACK=[['UTG','55+, A2s+, K9s+, QTs+, JTs, T9s, 98s, ATo+, KJo+'],['HJ','44+, A2s+, K7s+, Q9s+, J9s+, T9s, 98s, 87s, 76s, ATo+, KTo+, QJo'],['CO','22+, A2s+, K4s+, Q8s+, J8s+, T8s+, 97s+, 87s, 76s, 65s, A8o+, KTo+, QTo+, JTo'],['BTN','22+, A2s+, K2s+, Q3s+, J5s+, T6s+, 96s+, 85s+, 75s+, 64s+, 54s, A3o+, K8o+, Q9o+, J9o+, T9o'],['SB','22+, A2s+, K3s+, Q5s+, J7s+, T7s+, 97s+, 86s+, 75s+, 65s, 54s, A5o+, K9o+, QTo+, JTo']];
const DEMO=['Défense BB','BB vs open BTN','BTN ouvre à 2,5 bb, SB passe. Que fais-tu en BB ?','3-bet = TT+, ATs+, A5s-A4s, KJs+, QJs, AJo+, KQo / Call = 99-22, A9s-A6s, A3s-A2s, KTs-K2s, QTs-Q4s, J7s+, T7s+, 96s+, 86s+, 75s+, 64s+, 53s+, 43s, ATo-A3o, KJo-K9o, Q9o+, J9o+, T9o, 98o'];
const COL=['#2f6fe4','#14805a','#7a45c9','#a34f0a','#a3387f','#0f7488','#4b5a75','#6b6a00','#c81f33','#15803d','#ffd21f'],MISS='#5fd4ff',XTRA='#121826',NAMES=['3-bet','Call','4-bet','All-in'];
const GR=['','À revoir','Difficile','Bien','Facile'];

/* ---------- Stockage : base privée du compte, sinon ce navigateur ---------- */
let store={},pals=[],col=null,db=null,uid=null,mig=false,ready=false,S={view:'home',mode:'b'},undo=[],sure=null;
const KEY='ranges-v1',pend={},busy={};
const lsGet=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
const lsSet=()=>{try{localStorage.setItem(KEY,JSON.stringify(store))}catch{toast('Enregistrement impossible sur cet appareil')}};
// '@' = la fiche publique (mes ranges partagées), tout le reste est privé
const ref=id=>id==='@'?db.doc('shared/'+uid):col.doc(id),body=id=>id==='@'?myCard():store[id];
const put=(id,d)=>{store[id]=d;save(id)},del=id=>{delete store[id];save(id)};
function save(id){if(id!=='@'&&!col)return lsSet();pend[id]=1;if(!busy[id])flush(id)}
async function flush(id,n=0){
  busy[id]=1;delete pend[id];
  try{const d=body(id);await(d?ref(id).set(d):ref(id).delete());if(mig&&!Object.values(busy).filter(Boolean).slice(1).length&&!Object.keys(pend).length){mig=false;try{localStorage.removeItem(KEY)}catch{}}}
  catch(e){
    if(e?.code==='invalid_argument'){ // droit d'écriture refusé
      busy[id]=0;
      if(id==='@'){last='';return toast('Pour partager, demande au propriétaire de t’inviter comme éditeur')}
      if(col){col=null;mig=false;lsSet();toast('Progression enregistrée sur cet appareil seulement')}else lsSet();return;
    }
    if(n<4){await new Promise(r=>setTimeout(r,1000*2**n));return flush(id,n+1)}if(id==='@')last='';toast('Non enregistré : vérifie ta connexion');
  }
  busy[id]=0;if(pend[id])flush(id);
}
async function connect(){
  if(!window.claude?.use)return local();
  const slow=setTimeout(()=>{if(!ready&&$('#wait'))$('#wait').textContent='La connexion est lente, encore un instant…'},10000);
  try{
    const[d,user]=await Promise.all([claude.use('db'),claude.use('user')]),id=d&&user&&await user.id();
    db=d;uid=id||null;
    // Les ranges des amis arrivent à part et ne se mélangent jamais aux données privées
    try{db?.collection('shared').onSnapshot(q=>{pals=q.docs.map(x=>readCard(x.id,x.data())).filter(Boolean);calm()},()=>{});}catch{}
    if(!id)return local();
    const c=db.collection('data/users/'+id);
    const stop=c.onSnapshot(q=>{
      if(ready&&!col)return stop?.();
      if(q.metadata?.fromCache&&!ready)return;
      const seen={};
      q.docs.forEach(d=>{seen[d.id]=1;if(!pend[d.id]&&!busy[d.id])store[d.id]=d.data()});
      if(!q.metadata?.fromCache)for(const k in store)if(!seen[k]&&!pend[k]&&!busy[k])delete store[k];
      if(!ready){
        col=c;
        const old=lsGet(),miss=Object.keys(old).filter(k=>!store[k]);mig=!!miss.length;if(!mig)try{localStorage.removeItem(KEY)}catch{}miss.forEach(k=>put(k,old[k]));
        start();
      }else calm();
    },()=>{if(!ready&&$('#wait'))$('#wait').textContent='Tes ranges n’ont pas pu être chargées. Ferme puis rouvre la page.';else toast('Synchronisation interrompue : rouvre la page')});
  }catch{local()}finally{clearTimeout(slow)}
}
function local(){if(ready)return;store=lsGet();start()}
function start(){ready=true;if(S.id&&!rng(S.id))S={view:'home',mode:S.mode};draw()}
// Rafraîchit sans déranger une saisie
const calm=()=>{if(ready&&['home','lib','opens','pals','stats'].includes(S.view)&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName))draw()};
setInterval(()=>S.view==='home'&&calm(),30000);
let tt;function toast(m){$('#toast').textContent=m;clearTimeout(tt);tt=setTimeout(()=>$('#toast').textContent='',3500)}

/* ---------- Données ---------- */
const ranges=()=>Object.entries(store).filter(([,d])=>d.k==='range').map(([id,d])=>({id,...d,s:{...NEW,...d.s}}));
const hands=r=>r.h?r.h.split(' '):[];
// Les ranges d'avant le multi-actions n'ont que h : une seule action sans nom. h reste toujours l'union.
const acts=r=>r.acts?.length?(r.seq?sixMax(r.acts.map(a=>a.n)):r.acts.map(a=>a.n)).map((n,i)=>({n,h:hands(r.acts[i])})):[{n:'',h:hands(r)}];
const solution=r=>toSel(acts(r).map(a=>a.h));
const pack=A=>{const L=A.map(a=>({n:a.n||'',h:HANDS.filter(h=>new Set(a.h).has(h)).join(' ')})),u=new Set(A.flatMap(a=>[...a.h]));return{h:HANDS.filter(h=>u.has(h)).join(' '),acts:L.length>1||L[0]?.n?L:null}};
// Couleur d'une profondeur : fixe quelles que soient les tables présentes, fondue entre deux repères
const DEEP=[[200,'0b7fa0'],[100,'12b8b0'],[50,'1f9d3f'],[40,'2468d8'],[30,'7a3fd0'],[20,'d42638'],[15,'f07a12'],[10,'ffd21f'],[5,'fff3a0']].map(([d,c])=>[d,[0,2,4].map(i=>parseInt(c.slice(i,i+2),16))]);
const deepRgb=d=>{const v=Math.min(200,Math.max(5,parseFloat(d)||5)),i=Math.max(1,DEEP.findIndex(x=>x[0]<=v)),[a,p]=DEEP[i-1],[b,q]=DEEP[i],t=Math.log(a/v)/Math.log(a/b);return p.map((x,k)=>Math.round(x+(q[k]-x)*t))};
const deep=d=>'rgb('+deepRgb(d).join()+')',deepInk=d=>{const[r,g,b]=deepRgb(d);return.299*r+.587*g+.114*b>135?'#121826':'#fff'};
// TN : couleur de chaque action de la grille affichée ; vide = une couleur par position
let TN=[];
const tintOf=r=>{if(r.seq)return[];const A=r.acts?.length?r.acts:[{n:''}];return tints(A.map(a=>a.n||''),r.name,!!openPos({name:r.name||'',cat:r.cat||'',acts:A}))};
const tone=k=>COL[TN[k]??k],press=k=>`--c:${tone(k)}${TN[k]===10?';--t:#121826':''}`;
const dot=k=>`<i class="dot" style="background:${tone(k)}"></i>`;
// Part de mains jouées par la position k : ses mains et celles des positions d'avant
const upto=(A,k)=>pct(A.slice(0,k+1).reduce((n,a)=>n+count(a.h),0));
const detail=(A,seq)=>seq?A.map((a,k)=>`<span class="act">${dot(k)}<span><b>${esc(a.n)}</b> ${upto(A,k)} · ${k?'ajoute ':''}${notation(a.h)}</span></span>`).join(''):A.length<2?`${pct(count(A[0].h))} · ${notation(A[0].h)}`:A.map((a,k)=>`<span class="act">${dot(k)}<span><b>${esc(a.n)}</b> ${pct(count(a.h))} · ${notation(a.h)}</span></span>`).join('');
const day=k=>store['d-'+k]||{k:'day',n:0,ok:0,nw:0};
const perDay=()=>store.set?.perDay??5;
const q=()=>{const n=Date.now();return queue(ranges(),n,perDay()-day(dayKey(n)).nw)};
let seq=0;const add=(cat,name,ask,A,more)=>put('r-'+Date.now().toString(36)+(seq++).toString(36)+Math.random().toString(36).slice(2,6),{k:'range',cat,name,ask,...pack(A),t:Date.now()+seq,s:{...NEW},miss:{},...more});
const streak=()=>{const n=Date.now();let i=day(dayKey(n)).n?0:-1,c=0;while(day(dayKey(n,i)).n){c++;i--}return c};
const plural=(n,w)=>n+' '+w+(n>1?'s':'');
const when=r=>{const s=r.s,n=Date.now();if(s.st==='new')return'Nouvelle';if(s.due<=n)return'<span class="due">À réviser</span>';if(s.st!=='review')return'Dans '+Math.max(1,Math.round((s.due-n)/MIN))+' min';const d=Math.round((s.due-dayStart(n))/DAY);return d<=1?'Demain':'Dans '+d+' jours'};

/* ---------- Partage ---------- */
const nick=()=>store.set?.nick||'';
const myCard=()=>({k:'share',name:nick(),ranges:ranges().filter(r=>r.pub&&!r.from).sort((a,b)=>a.t-b.t).map(r=>({id:r.id,cat:r.cat,name:r.name,ask:r.ask||'',...(r.seq?{seq:true}:{}),acts:acts(r).map(a=>({n:a.n,h:notation(a.h)}))}))});
let last='';
const publish=()=>{if(!db||!uid)return toast('Le partage demande d’être connecté à ton compte Claude');const j=JSON.stringify(myCard());if(j.length>25e4)return toast('Trop de ranges partagées : retires-en quelques-unes');if(j===last)return;last=j;save('@');if(!nick())toast('Partagé. Choisis un pseudo dans Amis')};
// Fiche d'un ami : contenu écrit par quelqu'un d'autre, donc tout est contrôlé
function readCard(u,d){
  if(d?.k!=='share'||!Array.isArray(d.ranges))return null;
  const txt=(x,n)=>typeof x==='string'?x.slice(0,n):'';
  return{u,name:txt(d.name,20)||'Ami sans pseudo',list:d.ranges.flatMap(r=>{
    if(!r||typeof r.id!=='string'||!txt(r.name,1)||!Array.isArray(r.acts)||!r.acts.length||r.acts.length>MAX)return[];
    const A=r.acts.map(a=>({n:txt(a?.n,14),...parse(txt(a?.h,3000))})),n=A.reduce((x,a)=>x+a.set.size,0);
    if(A.some(a=>a.bad.length||!a.set.size)||new Set(A.flatMap(a=>[...a.set])).size!==n)return[];
    return[{u,rid:r.id,key:'u:'+u+'|'+r.id,cat:txt(r.cat,60)||'Sans groupe',name:txt(r.name,80),ask:txt(r.ask,300),seq:r.seq===true&&A.length>1,...pack(A.map(a=>({n:a.n,h:a.set})))}];
  })};
}
const friends=()=>pals.filter(p=>p.u!==uid&&p.list.length);
const pal=u=>pals.find(p=>p.u===u)?.name||'Un ami',de=u=>{const p=pals.find(p=>p.u===u);return p?'de '+p.name:'d’un ami'};
const theirs=(u,rid)=>pals.find(p=>p.u===u)?.list.find(r=>r.rid===rid);
const copyOf=r=>ranges().find(x=>x.from?.u===r.u&&x.from.id===r.rid);
const sig=r=>JSON.stringify([r.cat,r.name,r.ask||'',acts(r),!!r.seq]);
const newer=r=>{const t=r.from&&theirs(r.from.u,r.from.id);return t&&sig(t)!==sig(r)?t:null};
const take=r=>{if(!copyOf(r))add(r.cat,r.name,r.ask,acts(r),{seq:!!r.seq,from:{u:r.u,id:r.rid}})};
const rng=id=>store[id]||S.guest||null;
const guest=id=>id.startsWith('u:')?friends().flatMap(p=>p.list).find(r=>r.key===id):undefined;

/* ---------- Sauvegarde complète ---------- */
const solo=!window.claude?.use; // version installée, sans compte Claude
const backup=()=>JSON.stringify({app:'ranges',v:1,at:Date.now(),store});
const saved=()=>put('set',{...store.set,k:'set',bk:Date.now()});
// Fusionne sans rien perdre : pour une même range ou un même jour, on garde le plus avancé
function restore(text){
  let d;try{d=JSON.parse(text)}catch{}
  if(d?.app!=='ranges'||!d.store||typeof d.store!=='object')return null;
  const num=(x,v)=>Number.isFinite(x)?x:v,txt=(x,n)=>typeof x==='string'?x.slice(0,n):'',res={n:0,bad:0},known=new Set(HANDS);
  for(const[id,x]of Object.entries(d.store)){
    if(x?.k==='range'&&/^r-\w+$/.test(id)){
      const L=(x.acts?.length?x.acts:[{n:'',h:x.h}]).slice(0,MAX).map(a=>({n:txt(a?.n,14),h:txt(a?.h,900).split(' ').filter(h=>known.has(h))})),s=x.s||{};
      if(!txt(x.name,1)||L.some(a=>!a.h.length)||new Set(L.flatMap(a=>a.h)).size!==L.reduce((n,a)=>n+a.h.length,0)){res.bad++;continue}
      res.n++;
      if(store[id]&&(store[id].s?.reps||0)>num(s.reps,0))continue;
      put(id,{k:'range',cat:txt(x.cat,200)||'Sans groupe',name:txt(x.name,200),ask:txt(x.ask,1000),...pack(L),seq:x.seq===true&&L.length>1,t:num(x.t,Date.now()),
        s:{st:['new','learn','relearn','review'].includes(s.st)?s.st:'new',step:num(s.step,0),ivl:num(s.ivl,0),ease:num(s.ease,2.5),due:num(s.due,0),reps:num(s.reps,0),lapses:num(s.lapses,0)},
        miss:Object.fromEntries(Object.entries(x.miss||{}).filter(([h,n])=>known.has(h)&&Number.isFinite(n))),last:num(x.last,null),pub:x.pub===true,from:typeof x.from?.u==='string'&&typeof x.from.id==='string'?{u:x.from.u,id:x.from.id}:null});
    }else if(x?.k==='day'&&/^d-\d{4}-\d\d-\d\d$/.test(id)){if(num(x.n,0)>(store[id]?.n||0))put(id,{k:'day',n:num(x.n,0),ok:num(x.ok,0),nw:num(x.nw,0)})}
    else if(id==='set'){const o={k:'set'};if(Number.isFinite(x?.perDay))o.perDay=x.perDay;if(txt(x?.nick,20))o.nick=txt(x.nick,20);put('set',{...o,...store.set})}
  }
  return res;
}
const restored=x=>{if(!x)return toast('Ce n’est pas une sauvegarde de cette application');S.bulk='';to('home');toast(plural(x.n,'range')+' et ta progression restaurée'+(x.n>1?'s':'')+(x.bad?', '+x.bad+' illisible'+(x.bad>1?'s':''):''))};

/* ---------- App de bureau (version Claude) ---------- */
let desk=null,deskState='';
function icon(){
  const c=document.createElement('canvas'),x=c.getContext('2d'),on='00 01 02 03 04 11 12 13 22 10 20'.split(' ');c.width=c.height=256;
  x.fillStyle='#123f94';x.fillRect(0,0,256,256);
  for(let i=0;i<25;i++){const a=i/5|0,b=i%5;x.fillStyle=i===18?'#d3263a':on.includes(''+a+b)?'#fff':'#0d3178';x.fillRect(31+b*40,31+a*40,34,34)}
  return c.toDataURL('image/png');
}
async function desktop(){
  try{desk=await window.claude?.use?.('desktop');if(!desk)return;
    if(desk.app?.dock)desk.app.dock.setIcon(icon()).catch(()=>{});
    else{deskState=await desk.install.state();calm()}
  }catch{}
}
const deskBtn=()=>deskState==='available'?'<button class="alt" data-a="desk">Installer sur cet ordinateur</button>':deskState==='installed'&&desk.install.open?'<button class="alt" data-a="desk">Ouvrir l’app installée</button>':'';

/* ---------- Import d'une image ---------- */
let IMG=null; // image en cours, gardée hors de S car trop lourde
const px=(src,w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d',{willReadFrequently:true});x.imageSmoothingQuality='high';x.fillStyle='#fff';x.fillRect(0,0,w,h);x.drawImage(src,0,0,w,h);return c};
const data=c=>c.getContext('2d').getImageData(0,0,c.width,c.height);
// Trouve la grille dans un fichier → image prête à lire, ou message d'erreur
async function scan(f){
  let b;try{b=await createImageBitmap(f)}catch{return'Image illisible : essaie en PNG ou JPEG'}
  const k=Math.min(1,2200/Math.max(b.width,b.height)),c=px(b,Math.max(1,Math.round(b.width*k)),Math.max(1,Math.round(b.height*k)));b.close?.();
  if(Math.min(c.width,c.height)<120)return'Image trop petite pour être lue';
  const q=Math.min(1,1000/Math.max(c.width,c.height)),g=findGrid(data(q<1?px(c,Math.round(c.width*q),Math.round(c.height*q)):c));
  return{c,full:data(c),unsure:g.fit<.74,box:{x:g.x/q,y:g.y/q,w:g.w/q,h:g.h/q}};
}
const showImage=()=>{IMG.url??=IMG.c.toDataURL('image/jpeg',.85);to('img')};
async function openImage(f){
  toast('Lecture de l’image…');await new Promise(r=>setTimeout(r,60));
  const g=await scan(f);if(typeof g==='string')return toast(g);
  IMG=g;readBox();
  if(g.unsure){showImage();toast('Place les deux coins sur la grille')}else IMG.bad?showImage():fromImage();
}
/* Plusieurs images : on ne garde que le résultat de chacune, l'image elle-même est relue au besoin */
let batch=[],working=false;
const openFiles=L=>{if(L.length===1&&S.view!=='batch')return openImage(L[0]);if(!L.length)return;batch.push(...L.map(file=>({file,name:file.name})));to('batch')};
async function work(){
  if(working)return;working=true;
  for(let x;S.view==='batch'&&(x=batch.find(x=>!x.st&&!x.err));){
    await new Promise(r=>setTimeout(r,60));
    let g;try{g=await scan(x.file)}catch{g='Lecture impossible'}
    if(typeof g==='string')x.err=g;
    else{const was=IMG;IMG=g;readBox();const st=!g.unsure&&!g.bad&&prefill();if(st){x.st=st;x.auto=g.auto}else x.err='Grille à placer à la main';x.fix=!st;IMG=was}
    if(S.view==='batch')draw();
  }
  working=false;
}
// Rouvre l'image d'un élément de la liste pour corriger sa lecture
async function reopen(x,f){
  toast('Lecture de l’image…');const from=S;await new Promise(r=>setTimeout(r,60));const g=await scan(x.file);if(S!==from)return;if(typeof g==='string')return toast(g);
  IMG=g;if(x.box)IMG.box={...x.box};readBox();if(x.roles?.length===IMG.roles.length)IMG.roles=[...x.roles];IMG.q=x;IMG.auto=x.auto;IMG.f=f;showImage();
}
const sums=st=>st.f.acts.map((a,k)=>({n:a.n.trim(),h:owned(st.sel,k)}));
const twin=(x,i)=>{
  const key=st=>JSON.stringify([sums(st),!!st.f.seq]),n=x.st.f.name.trim().toLowerCase(),me=key(x.st);if(!n)return'';
  const L=[...batch.slice(0,i).filter(y=>y.st).map(y=>[y.st.f.name,key(y.st)]),...ranges().map(r=>[r.name,JSON.stringify([acts(r),!!r.seq])])].filter(([m])=>m.trim().toLowerCase()===n);
  return L.some(([,k])=>k===me)?'same':L.length?'name':'';
};
const canSave=(x,i)=>x.st&&x.st.f.name.trim()&&twin(x,i)!=='same';
// Relit les couleurs dans le cadre ; garde les choix de l'utilisateur si les couleurs n'ont pas changé
function readBox(keep){
  const R=readCells(IMG.full,IMG.box),G=guessRoles(R),old=IMG.R;
  if(keep&&old)R.pal.forEach((p,i)=>{const j=old.pal.findIndex(o=>far(o.l,p.l)<.05);if(j>=0&&IMG.roles[j]<MAX)G.roles[i]=IMG.roles[j]});
  IMG.R=R;IMG.roles=G.roles;IMG.names=G.names;IMG.seq=G.seq;IMG.bad=!G.roles.some(x=>x>=0);
}
// Table préremplie d'après l'image en cours, ou null si aucune couleur n'est jouée
function prefill(){
  const used=[...new Set(IMG.roles)].filter(x=>x>=0).sort(),map=IMG.roles.map(x=>used.indexOf(x));
  if(!used.length)return null;
  const{sel,doubt}=toRange(IMG.R,map),b=IMG.box,cut=document.createElement('canvas');
  cut.width=560;cut.height=Math.max(1,Math.round(560*b.h/b.w));cut.getContext('2d').drawImage(IMG.c,b.x,b.y,b.w,b.h,0,0,cut.width,cut.height);
  const A=used.map(k=>({n:used.length>1?IMG.names[k]||(IMG.seq?'Position ':'Action ')+(k+1):kindOf(IMG.names[k]||'')==='All-in'?'All-in':'',h:''}));A.forEach((a,k)=>a.h=notation(owned(sel,k)));
  const f={...(IMG.f||{name:'',ask:'',cat:'',pub:!!store.set?.pub})},seq=IMG.seq&&A.length>1;
  // Position et profondeur lues dans le bandeau : proposées tant que l'utilisateur n'a rien écrit lui-même
  let R={pos:'',bb:0,acts:[]};try{R=readBanner(IMG.full,b)}catch{}
  const nm=bannerName(R,seq),was=IMG.auto||{name:'',cat:''};if(!f.name||f.name===was.name)f.name=nm.name;if(!f.cat||f.cat===was.cat)f.cat=nm.cat;IMG.auto=nm;
  const got=[!seq&&R.pos&&'position '+R.pos,R.bb&&R.bb+' bb'].filter(Boolean),miss=[!seq&&!R.pos&&'la position',!R.bb&&'la profondeur'].filter(Boolean);
  const read=got.length?'Lu dans le bandeau : '+got.join(', ')+'.'+(miss.length?' Ajoute '+miss.join(' et ')+' dans le nom.':''):'';
  return{sel,act:0,mode:'m',chk:doubt,cut:cut.toDataURL('image/jpeg',.8),read,f:{...f,acts:A,seq}};
}
function fromImage(){
  const st=prefill();if(!st)return toast('Choisis au moins une couleur jouée');
  const x=IMG.q;if(x){x.box={...IMG.box};x.roles=[...IMG.roles];x.auto=IMG.auto}
  to('edit',{...st,q:x});
}
const frame=()=>{const b=IMG.box,p=(v,t)=>v/t*100+'%',{width:W,height:H}=IMG.c;
  const e=$('#frame');e.style.cssText=`left:${p(b.x,W)};top:${p(b.y,H)};width:${p(b.w,W)};height:${p(b.h,H)}`};
let grab=null;
const corner=(k,dx,dy)=>{const b=IMG.box,m=60;
  if(k==='a'){dx=Math.min(dx,b.w-m);dy=Math.min(dy,b.h-m);b.x+=dx;b.y+=dy;b.w-=dx;b.h-=dy}else{b.w=Math.max(m,b.w+dx);b.h=Math.max(m,b.h+dy)}frame()};
app.addEventListener('pointerdown',e=>{const k=e.target.dataset?.k;if(k){grab={k,id:e.pointerId,x:e.clientX,y:e.clientY};e.preventDefault()}});
addEventListener('pointermove',e=>{if(grab?.id!==e.pointerId)return;const z=IMG.c.width/$('#pic').clientWidth;corner(grab.k,(e.clientX-grab.x)*z,(e.clientY-grab.y)*z);grab.x=e.clientX;grab.y=e.clientY});
for(const t of['pointerup','pointercancel'])addEventListener(t,e=>{if(grab?.id===e.pointerId){grab=null;readBox(true);draw()}});
app.addEventListener('keydown',e=>{const k=e.target.dataset?.k,d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!k||!d)return;e.preventDefault();const z=IMG.c.width/400;corner(k,d[0]*z,d[1]*z);readBox(true);draw();$(`[data-k=${k}]`).focus()});
document.addEventListener('paste',e=>{const f=[...e.clipboardData?.files||[]].filter(f=>f.type.startsWith('image/'));if(f.length&&ready&&['io','lib','img','home','batch'].includes(S.view)){e.preventDefault();openFiles(f)}});

/* ---------- Grille ---------- */
const label=(A,k)=>k===undefined?'fold':A[k]?.n||'sélectionnée';
const cls=(h,k)=>(h[2]||'p')+(k===undefined?'':' on a'+k+(TN[k]===undefined?'':' t'+TN[k]))+(S.view==='edit'&&S.chk?.includes(h)?' chk':'')+(S.view!=='sim'?'':k?' m'+k:k===undefined&&S.was?.length?S.was.includes(h)?' was':' gone':'');
const grid=(sel,A,res,sol)=>{
  const why={};['extra','miss','swap'].forEach(x=>res?.[x]?.forEach(h=>why[h]=x));
  return`<div class="g${res?' ro':''}" role="group" aria-label="Grille des 169 mains">${HANDS.map((h,i)=>{
    const k=sel[h],w=why[h],sty=w==='swap'?` style="background:linear-gradient(135deg,${tone(k)} 50%,${tone(sol[h])} 50%)"`:w==='miss'&&A.length>1?` style="background:linear-gradient(${MISS} 74%,${tone(sol[h])} 74%)"`:'';
    const txt=w==='extra'?'en trop':w==='miss'?'oubliée, '+label(A,sol[h]):w==='swap'?label(A,k)+' au lieu de '+label(A,sol[h]):label(A,k);
    return`<button data-h="${h}" tabindex="${i?-1:0}" class="${w?(h[2]||'p')+' '+w:cls(h,k)}"${sty} aria-label="${h} ${esc(txt)}">${h}</button>`}).join('')}</div>`};
const mini=(L,T=[])=>`<svg viewBox="0 0 13 13" aria-hidden="true">${L.map((l,k)=>{const s=new Set(l);return`<path fill="${COL[T[k]??k]}" d="${HANDS.map((x,i)=>s.has(x)?`M${i%13} ${i/13|0}h1v1h-1z`:'').join('')}"/>`}).join('')}</svg>`;
const minis=r=>mini(acts(r).map(a=>a.h),tintOf(r));
const chkText=()=>S.chk?.length?'À vérifier, couleurs mélangées dans la case : '+S.chk.join(', ')+'.':'';
const isSeq=()=>S.view!=='sim'&&!!(S.view==='edit'?S.f.seq:rng(S.id)?.seq);
const curActs=()=>S.view==='sim'?TAGS:S.view==='edit'?S.f.acts:acts(rng(S.id));
const paint=(sel,pre)=>{const A=curActs();document.querySelectorAll('.g button').forEach(b=>{const h=b.dataset.h;b.className=cls(h,sel[h])+(h===pre?' pre':'');b.setAttribute('aria-label',h+' '+label(A,sel[h]))});read(sel,pre)};
const read=(sel,pre)=>{
  const e=$('#read'),A=curActs(),L=owned(sel,S.act);
  if(e&&S.view==='sim'){
    const D=hand().board,n=H=>H.reduce((a,h)=>a+left(h,D),0),all=owned(sel),tot=n(all),t=pre&&sel[pre]?' ('+TAGS[sel[pre]].n+')':'';
    e.textContent=(pre?pre+t+' · ':'')+(S.act?TAGS[S.act].n+' : '+(L.length?plural(n(L),'combo')+' · '+notation(L):'aucune main'):all.length?plural(tot,'combo')+' · '+pct(count(all))+' · '+notation(all):'range vide');
    const by=TAGS.map((_,k)=>n(owned(sel,k)));document.querySelectorAll('[data-n]').forEach(x=>x.textContent=(+x.dataset.n?by[x.dataset.n]:tot)||'');
    const sum=g=>by.reduce((a,x,k)=>a+(TAGS[k].g===g?x:0),0),v=sum('v'),b=sum('b'),z=tot-v-b,cur=TAGS[S.act],q=x=>x+' ('+Math.round(x/tot*100)+' %)';
    // Famille repliée : son total, et le pinceau en main s'il en fait partie
    document.querySelectorAll('[data-g]').forEach(x=>{const k=sum(x.dataset.g);x.textContent=k?plural(k,'combo'):''});
    document.querySelectorAll('[data-cur]').forEach(x=>x.innerHTML=cur.g===x.dataset.cur&&!fams[cur.g]?`<i class="m${S.act}"></i>${cur.n}`:'');
    $('#mix').innerHTML=v+b?`<div class="mix" aria-hidden="true"><i style="flex:${v};background:var(--val)"></i><i style="flex:${b};background:var(--blf)"></i><i style="flex:${z};background:#2f6fe4"></i></div><p>Value ${q(v)}, bluff ${q(b)}${z?', sans couleur '+q(z):''}</p>`:'';
  }
  else if(e)e.textContent=(pre?pre+' · ':'')+(isSeq()?A[S.act].n+' '+pct(count(HANDS.filter(h=>sel[h]<=S.act)))+' · '+(S.act?'ajoute ':'')+(notation(L)||'aucune main'):(A.length>1?A[S.act].n+' ':'')+pct(count(L))+' · '+(notation(L)||(A.length>1?'aucune main':'range vide')));
  const u=$('#undo');if(u)u.disabled=!undo.length;
};
const setSel=(s,keep)=>{if(!keep)undo.push(S.sel);if(S.chk){S.chk=S.chk.filter(h=>s[h]===S.sel[h]);if($('#chk'))$('#chk').textContent=chkText()}S.sel=s;paint(s);if(S.view==='edit'){S.f.acts.forEach((a,k)=>{a.h=notation(owned(s,k));$('#a-h-'+k).value=a.h});$('#bad').textContent=''}if(S.view==='sim')simKeep(s)};
let drag=null;
const cell=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest?.('.g button')?.dataset.h;
// Dans une range combinée, les positions déjà validées ne bougent plus
const locked=h=>S.view==='quiz'&&S.step!==undefined&&S.sel[h]<S.step;
const trial=(h,first)=>{
  if(h&&locked(h)){if(first)drag.val=true;return paint(drag.now,h)}
  if(S.view==='sim'){if(S.mode==='b')drag.now=h?tagBottom(S.sel,h,S.act):{...S.sel};else if(h){if(first)drag.val=tagOn(S.sel,h,S.act);drag.now=tagHand(drag.now,h,S.act,drag.val)}}
  else if(S.mode==='b')drag.now=h?tapBottom(S.sel,h,S.act):{...S.sel};
  else if(h){if(first)drag.val=drag.now[h]!==S.act;if(drag.val)drag.now[h]=S.act;else if(drag.now[h]===S.act)delete drag.now[h]}
  paint(drag.now,h);
};
// Renommer une action peut changer sa couleur
app.addEventListener('change',e=>{if(/^a-n-|^f-name$/.test(e.target.id)&&S.view==='edit'){TN=tintOf(S.f);paint(S.sel);const p=$('.pick');if(p&&S.f.acts.length>1)p.outerHTML=tools()}});
app.addEventListener('change',e=>{if(e.target.id==='t-one'){theme.one=e.target.value;e.target.blur();draw();return}if(e.target.id==='more-id'){book.r=e.target.value;book.h='';draw()}});
app.addEventListener('pointerdown',e=>{const b=e.target.closest('.g:not(.ro) button');if(!b||drag||e.button)return;drag={id:e.pointerId,now:{...S.sel},h:b.dataset.h};trial(drag.h,true)});
addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;const h=cell(e);if(h!==drag.h){drag.h=h;trial(h)}});
addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const s=drag.now,chg=!same(s,S.sel);const h0=drag.h;drag=null;chg?setSel(s):paint(S.sel);if(!chg&&S.view==='sim'&&S.act&&h0&&S.sel[h0]===undefined)toast(h0+' n’est pas dans la range : ajoute-la d’abord avec le pinceau bleu')});
addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId){drag=null;paint(S.sel)}});
app.addEventListener('keydown',e=>{
  const b=e.target.closest('.g button'),d={ArrowLeft:-1,ArrowRight:1,ArrowUp:-13,ArrowDown:13}[e.key];if(!b||!d)return;
  e.preventDefault();const n=document.querySelectorAll('.g button')[HANDS.indexOf(b.dataset.h)+d];if(n){b.tabIndex=-1;n.tabIndex=0;n.focus()}
});
const modeName=()=>S.mode==='b'?'Par bottom':'Par main';
const tools=()=>{const A=curActs();return A.length<2||S.view==='sim'?`<div class="seg"><button data-a="mode" data-v="b" aria-pressed="${S.mode==='b'}">Par bottom</button><button data-a="mode" data-v="m" aria-pressed="${S.mode==='m'}">Main par main</button></div>`
  :`<div class="pick"><div class="seg${A.length>4?' many':''}">${A.map((a,k)=>`<button data-a="act" data-v="${k}" style="${press(k)}" aria-pressed="${k===S.act}"${S.step!==undefined&&k!==S.act?' disabled':''}>${esc(a.n)||'Action '+(k+1)}</button>`).join('')}</div><button class="alt" id="swapmode" data-a="mode" aria-label="Changer le mode de saisie">${modeName()}</button></div>`};
const hint=()=>S.view==='sim'&&!S.act&&S.st&&S.mode==='m'?'Les mains gardées sont déjà cochées : touche ou glisse sur celles à folder, ou choisis une couleur pour les annoter.':S.view==='sim'&&S.act?(S.mode==='b'?'Touche la main la plus faible : celles de la range au-dessus prennent la couleur.':'Touche ou glisse pour colorier des mains de la range.')+' Retouche pour enlever la couleur.':(S.mode==='b'?'Touche la main la plus faible : tout se remplit au-dessus. Retouche-la pour effacer.':'Touche ou glisse pour ajouter ou retirer des mains une à une.')+(S.step!==undefined?(S.step?' Les positions précédentes sont déjà posées.':''):isSeq()?' Choisis la position, puis peins seulement les mains qu’elle ajoute aux précédentes.':S.view!=='sim'&&curActs().length>1?' Choisis l’action avant de peindre ; une main non peinte est un fold.':'');

/* ---------- Écrans ---------- */
// Dernière table consultée, gardée quand on change d'onglet
// m : '' = une profondeur, toutes les positions ; 'pos' = une position, toutes les profondeurs ; 'more' = autres ranges
let book={m:'',id:'',k:-1,h:'',p:'',d:'',r:''};
const isOpen=r=>r.seq||!['','SB','BB'].includes(openPos(r));
const shelf=()=>ranges().map(r=>({...r,cat:r.cat||'',acts:acts(r)}));
const libHead=()=>`<h1>Librairie</h1><div class="seg" role="group" aria-label="Que consulter">${[['','Une profondeur'],['pos','Une position'],['more','Autres ranges']].map(([v,t])=>`<button data-a="shelf" data-v="${v}" aria-pressed="${book.m===v}">${t}</button>`).join('')}</div>`;
const felt=x=>`<div class="felt"><div class="in" style="display:grid;gap:12px">${libHead()}${x}</div></div>`;
const markOn=g=>g.replace(`data-h="${book.h}"`,`data-h="${book.h}" data-on`);
const chips=(L,on,a,name)=>`<div class="chips" role="group" aria-label="${name}">${L.map(([v,t,d])=>`<button data-a="${a}" data-v="${esc(v)}"${d?` style="border-bottom:4px solid ${deep(d)}"`:''} aria-pressed="${v===on}">${esc(t)}</button>`).join('')}</div>`;
const list=L=>L.length<2?L.join(''):L.slice(0,-1).join(', ')+' et '+L.at(-1);
// Une position, toutes les profondeurs. Rien n'oblige ces ranges à s'emboîter : une main qui varie
// garde une case claire, avec une bande où chaque profondeur a toujours la même place
// Repères all-in des tables combinées, et détail raise / all-in d'une position
const markJam=(g,J)=>g.replace(/data-h="(\w+)" (data-on )?tabindex="(-?\d)" class="/g,(m,h)=>J.has(h)?m+'ai ':m);
const jamText=(by,h,name,at,unit='')=>{const J=by.filter(p=>jam(p).includes(h));return!J.length?'':J.length===by.length?' Toujours all-in.':' All-in'+at+list(J.map(name))+unit+', raise ailleurs.'};
const share=(p,c)=>{const n=count(p.h),j=count(jam(p));return j?`linear-gradient(90deg,${c} ${(n-j)/n*100}%,#121826 0 calc(${(n-j)/n*100}% + 2px),${COL[10]} 0)`:c};
const actList=p=>!p.h.length?'<p>Aucune main</p>':p.acts.length===1&&p.acts[0].n==='Raise'?`<p>${notation(p.h)}</p>`:p.acts.map((a,i)=>`<p class="act">${dot(i)}<span><b>${esc(a.n)} ${pct(count(a.h))} :</b> ${notation(a.h)}</span></p>`).join('');
const turned=(p,q)=>{const J=jam(p).filter(h=>q.h.includes(h)&&!jam(q).includes(h)),R=jam(q).filter(h=>p.h.includes(h)&&!jam(p).includes(h));return(J.length?`<p><b>Passent all-in :</b> ${notation(J)}</p>`:'')+(R.length?`<p><b>Repassent en raise :</b> ${notation(R)}</p>`:'')};
function byDepth(T){
  const E=T.filter(e=>e.d),P=[...new Map(E.flatMap(e=>e.pos).sort((a,b)=>a.at-b.at).map(p=>[p.n,p])).keys()],lost=T.length-E.length;
  const hint=lost?'<p>Les tables sans profondeur dans leur nom ne sont pas comptées ici.</p>':'';
  if(!P.length)return felt('<p>Choisis une position et compare ses opens selon la profondeur. Il te faut au moins une range d’ouverture avec sa profondeur dans le nom, par exemple « Opens 75 bb ».</p><button class="go" data-a="io">Importer une image</button>')+(hint?`<div class="in sec">${hint}</div>`:'');
  const p=P.includes(book.p)?book.p:P[0],D=E.filter(e=>e.pos.some(x=>x.n===p)).map(e=>({key:e.key,d:e.d,label:e.label,c:deep(e.d),h:e.pos.find(x=>x.n===p).h,acts:e.pos.find(x=>x.n===p).acts}));
  const k=D.findIndex(x=>x.key===book.d),n=D.length,every=HANDS.filter(h=>D.every(x=>x.h.includes(h))),h=book.h,by=D.filter(x=>x.h.includes(h)),no=D.filter(x=>!x.h.includes(h)),dl=L=>list(L.map(x=>x.d))+' bb';
  const shove=new Set(k<0?D.flatMap(jam):[]),own=k<0?{}:toSel(D[k].acts.map(a=>a.h));TN=k>=0?tints(D[k].acts.map(a=>a.n)):[6];
  const cells=HANDS.map((x,i)=>{
    const on=D.filter(y=>y.h.includes(x)),all=on.length===n,part=k<0&&on.length&&!all;
    const band=part?` style="background:linear-gradient(90deg,${D.map((y,j)=>`${y.h.includes(x)?y.c:'#fff'} ${j*100/n}% ${(j+1)*100/n}%`).join(',')}) bottom/100% 34% no-repeat,#fff"`:'';
    const say=k>=0?own[x]===undefined?'fold':D[k].acts[own[x]].n:all?'toutes les profondeurs':on.length?dl(on):'fold';
    return`<button data-h="${x}" tabindex="${i?-1:0}" class="${cls(x,k<0?all?0:undefined:own[x])}${part?' band':''}${shove.has(x)?' ai':''}"${band} aria-label="${x} ${say}">${x}</button>`}).join('');
  const say=!h?'Touche une main pour voir à quelles profondeurs elle s’ouvre.':h+' : '+(!by.length?'fold':'ouverte')+(!by.length||!no.length?n>1?' à toutes les profondeurs':' à '+D[0].label:' à '+dl(by)+', fold à '+dl(no))+'.'+(by.length?jamText(by,h,x=>x.d,' à ',' bb'):'');
  const q=k>0?D[k-1]:null,more=q?D[k].h.filter(x=>!q.h.includes(x)):[],less=q?q.h.filter(x=>!D[k].h.includes(x)):[];
  return felt(`${chips(P.map(x=>[x,x]),p,'bpos','Position')}
  <div class="pick"><div class="seg${n>4?' many':''}" role="group" aria-label="Profondeur"><button data-a="bdepth" data-v="" style="--c:#fff" class="every" aria-pressed="${k<0}">Toutes</button>${D.map((x,i)=>`<button data-a="bdepth" data-v="${esc(x.key)}" style="--c:${x.c};--t:${deepInk(x.d)}" aria-pressed="${i===k}">${esc(x.label)}</button>`).join('')}</div></div>
  <div style="margin-inline:-12px">${markOn(`<div class="g ro" role="group" aria-label="Grille des 169 mains">${cells}</div>`)}</div><p class="read" role="status" style="min-height:0">${esc(say)}</p>`)+`
  <div class="in sec">${n<2?`<p>${esc(p)} n’a qu’une profondeur pour l’instant. Ajoute une table à une autre profondeur pour comparer.</p>`:k<0?`<p>En gris : ouverte à toutes les profondeurs. Bande de couleur en bas de la case : ouverte seulement à ces profondeurs, dans l’ordre des boutons.${shove.size?' Pointillé autour de la case : all-in à au moins une profondeur.':''}</p>`:''}${hint}
  <h2>${k<0?esc(p)+' selon la profondeur':esc(p)+' ouvre '+pct(count(D[k].h))+' à '+esc(D[k].label)}</h2>
  ${k<0?D.map(x=>`<button class="share" data-a="bdepth" data-v="${esc(x.key)}"><b>${esc(x.label)}</b><span><u style="width:${count(x.h)/13.26}%;background:${share(x,x.c)}"></u></span><b>${pct(count(x.h))}</b></button>`).join('')+(n>1?`<p><b>À toutes les profondeurs (${pct(count(every))}) :</b> ${notation(every)||'aucune main'}</p>`:''):`${actList(D[k])}${q?`<p><b>En plus de ${esc(q.label)} :</b> ${notation(more)||'rien'}</p><p><b>En moins :</b> ${notation(less)||'rien'}</p>${turned(D[k],q)}`:''}<button class="alt" data-a="shelfat" data-v="${esc(D[k].key+'|'+p)}">Toutes les positions à ${esc(D[k].label)}</button>`}</div>`;
}
// Défenses, 3-bets, SB… : tout ce qui n'est pas dans les tables d'ouverture
function others(M){
  if(!M.length)return felt('<p>Tes ranges qui ne sont pas des opens (défense, 3-bet, SB…) se consultent ici. Tu n’en as pas encore.</p><button class="go" data-a="io">Importer une image</button>');
  const r=M.find(x=>x.id===book.r)||M[0],L=r.acts;TN=tintOf(r);const sel=toSel(L.map(a=>a.h)),h=book.h,k=sel[h],C=[...new Set(M.map(x=>x.cat))].sort();
  return felt(`<label>Range<select id="more-id">${C.map(c=>`<optgroup label="${esc(c||'Sans groupe')}">${M.filter(x=>x.cat===c).map(x=>`<option value="${esc(x.id)}"${x===r?' selected':''}>${esc(x.name)}</option>`).join('')}</optgroup>`).join('')}</select></label>${r.ask?`<p>${esc(r.ask)}</p>`:''}
  <div style="margin-inline:-12px">${markOn(grid(sel,L,{}))}</div><p class="read" role="status" style="min-height:0">${!h?'Touche une main pour voir son action.':h+' : '+(k===undefined?'hors de la range':esc(L[k].n||'dans la range'))+'.'}</p>`)+`
  <div class="in sec"><h2>${esc(r.name)}</h2><p>${detail(L)}</p><div class="row"><button class="alt" data-a="train" data-v="${esc(r.id)}">M’entraîner sans noter</button><button class="alt" data-a="open" data-v="${esc(r.id)}">Voir la fiche</button></div></div>`;
}
// Révision choisie : t = all, pos (une position), deep (une profondeur), one (une range ou un groupe). pick vide = toutes
let theme={t:'all',p:'',d:'',one:'',pick:new Set()},run=null;
const themed=all=>{
  const E=openBook(shelf()),byId=new Map(all.map(r=>[r.id,r])),T=theme,get=L=>[...new Set(L)].map(i=>byId.get(i)).filter(Boolean),on=k=>!T.pick.size||T.pick.has(k);
  if(T.t==='pos'){
    const S=E.flatMap(e=>e.pos.filter(p=>!p.seq).map(p=>({...p,e}))),P=[...new Map([...S].sort((a,b)=>a.at-b.at).map(p=>[p.n,1])).keys()],p=P.includes(T.p)?T.p:P[0],D=S.filter(x=>x.n===p);
    const L=D.filter(x=>on(x.e.key));return{P,p,opts:D.map(x=>[x.e.key,x.e.label,x.e.d]),L:get(L.map(x=>x.id)),label:p+(L.length===D.length?', toutes profondeurs':' à '+list(L.map(x=>x.e.label)))};
  }
  if(T.t==='deep'){
    const e=E.find(x=>x.key===T.d)||E[0];if(!e)return{L:[]};
    const L=e.pos.filter(p=>on(p.n));return{E,e,opts:e.pos.map(p=>[p.n,p.n]),L:get(L.map(p=>p.id)),label:e.label+(L.length===e.pos.length?', toutes positions':' : '+list(L.map(p=>p.n)))};
  }
  if(T.t==='one'){
    const C=[...new Set(all.map(r=>r.cat))].sort(),v=T.one||all[0]?.id,g=v?.startsWith('g:')&&C.includes(v.slice(2)),x=g?null:byId.get(v)||all[0];
    return{C,v:g?v:x?.id,L:g?all.filter(r=>r.cat===v.slice(2)):x?[x]:[],label:g?v.slice(2):x?.name};
  }
  return{L:all,label:'Toutes mes ranges'};
};
const wrapChips=(L,a,name)=>`<div class="chips wrap" role="group" aria-label="${name}"><button data-a="${a}" data-v="" aria-pressed="${!theme.pick.size}">Toutes</button>${L.map(([v,t,d])=>`<button data-a="${a}" data-v="${esc(v)}"${d?` style="border-bottom:4px solid ${deep(d)}"`:''} aria-pressed="${theme.pick.has(v)}">${esc(t)}</button>`).join('')}</div>`;
const chooser=all=>{
  const H=themed(all),n=H.L.length,now=Date.now(),due=H.L.filter(r=>r.s.st!=='new'&&r.s.due<=now).length,fresh=H.L.filter(r=>r.s.st==='new').length,left=run?run.todo.filter(i=>store[i]).length:0;
  const body=theme.t==='pos'?H.p?chips(H.P.map(x=>[x,x]),H.p,'tpos','Position')+'<p>À quelles profondeurs ? Choisis-en une ou plusieurs.</p>'+wrapChips(H.opts,'tpick','Profondeurs'):'<p>Il te faut au moins une range d’ouverture avec sa position dans le nom, par exemple « Open CO 75 bb ».</p>'
    :theme.t==='deep'?H.e?chips(H.E.map(x=>[x.key,x.label,x.d]),H.e.key,'tdeep','Profondeur')+'<p>Pour quelles positions ? Choisis-en une ou plusieurs.</p>'+wrapChips(H.opts,'tpick','Positions'):'<p>Il te faut au moins une range d’ouverture avec sa profondeur dans le nom, par exemple « Open CO 75 bb ».</p>'
    :theme.t==='one'?`<label>Range ou groupe<select id="t-one">${H.C.map(c=>{const G=all.filter(r=>r.cat===c);return`<optgroup label="${esc(c)}">${G.length>1?`<option value="${esc('g:'+c)}"${H.v==='g:'+c?' selected':''}>Tout le groupe ${esc(c)} (${G.length})</option>`:''}${G.map(r=>`<option value="${esc(r.id)}"${H.v===r.id?' selected':''}>${esc(r.name)}</option>`).join('')}</optgroup>`}).join('')}</select></label>`
    :'<p>Toutes tes ranges enregistrées, à la suite.</p>';
  return`<h2>Choisir ma révision</h2>${left?`<button class="alt" data-a="resume">Reprendre : ${esc(run.label)} (reste ${left})</button>`:''}<div class="seg many4" role="group" aria-label="Thème">${[['all','Tout'],['pos','Position'],['deep','Profondeur'],['one','Une range']].map(([v,t])=>`<button data-a="theme" data-v="${v}" aria-pressed="${theme.t===v}">${t}</button>`).join('')}</div>${body}
  ${n?`<p id="t-sum">${plural(n,'range')}${due?', '+due+' à réviser':''}${fresh?', '+plural(fresh,'nouvelle'):''}</p><button class="alt" data-a="run">${n>1?'Réviser ces '+n+' ranges':'Réviser cette range'}</button>`:''}`;
};
const runNext=()=>{run.todo=run.todo.filter(i=>store[i]);run.todo.length?ask(run.todo[0],false,true):to('fin')};
const startRun=(L,label)=>{run={label,todo:runOrder(L,Date.now()),log:[]};runNext()};
/* Simulateur : le coup en cours est gardé dans 'sim', privé comme le reste */
const hand=()=>({k:'sim',on:false,me:'CO',vs:[],stack:100,ante:1,acts:[],board:[],r:{},...store.sim});
const setHand=x=>put('sim',{...hand(),...x});
// Familles de couleurs dépliées, fermées au départ
const fams={v:false,b:false};
const simKeep=s=>setHand({r:keepRange(hand(),S.who,S.st,s)});
const SUIT={s:'♠',h:'♥',d:'♦',c:'♣'},SNAME={s:'pique',h:'cœur',d:'carreau',c:'trèfle'},RNAME={A:'As',K:'Roi',Q:'Dame',J:'Valet',T:'10'};
const cname=c=>(RNAME[c[0]]||c[0])+' de '+SNAME[c[1]];
const card=(c,i,on,can)=>`<button class="card${c?' s-'+c[1]:''}${on?' cur':''}" data-a="slot" data-v="${i}"${can?'':' disabled'} aria-label="${['Flop 1','Flop 2','Flop 3','Turn','River'][i]} : ${c?cname(c):'vide'}">${c?`${c[0]}<i>${SUIT[c[1]]}</i>`:''}</button>`;
// Ma place est toujours en bas, les autres suivent dans le sens du jeu
const table=(H,P)=>{const at=SEAT.indexOf(H.me);
  return`<div class="tbl${P?'':' set'}"><div class="oval"></div>${P?`<p class="pot">Pot<b>${bb(P.pot)}</b></p>`:''}${SEAT.map((p,j)=>{
    const k=(j-at+6)%6,me=p===H.me,vs=H.vs.includes(p),out=P&&(me||vs)&&!P.live.has(p),m=P&&P.put[p];
    return`<button class="seat k${k}${me?' me':vs?' vs':''}${out?' out':''}${P?.turn===p?' now':''}" data-a="seat" data-v="${p}"${me||P&&!vs?' disabled':''} aria-pressed="${me||vs}" aria-label="${p}${me?', toi':vs?', adversaire':''}${out?', couché':''}${m?', '+bb(m)+' bb':''}">${p}${m?`<small>${bb(m)}</small>`:''}${p==='BU'?'<u>D</u>':''}</button>`}).join('')}</div>`};
const picker=(H,i)=>`<div class="deck52" role="group" aria-label="Choisir une carte">${['s','h','d','c'].flatMap(s=>[...R].map(r=>{const c=r+s;return`<button class="s-${s}" data-a="card" data-v="${c}"${H.board.includes(c)&&H.board[i]!==c?' disabled':''} aria-label="${cname(c)}">${r}<i>${SUIT[s]}</i></button>`})).join('')}</div>`;
const drawBtn='<button class="draw" data-a="draw" aria-label="Draw : tirer au hasard">Draw</button>';
const simActs=(H,P)=>{
  if(S.slot!==undefined)return`<div class="ask"><p>Remplacer : ${cname(H.board[S.slot])}</p>${drawBtn}</div>${picker(H,S.slot)}<button class="alt" data-a="slot" data-v="">Garder cette carte</button>`;
  if(P.end)return`<p class="say">${P.end==='win'?(P.win===H.me?'Tu remportes':P.win+' remporte')+' '+bb(P.pot)+' bb':'Abattage, pot de '+bb(P.pot)+' bb'}</p>`;
  if(P.need){const n=P.need-H.board.length;return`<div class="ask"><p class="say">${STREET[P.s+1]} : ${n>1?'choisis '+n+' cartes':'choisis '+(P.need===3?'la dernière carte':'la carte')}</p>${drawBtn}</div>${picker(H,H.board.length)}`}
  const p=P.turn,me=p===H.me,bet=P.bet>0;
  const head=`<p class="say">${me?'À toi':'À '+p} de parler <small>${bb(P.rem(p))} bb derrière</small></p>`;
  if(S.bet)return head+`<div class="acts">${sizes(P).map(([l,v])=>`<button data-a="play" data-v="r${v}">${l||bb(v)}${l?`<small>${bb(v)}</small>`:''}</button>`).join('')}</div><div class="acts own"><input id="bet" inputmode="decimal" autocomplete="off" placeholder="Total en bb" aria-label="Total misé, en bb"><button data-a="own">Valider</button><button class="ghost" data-a="sizing">Retour</button></div>`;
  return head+`<div class="acts">${P.call?`<button data-a="play" data-v="f">Fold</button><button data-a="play" data-v="c">${!P.s&&!P.rise?'Limp':'Call'}<small>${bb(P.call)}</small></button>`:'<button data-a="play" data-v="c">Check</button>'}${P.cap>P.bet?`<button data-a="sizing">${bet?P.s||P.rise?'Relancer':'Ouvrir':'Miser'}</button><button data-a="play" data-v="r${P.cap}">All-in<small>${bb(P.cap)}</small></button>`:''}</div>`;
};
const V={
sim(){
  const H=hand();
  if(!H.on){S.sel=undefined;return`<div class="felt"><div class="in" style="display:grid;gap:14px"><h1>Simulateur</h1><p>Déroule un coup et dessine la range de ton adversaire, rue après rue.</p><h2>Ta position</h2>${chips(SEAT.map(p=>[p,p]),H.me,'seatme','Ta position')}<h2>Tes adversaires dans le coup</h2><p>Touche leur place sur la table.</p>${table(H)}
  <div class="two"><label>Tapis effectif, en bb<input id="h-stack" inputmode="decimal" autocomplete="off" value="${bb(H.stack)}"></label><label>Total des antes, en bb<input id="h-ante" inputmode="decimal" autocomplete="off" value="${bb(H.ante)}"></label></div>
  <button class="go" data-a="deal"${H.vs.length?'':' disabled'}>Commencer le coup</button></div></div>`}
  const P=playHand(H),n=H.board.length;
  if(!H.vs.includes(S.who))S.who=H.vs[0];
  // Nouvelle rue : les mains gardées sont déjà cochées, une touche en folde une seule. S.pref = réglage des autres écrans
  if(S.top!==P.s){S.top=P.s;S.st=P.s;undo=[];S.pref??=S.mode;S.mode=P.s?'m':S.pref;S.act=0}
  S.st=Math.min(S.st,P.s);S.act??=0;S.sel=selAt(H,S.who,S.st);S.was=S.st?rangeAt(H,S.who,S.st-1):[];
  const line=s=>P.log[s].map(a=>`<b>${a.p===H.me?'Toi':a.p}</b> ${a.t}`).join(', '),more=[1,2,3].filter(s=>P.log[s].length),all=ranges().sort((a,b)=>a.cat.localeCompare(b.cat)||a.t-b.t);
  return`<div class="felt sim"><div class="in"><div class="top"><button data-a="simback">Défaire l’action</button><button data-a="redeal">Nouveau coup</button></div>
  <div class="scene">${table(H,P)}<div class="story"><h3>Préflop${P.pots[0]!==undefined?`<em>pot ${bb(P.pots[0])}</em>`:''}</h3><div>${P.log[0].map(a=>`<p><b>${a.p===H.me?'Toi':a.p}</b> ${a.t}</p>`).join('')||'<p>Blindes et antes : '+bb(1.5+H.ante)+'</p>'}</div><h3>Postflop</h3><div class="board">${[0,1,2,3,4].map(i=>card(H.board[i],i,S.slot===i||S.slot===undefined&&P.need&&i===n,i<n)).join('')}</div></div></div>
  ${more.length?`<div class="log">${P.log.slice(0,P.s+1).map((L,s)=>!s||!L.length&&P.pots[s]===undefined?'':`<p><b class="nm">${STREET[s]}</b><span>${L.length?line(s):'pas de mise'}</span><em>${P.pots[s]!==undefined?'pot '+bb(P.pots[s]):''}</em></p>`).join('')}</div>`:''}
  <div class="turn">${simActs(H,P)}</div>
  <div class="whose"><h2>Range de ${H.vs.length>1?'':esc(S.who)}</h2>${H.vs.length>1?`<div class="seg">${H.vs.map(p=>`<button data-a="who" data-v="${p}" aria-pressed="${p===S.who}">${p}</button>`).join('')}</div>`:''}</div>
  <div class="seg many4" role="group" aria-label="Rue de la range">${STREET.map((t,s)=>`<button data-a="street" data-v="${s}" aria-pressed="${s===S.st}"${s>P.s?' disabled':''}>${t}</button>`).join('')}</div>
  <div style="margin-inline:-12px">${grid(S.sel,TAGS)}</div><div id="read" class="read"></div><div id="mix"></div>
  <div class="brushes" role="group" aria-label="Pinceau">${[['','Range'],['v','Value'],['b','Bluff']].map(([g,t])=>`${g?`<h3><button class="fam" data-a="fam" data-v="${g}" aria-expanded="${!!fams[g]}" aria-controls="fam-${g}">${t}<b class="arr" aria-hidden="true"></b><span data-cur="${g}"></span><small data-g="${g}"></small></button></h3>`:''}<div id="fam-${g}"${g&&!fams[g]?' hidden':''}>${TAGS.map((x,k)=>x.g===g?`<button data-a="act" data-v="${k}" aria-pressed="${k===S.act}"><i class="m${k}"></i>${x.n||(S.st?'Folder ou remettre':'Range')}<small data-n="${k}"></small></button>`:'').join('')}</div>`).join('')}</div>
  ${tools()}<p id="hint">${hint()}</p>
  <div class="row"><button class="alt" id="undo" data-a="undo">Défaire le dessin</button><button class="alt" data-a="untag">Enlever les couleurs</button><button class="alt" data-a="clear">Tout effacer</button></div>
  ${S.st?`<p>La range part de celle ${S.st===1?'du préflop':S.st===2?'du flop':'de la turn'}, couleurs comprises. En pointillé : les mains que tu foldes sur cette rue. Estompées : celles déjà foldées avant.</p>`:''}
  ${all.length?`<label>Partir d’une de tes ranges<select id="h-from"><option value="">Choisir…</option>${[...new Set(all.map(r=>r.cat))].map(c=>`<optgroup label="${esc(c)}">${all.filter(r=>r.cat===c).map(r=>{const A=acts(r);return(r.seq||A.length<2?'':`<option value="${esc(r.id)}|">${esc(r.name)}, tout</option>`)+A.map((a,k)=>`<option value="${esc(r.id)}|${k}">${esc(r.name)}${A.length>1?', '+esc(a.n):''}</option>`).join('')}).join('')}</optgroup>`).join('')}</select></label>`:''}</div></div>`},
// Fin d'une révision choisie
fin(){
  const L=run.log.filter(x=>store[x.id]),avg=L.length?Math.floor(L.reduce((a,x)=>a+x.score,0)/L.length):0,low=L.filter(x=>x.score<90);
  return`<div class="felt"><div class="in" style="display:grid;gap:14px"><p>${esc(run.label)}</p><h1>Révision terminée</h1><div class="big">${avg} %</div><p>Score moyen au premier essai, sur ${plural(L.length,'range')}.</p>${low.length?`<button class="go" data-a="redo">Refaire ${low.length>1?'les '+low.length+' ranges':'la range'} sous 90 %</button>`:''}<button class="alt" data-a="done">Terminer</button></div></div>
  <div class="in sec"><div>${L.map(x=>{const r=rng(x.id);return`<button class="item" data-a="open" data-v="${esc(x.id)}">${minis(r)}<span><b>${esc(r.name)}</b><em>${esc(r.cat)}</em></span><em>${x.score<90?`<span class="due">${x.score} %</span>`:x.score+' %'}</em></button>`}).join('')}</div></div>`},
home(){
  const all=ranges(),Q=q(),n=Q.all.length,st=streak(),d=day(dayKey(Date.now()));
  if(!all.length)return`<div class="felt"><div class="in" style="display:grid;gap:18px"><h1>Révision de ranges</h1><p>Une situation, une grille vierge : tu reconstruis la range, l’app corrige et choisit quand te la reposer.</p><div class="bleed" style="width:min(100%,300px)" aria-hidden="true">${mini(parseActs(DEMO[3]).acts.map(a=>a.h),[8,9]).replace('<svg','<svg style="display:block;background:#fff"')}</div><button class="go" data-a="pack">Charger 6 ranges 6-max pour essayer</button><div class="row"><button class="alt" data-a="new">Créer une range</button><button class="alt" data-a="io">Importer mes ranges</button></div><p>5 opens et une défense de BB (3-bet, call), 100 bb. Ces ranges sont simplifiées et indicatives : remplace-les par les tiennes.</p></div></div>`;
  const next=all.filter(r=>r.s.st!=='new'&&r.s.due>Date.now()).sort((a,b)=>a.s.due-b.s.due)[0];
  return`<div class="felt"><div class="in" style="display:grid;gap:18px"><h1>${n?'À réviser maintenant':'C’est tout pour aujourd’hui'}</h1>
  ${n?`<div class="big">${n}</div><div class="trio"><p><b>${Q.rev.length}</b>révision${Q.rev.length>1?'s':''}</p><p><b>${Q.learn.length+Q.ahead.length}</b>en cours</p><p><b>${Q.fresh.length}</b>nouvelle${Q.fresh.length>1?'s':''}</p></div><button class="go" data-a="go">Commencer</button>`:`<p>${next?'Prochaine range : '+esc(next.name)+', '+when(next).toLowerCase()+'.':'Ajoute des ranges pour continuer.'}</p><button class="alt" data-a="rand">M’entraîner sur une range au hasard</button>`}${chooser(all)}</div></div>
  <div class="in sec"><div class="trio"><p><b>${st}</b>jour${st>1?'s':''} d’affilée</p><p><b>${d.n}</b>réponse${d.n>1?'s':''} ce jour</p><p><b>${all.length}</b>range${all.length>1?'s':''}</p></div>
  ${deskBtn()}${solo&&Date.now()-(store.set?.bk||Math.min(...all.map(r=>r.t)))>14*DAY?'<button class="alt" data-a="io">Pense à sauvegarder ta progression</button>':''}<h2>7 prochains jours</h2>${bars([...Array(7)].map((_,i)=>[i?dl(i):'Auj.',i?all.filter(r=>r.s.st==='review'&&r.s.due>=dayStart(Date.now(),i)&&r.s.due<dayStart(Date.now(),i+1)).length:n]))}</div>`},
quiz(){
  const r=rng(S.id);TN=tintOf(r);const D=S.deck,res=S.res,L=acts(r),k=S.step,seq=k!==undefined,full=solution(r),sol=seq?Object.fromEntries(Object.entries(full).filter(([,v])=>v<=k)):full,multi=L.length>1&&!seq,end=!seq||k===L.length-1,tot=S.tot||res,s={...NEW,...r.s},now=Date.now();
  const top=`<div class="top" style="margin-bottom:-14px"><button data-a="quit">Quitter</button><span>${S.free?'Entraînement libre':S.run?'Reste '+run.todo.length:plural(q().all.length,'range')+' à faire'}</span></div><div><p style="font-size:14px">${esc(r.cat)}</p><h2>${esc(r.name)}</h2>${res?`<h1 tabindex="-1" id="verdict" style="margin-top:6px">${D?esc(D.L[D.k].n)+' : ':seq?esc(L[k].n)+' : ':''}${res.exact?seq||D?'exact':'Range exacte':(seq||D?'':res.score>=90?'Presque : ':'À retravailler : ')+res.score+' %'}</h1>`:D?`<p><b>${D.k?'Et '+esc(D.L[D.k].n)+' ? Pars de la range de '+esc(D.L[D.k-1].n)+' : ajoute, retire, change d’action.':'Commence par '+esc(D.L[0].n)+'.'}</b></p>`:seq?`<p><b>${k?'Et '+esc(L[k].n)+' ? Ajoute ses mains à celles de '+esc(L[k-1].n)+'.':'Commence par '+esc(L[0].n)+'.'}</b></p>`:r.ask?`<p>${esc(r.ask)}</p>`:''}</div>`;
  if(!res)return`<div class="felt" style="padding:0"><div class="in quiz">${top}${tools()}<div style="margin-inline:-12px;width:auto">${grid(S.sel,L)}</div><div id="read" class="read"></div><p id="hint" style="font-size:15px">${hint()}</p><div class="foot row" style="flex-wrap:nowrap"><button class="alt" id="undo" data-a="undo">Annuler</button><button class="alt" data-a="clear">Vider</button><button class="go" style="width:auto" data-a="check">Valider</button></div></div></div>`;
  const li=(c,t,h)=>h.length?`<div><i style="background:${c}"></i><p><b>${t}</b> (${count(h)} combos) : ${notation(h)}</p></div>`:'';
  const mix=L.flatMap((a,x)=>L.map((b,y)=>li(`linear-gradient(135deg,${tone(x)} 50%,${tone(y)} 50%)`,`${esc(a.n)} au lieu de ${esc(b.n)}`,res.swap.filter(h=>S.sel[h]===x&&sol[h]===y)))).join('');
  const lost=L.map((a,k)=>li(MISS,multi?'Oubliées en '+esc(a.n):'Oubliées',res.miss.filter(h=>sol[h]===k))).join('');
  return`<div class="felt" style="padding:0"><div class="in quiz">${top}<div style="margin-inline:-12px;width:auto">${S.sol?grid(sol,L,{}):grid(S.sel,L,res,sol)}</div>${seq&&end?`<p><b>Toute la table : ${tot.score} %</b> · ${S.log.map((x,i)=>esc(L[i].n)+' '+x.score+' %').join(', ')}</p>`:''}${D&&D.k===D.L.length-1?`<p><b>Toute la table : ${deckScore(D.log)} %</b> · ${D.log.map((x,i)=>esc(D.L[i].n)+' '+x.score+' %').join(', ')}</p>`:''}${res.exact?'':`<div class="seg"><button data-a="see" data-v="" aria-pressed="${!S.sol}">Mes erreurs</button><button data-a="see" data-v="1" aria-pressed="${!!S.sol}">Solution</button></div>`}
  <div class="fix">${mix}${lost}${li(XTRA,multi?'En trop (fold)':'En trop',res.extra)}${(seq?[L[k]]:L).map((a,j)=>`<div><i style="background:${tone(seq?k:j)}"></i><p><b>${seq?esc(a.n)+(k?' ajoute':''):'Solution'}${multi?' '+esc(a.n):''}</b> (${pct(count(a.h))}) : ${notation(a.h)||'aucune main'}</p></div>`).join('')}</div>
  <div class="foot">${D&&D.k<D.L.length-1?`<button class="go" data-a="dstep">Continuer avec ${esc(D.L[D.k+1].n)}</button>`:!end?`<button class="go" data-a="step">Continuer avec ${esc(L[k+1].n)}</button>`:S.free?`<div class="row"><button class="alt" data-a="${D?'deck':'again'}" data-v="${D?esc(D.key):''}">Recommencer</button><button class="go" style="width:auto" data-a="quit">Terminer</button></div>`:`<p>${early(s,now)?'En avance : seul « À revoir » change la date prévue.':'Revoir cette range dans :'}</p><div class="grades">${[1,2,3,4].map(g=>`<button data-a="grade" data-v="${g}" class="${g===tot.grade?'sug':''}">${GR[g]}<span>${early(s,now)&&g>1?'date gardée':delay(schedule(s,g,now),now)}</span></button>`).join('')}</div>`}</div></div></div>`},
lib(){
  const f=(S.find||'').toLowerCase(),cats={};
  ranges().filter(r=>(r.cat+' '+r.name+' '+r.ask).toLowerCase().includes(f)).sort((a,b)=>a.t-b.t).forEach(r=>(cats[r.cat]??=[]).push(r));
  return`<div class="felt"><div class="in" style="display:grid;gap:14px"><h1>Mes ranges</h1><div class="row"><button class="alt" data-a="new">Créer</button><button class="alt" data-a="io">Importer, sauvegarder</button></div></div></div><div class="in sec"><input id="find" type="search" placeholder="Rechercher" aria-label="Rechercher une range" value="${esc(S.find)}">
  ${Object.entries(cats).map(([c,L])=>`<section><h2 style="padding-bottom:10px">${esc(c)}</h2>${L.map(r=>`<button class="item" data-a="open" data-v="${esc(r.id)}">${minis(r)}<span><b>${esc(r.name)}</b><em>${r.acts?.length?acts(r).map((a,k,A)=>esc(a.n)+' '+(r.seq?upto(A,k):pct(count(a.h)))).join(', '):pct(count(hands(r)))}${r.last!=null?' · dernier score '+Number(r.last)+' %':''}${r.from?' · '+esc(de(r.from.u)):r.pub?' · partagée':''}</em></span><em>${newer(r)?'<span class="due">Modifiée</span>':when(r)}</em></button>`).join('')}</section>`).join('')||`<p>${f?'Aucune range ne correspond.':'Aucune range pour l’instant.'}</p>`}</div>`},
show(){
  const r=rng(S.id);TN=tintOf(r);const g=S.guest,up=!g&&newer(r),got=g&&copyOf(g),m=Object.entries(r.miss||{}).sort((a,b)=>b[1]-a[1]).slice(0,8);
  return`<div class="felt"><div class="in" style="display:grid;gap:10px"><div class="top" style="margin-top:-12px"><button data-a="tab" data-v="${g?'pals':'lib'}">Retour</button>${g?'':'<button data-a="edit">Modifier</button>'}</div><p>${esc(r.cat)}${g||r.from?' · '+esc(de(g?g.u:r.from.u)):''}</p><h1>${esc(r.name)}</h1>${r.ask?`<p>${esc(r.ask)}</p>`:''}<div style="margin-inline:-12px">${grid(solution(r),acts(r),{})}</div><div class="read">${detail(acts(r),r.seq)}</div>${g?(got?'<p>Déjà dans tes révisions.</p>':'<button class="go" data-a="take">Ajouter à mes révisions</button>')+'<button class="alt" data-a="free">M’entraîner sans noter</button>':(up?`<p>${esc(pal(r.from.u))} a modifié cette range.</p><button class="go" data-a="update">Prendre sa nouvelle version</button>`:'')+`<button class="${up?'alt':'go'}" data-a="solo">Réviser cette range</button><button class="alt" data-a="free">M’entraîner sans noter</button>`+(r.from||solo?'':`<button class="alt" data-a="pub">${r.pub?'Ne plus partager':'Partager avec mes amis'}</button>`)}</div></div>
  ${g?'':`<div class="in sec"><p>Prochaine révision : ${when({s:{...NEW,...r.s}})}. ${plural(r.s?.reps||0,'réponse')}, ${plural(r.s?.lapses||0,'oubli')}.</p>${m.length?`<h3>Mains les plus ratées</h3><p>${m.map(([h,n])=>esc(h)+' ('+Number(n)+')').join(', ')}</p>`:''}</div>`}`},
edit(){
  const f=S.f;TN=tintOf(f);const cats=[...new Set(ranges().map(r=>r.cat))];
  return`<div class="felt"><div class="in" style="display:grid;gap:12px"><div class="top" style="margin-top:-12px"><button data-a="back">Annuler</button><button id="undo" data-a="undo">Défaire</button></div><h1>${S.id?'Modifier la range':S.cut?'Vérifie la table':'Nouvelle range'}</h1>${S.read?`<p id="read-in">${esc(S.read)}${f.name?` <b>${esc(f.name)}</b>`:''}</p>`:''}<div style="margin-inline:-12px">${grid(S.sel,f.acts)}</div><div id="read" class="read"></div>${tools()}${S.cut?`<p id="chk" class="chktxt">${chkText()}</p>`:''}<p id="hint">${hint()}</p></div></div>
  <div class="in sec">${S.cut?`<h2>Ton image</h2><img class="cut" src="${esc(S.cut)}" alt="Grille lue dans ton image">${IMG||S.q?'<button class="alt" data-a="reimg">Corriger la lecture de l’image</button>':''}`:''}${f.acts.length===1&&!f.seq?`<label>Action<select id="a-n-0">${[...new Set(['','Raise','Call','All-in',f.acts[0].n])].map(n=>`<option value="${esc(n)}"${n===f.acts[0].n?' selected':''}>${n?esc(n):'Non précisée'}</option>`).join('')}</select></label>`:''}${f.acts.map((a,k)=>`<div class="actrow">${f.acts.length>1?`<div class="row" style="flex-wrap:nowrap;align-items:end"><label><span>${dot(k)} ${f.seq?'Position':'Action'} ${k+1}</span><input id="a-n-${k}" maxlength="14" value="${esc(a.n)}"></label><button class="alt" style="flex:none" data-a="rmact" data-v="${k}">Retirer</button></div>`:''}<label>${f.acts.length>1?`<small>${f.seq&&k?'Mains ajoutées aux positions précédentes (tu peux coller sa range entière)':'Ses mains'}</small>`:'Notation <small>Dessine sur la grille ou colle le texte de ton solveur : 22+, A9s+, A5s-A2s, KQo</small>'}<textarea id="a-h-${k}" spellcheck="false" autocapitalize="off">${esc(a.h)}</textarea></label></div>`).join('')}${f.acts.length<MAX?(f.seq?'':`<button class="alt" data-a="addact">Ajouter une action${f.acts.length<2?' (3-bet, call…)':''}</button>`)+(f.seq||f.acts.length<2?`<button class="alt" data-a="addact" data-v="seq">Ajouter une position${f.seq?'':' (LJ, puis HJ, CO…)'}</button>`:''):''}${f.acts.length>1?`<label class="tick"><input type="checkbox" id="f-seq"${f.seq?' checked':''}> Exercice position par position</label>`:''}<p id="bad" class="err" role="status"></p>
  <label>Nom${f.seq?' <small>Avec la profondeur, par exemple : Opens 75 bb</small>':''}<input id="f-name" value="${esc(f.name)}" placeholder="BB call vs BTN 2,5x"></label><label>Situation posée en question <small>Facultatif</small><input id="f-ask" value="${esc(f.ask)}" placeholder="BTN ouvre 2,5 bb, tu es en BB. Que calls-tu ?"></label><label>Groupe<input id="f-cat" list="cats" value="${esc(f.cat)}" placeholder="Défense BB"></label><datalist id="cats">${cats.map(c=>`<option value="${esc(c)}">`).join('')}</datalist>
  ${S.id&&store[S.id].from?`<p>Cette range vient ${esc(de(store[S.id].from.u))}. Si tu la modifies, elle devient la tienne et ne suivra plus ses changements.</p>`:''}${solo?'':`<label class="tick"><input type="checkbox" id="f-pub"${f.pub?' checked':''}> Partager avec mes amis</label>`}
  <button class="go" data-a="store">${S.q?'Valider cette range':'Enregistrer'}</button>${S.id?`<div class="row"><button class="alt" data-a="reset">Remettre à zéro</button><button class="alt err" data-a="del">Supprimer</button></div>`:''}</div>`},
img(){
  const{pal}=IMG.R,m=toRange(IMG.R,IMG.roles).sel,n=Math.max(1,...IMG.roles.map(x=>x+1));
  return`<div class="felt"><div class="in" style="display:grid;gap:14px"><div class="top" style="margin-top:-12px"><button data-a="${IMG.q?'batch':'io'}">Retour</button></div><h1>Lire l’image</h1><p>Place les deux poignées sur les coins de la grille, bord de AA et bord de 22.</p><div id="pic"><img src="${IMG.url}" alt="Ton image" draggable="false"><div id="frame"><i data-k="a" tabindex="0" role="button" aria-label="Coin haut gauche, flèches pour déplacer"></i><i data-k="b" tabindex="0" role="button" aria-label="Coin bas droit, flèches pour déplacer"></i></div></div></div></div>
  <div class="in sec"><h2>Que veut dire chaque couleur ?</h2>${pal.map((p,i)=>`<label class="hue"><i style="background:rgb(${p.rgb.join()})"></i><span>${plural(p.c,'main')}</span><select id="hue-${i}">${[-1,0,1,2,3,4,5,6,7].filter(k=>k<=n).map(k=>`<option value="${k}"${IMG.roles[i]===k?' selected':''}>${k<0?'Fold':esc(IMG.names[k]||(IMG.seq?'Position ':'Action ')+(k+1))}</option>`).join('')}</select></label>`).join('')}
  <h2>Résultat</h2><div style="width:min(100%,260px);margin:auto" id="res">${mini(COL.map((_,k)=>owned(m,k)),IMG.seq?[]:tints(IMG.names,'',true))}</div><button class="go" data-a="useimg">Continuer vers la table</button>${IMG.q?'':'<label class="pickfile">Choisir une autre image<input type="file" id="photo" accept="image/*"></label>'}</div>`},
batch(){
  const left=batch.filter(x=>!x.st&&!x.err).length,n=batch.length,good=batch.filter(canSave).length,todo=batch.filter(x=>x.err||x.st&&!x.st.f.name.trim()).length;
  const row=(x,i)=>{
    const st=x.st,t=st&&twin(x,i),nm=st?st.f.name.trim():'',warn=x.err||(st&&(!nm?'Nom à compléter':t==='same'?'Déjà enregistrée, ignorée':t==='name'?'Nom déjà utilisé':st.chk.length?plural(st.chk.length,'main')+' à vérifier':''));
    const tap=st||x.fix,body=`${st?mini(st.f.acts.map((_,k)=>owned(st.sel,k)),tintOf(st.f)):'<svg viewBox="0 0 13 13" aria-hidden="true"></svg>'}<span><b>${esc(nm||x.name)}</b><em>${st?pct(count(Object.keys(st.sel)))+(st.f.cat?' · '+esc(st.f.cat):''):x.err?'':'En attente de lecture…'}</em></span><em>${warn?`<span class="due">${esc(warn)}</span>`:x.ok?'Vérifiée':st?'Lue':''}</em>`;
    return`<div class="bat">${tap?`<button class="item" data-a="bopen" data-v="${i}">${body}</button>`:`<div class="item">${body}</div>`}<button class="bx" data-a="bdrop" data-v="${i}" aria-label="Retirer ${esc(nm||x.name)}">×</button></div>`};
  return`<div class="felt"><div class="in" style="display:grid;gap:12px"><div class="top" style="margin-top:-12px"><button data-a="io">Retour</button></div><h1>Vérifie tes ranges</h1><p role="status">${left?`Lecture de l’image ${n-left+1} sur ${n}…`:'Touche une range pour la vérifier ou la modifier. Rien n’est enregistré avant ton accord.'}</p></div></div>
  <div class="in sec"><div>${batch.map(row).join('')}</div>${!left&&todo?`<p>${todo>1?todo+' images restent à compléter : touche-les, ou retire-les.':'Une image reste à compléter : touche-la, ou retire-la.'}</p>`:''}
  ${left?'':`${good?`<button class="go" data-a="bsave">Enregistrer ${plural(good,'range')}</button>`:''}<label class="pickfile">Ajouter des images<input type="file" id="photo" accept="image/*" multiple></label><button class="alt" data-a="bquit">Abandonner cet import</button>`}</div>`},
io(){return`<div class="felt"><div class="in"><div class="top" style="margin-top:-12px"><button data-a="tab" data-v="lib">Retour</button></div><h1>Importer, sauvegarder</h1></div></div><div class="in sec"><h2>Depuis des images</h2><p>Des captures d’écran de tes tables de ranges : l’app les préremplit, tu vérifies et tu enregistres. Les images restent sur ton appareil.</p>${batch.length?`<button class="alt" data-a="batch">Reprendre l’import en cours (${plural(batch.length,'image')})</button>`:''}<label class="pickfile main">Choisir une ou plusieurs images<input type="file" id="photo" accept="image/*" multiple></label><h2>Sauvegarde complète</h2><p>Tes ranges et toute ta progression.${solo?' Elles n’existent que sur cet appareil : garde une copie ailleurs, par exemple dans ton Drive.':''}</p>${solo?'<button class="alt" data-a="file">Enregistrer un fichier</button>':''}<button class="alt" data-a="full">Copier la sauvegarde complète</button><label class="pickfile">Restaurer un fichier<input type="file" id="restore" accept=".json,.txt,application/json,text/plain"></label><p><small>Pour restaurer une sauvegarde copiée, colle-la dans le champ ci-dessous. Restaurer n’efface rien : l’app garde la version la plus avancée de chaque range.</small></p>
  <h2>Importer du texte</h2><label>Une range par ligne <small>Groupe | Nom | Notation, avec une situation facultative à la fin. Plusieurs actions : 3-bet = QQ+, AK / Call = JJ-22. Positions successives : LJ = 55+ &gt; HJ = 22+</small><textarea id="bulk" rows="9" spellcheck="false" placeholder="Défense BB | 3-bet vs BTN | TT+, AJs+, A5s-A4s, AQo+ | BTN ouvre 2,5 bb. Que 3-bettes-tu ?">${esc(S.bulk)}</textarea></label><p id="bad" class="err" role="status"></p><button class="go" data-a="import">Importer</button><button class="alt" data-a="demo">Ajouter l’exemple BB vs BTN (3-bet, call)</button><button class="alt" data-a="copy">Copier mes ranges en texte</button><p><small>Cette copie sert à envoyer tes ranges à quelqu’un. Elle ne contient pas ta progression.</small></p></div>`},
opens(){
  const A=shelf(),T=openBook(A);
  if(!A.length)return`<div class="felt"><div class="in" style="display:grid;gap:14px"><h1>Librairie</h1><p>Consulte ici tes ranges sans être noté : les opens par profondeur ou par position, et toutes les autres. Tu n’en as pas encore.</p><button class="go" data-a="io">Importer une image</button><button class="alt" data-a="newseq">Créer une table à la main</button></div></div>`;
  if(book.m==='pos')return byDepth(T);
  if(book.m==='more')return others(A.filter(r=>!isOpen(r)));
  const e=T.find(x=>x.key===book.id)||T[0];
  if(!e)return felt('<p>Choisis une profondeur et vois les opens de toutes les positions sur une même table. Tu n’en as pas encore.</p><button class="go" data-a="io">Importer une image</button><button class="alt" data-a="newseq">Créer une table à la main</button>');
  const L=e.pos,k=book.k<L.length?book.k:-1,h=book.h,first=x=>L.findIndex(p=>p.h.includes(x)),part=p=>pct(count(p.h));
  if(k>=0)TN=tints(L[k].acts.map(a=>a.n));
  const sel=k<0?Object.fromEntries(HANDS.map(x=>[x,first(x)]).filter(([,v])=>v>=0)):toSel(L[k].acts.map(a=>a.h)),shove=new Set(k<0?HANDS.filter(x=>first(x)>=0&&jam(L[first(x)]).includes(x)):[]),by=L.filter(p=>p.h.includes(h)),names=by.map(p=>p.n).join(', ');
  const say=!h?'Touche une main pour savoir qui l’ouvre.':h+' : '+(!by.length?'fold à toutes les positions':by.length===L.length?'ouverte à toutes les positions':by.length===1?'ouverte seulement en '+names:by[0]===L[L.length-by.length]?'ouverte à partir de '+by[0].n+' ('+names+')':'ouverte en '+names)+'.'+jamText(by,h,p=>p.n,' en ');
  const more=k>0?L[k].h.filter(x=>!L[k-1].h.includes(x)):[],less=k>0?L[k-1].h.filter(x=>!L[k].h.includes(x)):[],one=e.src.length===1&&e.src[0];
  return felt(`${T.length>1?chips(T.map(x=>[x.key,x.label,x.d]),e.key,'book','Profondeur'):`<h2>${esc(e.label)}</h2>`}
  <div class="pick"><div class="seg${L.length>4?' many':''}" role="group" aria-label="Position"><button data-a="pos" data-v="-1" style="--c:#fff" class="every" aria-pressed="${k<0}">Toutes</button>${L.map((a,i)=>`<button data-a="pos" data-v="${i}" style="--c:${COL[i]}" aria-pressed="${i===k}">${esc(a.n)}</button>`).join('')}</div></div>
  <div style="margin-inline:-12px">${markOn(markJam(grid(sel,k<0?L:L[k].acts,{}),shove))}</div><p class="read" role="status" style="min-height:0">${esc(say)}</p>`)+`
  <div class="in sec">${e.d?'':e.key==='?'?'<p>Ajoute la profondeur dans le nom de ces ranges, par exemple « Open CO 75 bb », pour les classer.</p>':`<label>Profondeur de cette table, en bb<span class="row"><input id="depth" type="number" inputmode="numeric" min="5" max="999" placeholder="75"><button class="alt" data-a="depth" data-v="${esc(one.id)}">Classer</button></span></label>`}
  <h2>${k<0?'Mains jouées par position':esc(L[k].n)+' ouvre '+part(L[k])}</h2>${k<0?L.map((a,i)=>`<button class="share" data-a="pos" data-v="${i}"><b>${esc(a.n)}</b><span><u style="width:${count(a.h)/13.26}%;background:${share(a,COL[i])}"></u></span><b>${part(a)}</b></button>`).join(''):`${actList(L[k])}${more.length?`<p><b>En plus de ${esc(L[k-1].n)} :</b> ${notation(more)}</p>`:''}${less.length?`<p><b>En moins :</b> ${notation(less)}</p>`:''}${k>0?turned(L[k],L[k-1]):''}`}
  ${shove.size?'<p>Pointillé autour d’une case : la position de cette couleur la joue all-in.</p>':''}
  ${e.clash.length?`<p>Tu as plusieurs ranges différentes pour ${esc(e.clash.join(', '))} à cette profondeur. La plus récente est affichée.</p>`:''}
  ${e.d&&e.none.length?`<p>Sans range à ${esc(e.label)} : ${e.none.join(', ')}.</p><button class="alt" data-a="fill" data-v="${esc(e.d+'|'+e.none.join())}">Ajouter ${e.none.length>1?'ces positions':'cette position'}</button>`:''}
  ${one?`<div class="row">${one.seq?`<button class="alt" data-a="train" data-v="${esc(one.id)}">M’entraîner sans noter</button>`:''}<button class="alt" data-a="open" data-v="${esc(one.id)}">Voir la fiche</button></div>`:`${L.length>1?`<button class="go" data-a="deck" data-v="${esc(e.key)}">M’exercer position par position</button>`:''}<h2>Ranges réunies ici</h2>${e.src.map(x=>`<button class="alt" data-a="open" data-v="${esc(x.id)}">${esc(x.name)}</button>`).join('')}`}</div>`},
pals(){
  const F=friends(),mine=ranges().filter(r=>!r.from),n=mine.filter(r=>r.pub).length;
  return`<div class="felt"><div class="in" style="display:grid;gap:14px"><h1>Ranges entre amis</h1><p>Vous partagez les ranges, jamais les résultats : tes réponses, scores et dates de révision restent à toi.</p>
  ${db&&uid?`<label>Ton pseudo, visible par tes amis<input id="nick" maxlength="20" autocomplete="off" value="${esc(nick())}" placeholder="Ton pseudo"></label><div class="row">${n<mine.length?`<button class="alt" data-a="puball">Partager mes ${mine.length} ranges</button>`:''}<claude-share hidden><button class="alt" style="width:100%">Inviter un ami</button></claude-share></div><p>${n?plural(n,'range')+' partagée'+(n>1?'s':'')+'.':'Tu ne partages encore aucune range.'} Pour en partager une seule, ouvre-la depuis Ranges.</p>`:'<p>Connecte-toi à ton compte Claude pour partager tes ranges.</p>'}</div></div>
  <div class="in sec">${F.map(p=>{const left=p.list.filter(r=>!copyOf(r)).length;return`<section><div class="top" style="padding-bottom:10px"><h2>${esc(p.name)}</h2>${left?`<button class="alt" style="color:var(--link);padding-inline:14px" data-a="takeall" data-v="${esc(p.u)}">${left===p.list.length?'Tout ajouter':'Ajouter les '+left+' autres'}</button>`:''}</div>${p.list.map(r=>{const c=copyOf(r);return`<button class="item" data-a="open" data-v="${esc(c?c.id:r.key)}">${minis(r)}<span><b>${esc(r.name)}</b><em>${esc(r.cat)} · ${pct(count(hands(r)))}</em></span><em>${c?newer(c)?'<span class="due">Modifiée</span>':'Ajoutée':'Voir'}</em></button>`}).join('')}</section>`}).join('')||'<h2>Aucune range d’ami pour l’instant</h2><p>Invite tes amis avec le niveau Éditeur. Dès qu’ils partagent une range depuis cette page, elle apparaît ici.</p>'}</div>`},
stats(){
  const n=Date.now(),D=[...Array(14)].map((_,i)=>[13-i?dl(i-13):'Auj.',day(dayKey(n,i-13))]),t=D.reduce((a,[,d])=>a+d.n,0),ok=D.reduce((a,[,d])=>a+d.ok,0),st=streak();
  const hard=ranges().filter(r=>r.last!=null&&r.last<100).sort((a,b)=>a.last-b.last).slice(0,5),mat=ranges().filter(r=>r.s.ivl>=21).length;
  return`<div class="felt"><div class="in" style="display:grid;gap:18px"><h1>Mes progrès</h1><div class="trio"><p><b>${st}</b>jour${st>1?'s':''} d’affilée</p><p><b>${t?Math.round(ok/t*100)+' %':'–'}</b>réussite, 14 jours</p><p><b>${mat}</b>acquise${mat>1?'s':''} (21 j et plus)</p></div></div></div>
  <div class="in sec"><h2>Réponses par jour</h2>${bars(D.map(([l,d],i)=>[(13-i)%2?'':l,d.n]))}<h2>À renforcer</h2>${hard.map(r=>`<button class="item" data-a="open" data-v="${esc(r.id)}">${minis(r)}<span><b>${esc(r.name)}</b><em>${esc(r.cat)}</em></span><b>${Number(r.last)} %</b></button>`).join('')||'<p>Rien à signaler : tes dernières réponses sont exactes, ou tu n’as pas encore commencé.</p>'}
  <label>Nouvelles ranges par jour<select id="per">${[1,2,3,5,10,20,999].map(x=>`<option value="${x}"${x===perDay()?' selected':''}>${x===999?'Sans limite':x}</option>`).join('')}</select></label><p><small>${col?'Tes ranges et ta progression sont enregistrées dans ton compte, sur tous tes appareils.':solo?'Tes données sont enregistrées sur cet appareil seulement. '+(store.set?.bk?'Dernière sauvegarde : '+new Date(store.set.bk).toLocaleDateString('fr-FR')+'.':'Aucune sauvegarde pour l’instant.'):'Tes données sont enregistrées dans ce navigateur seulement.'}</small></p></div>`}
};
const dl=i=>{const d=new Date(dayStart(Date.now(),i));return d.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')};
const bars=L=>{const m=Math.max(1,...L.map(x=>x[1]));return`<div class="bars">${L.map(([l,n])=>`<div>${n||''}<u style="height:${n/m*80}px"></u>${l||'&nbsp;'}</div>`).join('')}</div>`};
function draw(top){
  if(S.view==='img'&&!IMG)S={view:'io',mode:S.mode};
  if(S.view==='fin'&&!run)S={view:'home',mode:S.mode};
  if(S.view==='batch'&&!batch.length)S={view:'io',mode:S.mode};
  TN=[];app.innerHTML=V[S.view]();sure=null;if(S.view==='batch')work();
  const full=S.view==='quiz';app.classList.toggle('full',full);nav.hidden=full;
  const cur={show:S.guest?'pals':'lib',edit:'lib',io:'lib',img:'lib',batch:'lib',fin:'home'}[S.view]||S.view;
  nav.innerHTML='<div class="in">'+[['home','Réviser'],['lib','Ranges'],['opens','Librairie'],['sim','Simulateur'],...(solo?[]:[['pals','Amis']]),['stats','Progrès']].map(([v,t])=>`<button data-a="tab" data-v="${v}"${v===cur?' aria-current="page"':''}>${t}</button>`).join('')+'</div>';
  if(S.view==='img')frame();if(S.sel&&!S.res)read(S.sel);if(top)scrollTo(0,0);
}
const to=(view,x={})=>{S={mode:S.pref||S.mode,view,...x};undo=[];$('#toast').textContent='';draw(true)};
const ask=(id,free,inRun)=>to('quiz',{id,run:!!inRun,...((store[id]||S.guest)?.seq?{step:0,log:[]}:{}),guest:S.guest?.key===id?S.guest:undefined,sel:{},act:0,free:!!free});
const next=()=>{const c=q().all;c.length?ask((c.find(r=>r.id!==S.id)&&c[0].id===S.id&&c[0].s.due>Date.now()?c.find(r=>r.id!==S.id):c[0]).id):to('home')};
const deckScore=L=>{const n=(f,g=f)=>L.reduce((a,x)=>a+count(x[f]),0),ok=n('ok'),t=ok+n('extra')+n('miss')+n('swap');return ok===t?100:Math.min(99,Math.round(ok/t*100))};
const deckAt=D=>{const p=D.L[D.k];to('quiz',{id:'~deck',deck:D,guest:{id:'~deck',k:'range',cat:'Librairie',name:D.name,ask:'',s:{},acts:D.A.map(n=>({n,h:(p.acts.find(a=>a.n===n)?.h||[]).join(' ')}))},sel:{...D.from},act:0,free:true})};
// Deux touches pour les actions irréversibles
const twice=(b,k,m)=>{if(sure===k)return true;sure=k;b.textContent=m;return false};
const A={
  // Simulateur
  seatme(p){const H=hand();setHand({me:p,vs:H.vs.filter(x=>x!==p),r:{}});draw()},
  seat(p){const H=hand();if(H.on){S.who=p;undo=[];return draw()}setHand({vs:SEAT.filter(x=>x!==H.me&&(x===p)!==H.vs.includes(x))});draw()},
  deal(){simNums();if(!hand().vs.length)return;setHand({on:true});to('sim')},
  play(v){const H=hand(),P=playHand(H);if(!P.turn)return;S.bet=false;setHand({acts:[...H.acts.slice(0,P.used),{p:P.turn,a:v[0],...(v[0]==='r'?{to:+v.slice(1)}:{})}]});draw()},
  sizing(){S.bet=!S.bet;draw()},
  own(){const P=playHand(hand()),n=parseFloat($('#bet').value.replace(',','.'));if(!(n>P.bet))return toast('Indique un total'+(P.bet?' au-dessus de '+bb(P.bet)+' bb':' en bb'));A.play('r'+Math.min(n,P.cap))},
  slot(v){S.slot=v===''?undefined:+v;draw()},
  card(c){const B=[...hand().board];if(S.slot!==undefined){B[S.slot]=c;S.slot=undefined}else B.push(c);setHand({board:B});draw()},
  // Complète la rue au hasard ; en remplacement, tire une autre carte
  draw(){const H=hand(),P=playHand(H),B=[...H.board];if(S.slot!==undefined){[B[S.slot]]=drawCards(B,1);S.slot=undefined}else if(P.need)B.push(...drawCards(B,P.need-B.length));setHand({board:B});draw()},
  who(p){S.who=p;undo=[];draw()},street(s){S.st=+s;undo=[];draw()},
  // Retire le dernier évènement : une carte si elle est arrivée après la dernière action, sinon l'action
  simback(){const H=hand(),P=playHand(H),n=H.board.length;if(S.slot!==undefined||S.bet){S.slot=undefined;S.bet=false;return draw()}
    if(n>NCARD[P.s]||P.s&&!P.log[P.s].length)setHand({board:H.board.slice(0,-1)});else if(P.used)setHand({acts:H.acts.slice(0,P.used-1)});else setHand({on:false});const G=hand();setHand({r:dropAfter(G.r,playHand(G).s)});draw()},
  redeal(_,b){if(hand().acts.length&&!twice(b,'n','Effacer ce coup ?'))return;setHand({on:false,acts:[],board:[],r:{}});to('sim')},
  theme(v){theme.t=v;theme.pick=new Set();draw()},tpos(v){theme.p=v;theme.pick=new Set();draw()},tdeep(v){theme.d=v;theme.pick=new Set();draw()},
  tpick(v){if(!v)theme.pick=new Set();else theme.pick.has(v)?theme.pick.delete(v):theme.pick.add(v);draw()},
  run(){const H=themed(ranges());if(H.L.length)startRun(H.L,H.label)},resume:()=>runNext(),done(){run=null;to('home')},
  redo(){const low=new Set(run.log.filter(x=>x.score<90).map(x=>x.id));startRun(ranges().filter(r=>low.has(r.id)),run.label)},
  solo(){const x=ranges().find(r=>r.id===S.id);if(x)startRun([x],x.name)},
  tab:v=>to(v),go:next,rand(){const L=ranges();ask(L[Math.random()*L.length|0].id,true)},
  pack(){PACK.forEach(([p,h])=>add('Open 6-max 100 bb','Open '+p,'Tout le monde passe jusqu’à toi en '+p+'. Quelles mains ouvres-tu ?',[{n:'',h:parse(h).set}]));A.demo(true);to('home')},
  demo(quiet){add(DEMO[0],DEMO[1],DEMO[2],parseActs(DEMO[3]).acts);if(quiet!==true){to('lib');toast('Exemple ajouté')}},
  new:()=>to('edit',{sel:{},act:0,f:{name:'',ask:'',cat:'',pub:!!store.set?.pub,acts:[{n:'',h:''}]}}),
  act(v){S.act=+v;document.querySelectorAll('[data-a=act]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));read(S.sel);if(S.view==='sim')$('#hint').textContent=hint()},
  fam(g,b){fams[g]=!fams[g];b.setAttribute('aria-expanded',fams[g]);$('#fam-'+g).hidden=!fams[g];read(S.sel)},
  // Garde les mains, retire toutes les couleurs
  untag(){if(owned(S.sel).some(h=>S.sel[h]))setSel(toSel([owned(S.sel)]))},
  see(v){S.sol=!!v;draw()},
  addact(v){const L=S.f.acts;if(v)S.f.seq=true;const act=openPos({...S.f,acts:[0]})||kindOf(L[0].n)==='Raise'?['Raise','All-in','Call']:NAMES;const N=S.f.seq?POS:act;if(L.length===1&&(!L[0].n||S.f.seq))L[0].n=S.f.seq?'LJ':act[0];L.push({n:(S.f.seq?POS.slice(POS.indexOf(L.at(-1).n)+1):N).find(n=>!L.some(a=>a.n===n))||'Action '+(L.length+1),h:''});S.act=L.length-1;undo=[];draw(true);toast(S.f.seq?'Peins les mains que cette position ajoute':'Peins maintenant les mains de cette action')},
  rmact(v,b){if(S.f.acts[v].h&&!twice(b,'x'+v,'Retirer ses mains ?'))return;S.f.acts.splice(+v,1);if(S.f.acts.length<2)S.f.seq=false;S.sel=fromText();S.act=0;undo=[];draw()},
  edit(){const r=store[S.id];to('edit',{id:S.id,sel:solution(r),act:0,f:{name:r.name,ask:r.ask,cat:r.cat,pub:!!r.pub,seq:!!r.seq,acts:acts(r).map(a=>({n:a.n,h:notation(a.h)}))}})},
  open:v=>{const g=guest(v);if(g||store[v])to('show',{id:v,guest:g})},free:()=>ask(S.id,true),again:()=>ask(S.id,true),back:()=>S.q?to('batch'):S.id?to('show',{id:S.id}):to('lib'),
  quit:()=>S.deck?to('opens'):S.free?to('show',{id:S.id,guest:S.guest}):to('home'),io:()=>to('io'),
  take(){const g=S.guest;take(g);to('show',{id:copyOf(g).id});toast('Ajoutée à tes révisions')},
  takeall(v){const L=friends().find(p=>p.u===v)?.list.filter(r=>!copyOf(r))||[];L.forEach(take);draw();toast(plural(L.length,'range')+' ajoutée'+(L.length>1?'s':'')+' à tes révisions')},
  update(){const r=store[S.id],t=newer(r);if(t)put(S.id,{...r,cat:t.cat,name:t.name,ask:t.ask,seq:!!t.seq,h:t.h,acts:t.acts});draw(true);toast('Range à jour, ta progression est gardée')},
  pub(){const r=store[S.id];put(S.id,{...r,pub:!r.pub});draw();toast(r.pub?'Range retirée du partage':'Range partagée');publish()},
  puball(){ranges().filter(r=>!r.from&&!r.pub).forEach(r=>put(r.id,{...store[r.id],pub:true}));draw();toast('Ranges partagées');publish()},
  book(v){book={...book,id:v,k:-1,h:''};draw()},
  // En changeant de vue, on garde la position et la profondeur regardées
  shelf(v){
    const T=openBook(shelf()),e=T.find(x=>x.key===book.id)||T[0];
    if(v==='pos'&&!book.m&&e){if(e.pos[book.k])book.p=e.pos[book.k].n;book.d=''}
    book.m=v;draw()},
  shelfat(v){const[id,p]=v.split('|'),e=openBook(shelf()).find(x=>x.key===id);book={...book,m:'',id,k:e?e.pos.findIndex(x=>x.n===p):-1};draw(true)},
  bpos(v){book.p=v;book.d='';draw()},bdepth(v){book.d=v;draw()},pos(v){book.k=+v;draw()},train:v=>ask(v,true),
  depth(id){const n=+$('#depth').value;if(!(n>=5&&n<=999))return toast('Indique une profondeur entre 5 et 999 bb');
    const r=store[id];put(id,{...r,name:r.name.slice(0,72)+' '+n+' bb'});book={...book,id:'d'+n,k:-1,h:''};draw(true)},
  fill(v){const[d,l]=v.split('|'),P=l.split(',');to('edit',{sel:{},act:0,f:{name:'Open'+(P.length>1?'s':'')+' '+P[0]+(P.length>1?' à '+P.at(-1):'')+' '+d+' bb',ask:'',cat:'Opens',pub:!!store.set?.pub,seq:P.length>1,acts:P.map(n=>({n:P.length>1?n:'',h:''}))}})},
  newseq:()=>to('edit',{sel:{},act:0,f:{name:'',ask:'',cat:'Opens',pub:!!store.set?.pub,seq:true,acts:[{n:'LJ',h:''},{n:'HJ',h:''}]}}),
  mode(v){S.mode=v||(S.mode==='b'?'m':'b');if($('#swapmode'))$('#swapmode').textContent=modeName();document.querySelectorAll('[data-a=mode][aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===v));$('#hint').textContent=hint()},
  undo(){if(undo.length)setSel(undo.pop(),true)},clear(){const k=S.step||0;if(HANDS.some(h=>S.sel[h]>=k))setSel(Object.fromEntries(Object.entries(S.sel).filter(([,v])=>v<k)))},
  check(_,b){if(!owned(S.sel,S.step).length&&!twice(b,'e','Range vide ?'))return;
    if(S.step!==undefined){const s=solution(rng(S.id));S.res=checkStep(S.sel,s,S.step);S.log.push(S.res);if(S.log.length===acts(rng(S.id)).length)S.tot=totalSteps(S.log)}else if(S.deck){S.res=checkMove(S.sel,solution(rng(S.id)),S.deck.from);S.deck.log.push(S.res)}else S.res=check(S.sel,solution(rng(S.id)));draw(true);$('#verdict').focus({preventScroll:true})},
  // Exercice bâti sur une profondeur de la Librairie : une position par étape, sans note
  deck(v){const e=openBook(shelf()).find(x=>x.key===v);if(e)deckAt({key:v,name:'Opens '+e.label,L:e.pos,log:[],from:{},k:0,A:['Raise','Call','All-in'].filter(n=>e.pos.some(p=>p.acts.some(a=>a.n===n))).concat([...new Set(e.pos.flatMap(p=>p.acts.map(a=>a.n)))].filter(n=>!kindOf(n)))})},
  dstep(){const D=S.deck;deckAt({...D,from:solution(rng(S.id)),k:D.k+1})},
  // Étape suivante : on repart de la bonne réponse, pour ne pas traîner une erreur
  step(){const k=++S.step,s=solution(rng(S.id));S.sel=Object.fromEntries(Object.entries(s).filter(([,v])=>v<k));S.act=k;S.res=null;S.sol=false;undo=[];draw(true)},
  grade(v){
    const g=+v,r=store[S.id],now=Date.now(),miss={...r.miss},k=dayKey(now),d=day(k),fresh=(r.s?.st||'new')==='new';
    [...(S.tot||S.res).miss,...(S.tot||S.res).extra,...S.res.swap].forEach(h=>miss[h]=(miss[h]||0)+1);
    put(S.id,{...r,s:early(r.s,now)&&g>1?r.s:schedule(r.s||NEW,g,now),miss,last:(S.tot||S.res).score});
    put('d-'+k,{k:'day',n:d.n+1,ok:d.ok+(g>1),nw:d.nw+fresh});
    if(S.run&&run){const id=run.todo.shift();if(!run.log.some(x=>x.id===id))run.log.push({id,score:(S.tot||S.res).score});if(g===1)run.todo.push(id);runNext()}else next();
  },
  store(){
    const shown=JSON.stringify(myCard().ranges),f=S.f,L=f.acts,bad=L.flatMap(a=>parse(a.h).bad),say=m=>{$('#bad').textContent=m;$('#bad').scrollIntoView({block:'center'})};
    if(bad.length)return say('Notation non reconnue : '+bad.join(', '));
    const A2=L.map((a,k)=>({n:a.n.trim(),h:owned(S.sel,k)})),empty=A2.findIndex(a=>!a.h.length);
    if(empty>=0)return say(L.length>1?'« '+(A2[empty].n||'Action '+(empty+1))+' » n’a aucune main : peins-la ou retire-la.':'La range est vide.');
    if(L.length>1&&(A2.some(a=>!a.n)||new Set(A2.map(a=>a.n.toLowerCase())).size<L.length))return say('Donne un nom différent à chaque action.');
    if(!f.name.trim()){toast('Donne un nom à cette range');return $('#f-name').focus()}
    if(S.q){const x=S.q;x.st={sel:S.sel,act:0,mode:'m',chk:[],cut:S.cut,read:S.read,f};x.err='';x.fix=false;x.ok=true;IMG=null;to('batch');return toast('Range vérifiée')}
    const c=f.cat.trim()||'Sans groupe';
    if(S.id){const id=S.id;put(id,{...store[id],from:null,pub:f.pub,name:f.name.trim(),ask:f.ask.trim(),cat:c,...pack(A2),seq:!!f.seq&&A2.length>1});to('show',{id})}else{add(c,f.name.trim(),f.ask.trim(),A2,{pub:f.pub,seq:!!f.seq&&A2.length>1});if(!!store.set?.pub!==f.pub)put('set',{...store.set,k:'set',pub:f.pub});to('lib')}
    toast('Range enregistrée');if(db&&uid&&JSON.stringify(myCard().ranges)!==shown)publish();
  },
  reset(_,b){if(twice(b,'r','Effacer sa progression ?')){const id=S.id;put(id,{...store[id],s:{...NEW},miss:{},last:null});to('show',{id});toast('Progression remise à zéro')}},
  del(_,b){if(twice(b,'d','Confirmer la suppression')){const id=S.id,p=store[id].pub;to('lib');del(id);draw();toast('Range supprimée');if(p)publish()}},
  useimg:fromImage,reimg(){if(S.q)return reopen(S.q,S.f);IMG.f=S.f;showImage()},
  batch(){IMG=null;to('batch')},
  bopen(v){const x=batch[v];if(!x)return;IMG=null;if(x.st)to('edit',{...x.st,sel:{...x.st.sel},chk:[...x.st.chk],f:{...x.st.f,acts:x.st.f.acts.map(a=>({...a}))},q:x});else reopen(x)},
  bdrop(v){batch.splice(+v,1);draw()},
  bquit(_,b){if(twice(b,'q','Confirmer : tout abandonner')){batch=[];to('io')}},
  bsave(){
    const shown=JSON.stringify(myCard().ranges),L=batch.filter(canSave),same=batch.filter((x,i)=>x.st&&x.st.f.name.trim()&&twin(x,i)==='same');
    L.forEach(({st:{f},st})=>add(f.cat.trim()||'Sans groupe',f.name.trim(),f.ask.trim(),sums(st),{pub:f.pub,seq:!!f.seq&&f.acts.length>1}));
    batch=batch.filter(x=>!L.includes(x)&&!same.includes(x));to(batch.length?'batch':'lib');toast(plural(L.length,'range')+(L.length>1?' enregistrées':' enregistrée'));
    if(db&&uid&&JSON.stringify(myCard().ranges)!==shown)publish()},
  // L'appel doit partir directement du clic
  desk(){desk.install[deskState==='installed'?'open':'request']().then(x=>{if(x==='installed'){deskState=x;draw();toast('Installation en cours')}else if(x==='failed'||x==='unavailable')toast('Impossible pour l’instant. Essaie « Install as app » dans le menu de l’artifact')},()=>toast('L’installation n’a pas démarré'))},
  async full(){const t=backup();try{await navigator.clipboard.writeText(t);saved();toast('Sauvegarde copiée, progression comprise')}catch{S.bulk=t;$('#bulk').value=t;$('#bulk').select();toast('Copie le texte sélectionné')}},
  file(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([backup()],{type:'application/json'}));a.download='ranges-'+dayKey(Date.now())+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);saved();toast('Sauvegarde enregistrée dans tes téléchargements')},
  import(){
    if($('#bulk').value.trim().startsWith('{'))return restored(restore($('#bulk').value));
    const bad=[],L=[];
    $('#bulk').value.split('\n').forEach((l,i)=>{if(!l.trim())return;const[c,n,h,a]=l.split('|').map(x=>x.trim()),p=parseActs(h||'');!n||p.bad.length?bad.push('ligne '+(i+1)+(p.bad.length?' ('+p.bad.join(', ')+')':'')):L.push([c||'Sans groupe',n,a||'',p.acts,{seq:p.seq}])});
    if(bad.length||!L.length)return $('#bad').textContent=bad.length?'Rien importé. À corriger : '+bad.join(' ; '):'Colle au moins une ligne.';
    L.forEach(x=>add(...x));to('lib');toast(plural(L.length,'range')+' importée'+(L.length>1?'s':''));
  },
  async copy(){
    const t=ranges().sort((a,b)=>a.t-b.t).map(r=>[r.cat,r.name,r.acts?.length?acts(r).map(a=>a.n.replace(/[/=>]/g,' ')+' = '+notation(a.h)).join(r.seq?' > ':' / '):notation(hands(r)),r.ask].map(x=>String(x||'').replace(/[|\n]/g,' ')).join(' | ')).join('\n');
    try{await navigator.clipboard.writeText(t);toast('Copié')}catch{$('#bulk').value=t;$('#bulk').select();toast('Copie le texte sélectionné')}
  }
};
// Tapis et antes : une valeur illisible reprend la précédente
const simNums=()=>{const H=hand(),v=(id,a,z,d)=>{const e=$(id),n=e?parseFloat(e.value.replace(',','.')):NaN;return n>=a&&n<=z?r2(n):d};if($('#h-stack'))setHand({stack:v('#h-stack',2,1000,H.stack),ante:v('#h-ante',0,20,H.ante)})};
app.addEventListener('change',e=>{
  if(/^h-(stack|ante)$/.test(e.target.id)){simNums();const H=hand();e.target.value=bb(H[e.target.id.slice(2)])}
  if(e.target.id==='h-from'&&e.target.value){const[id,k]=e.target.value.split('|'),r=store[id],L=acts(r);e.target.value='';e.target.blur();setSel(toSel([k===''?hands(r):r.seq?L.slice(0,+k+1).flatMap(a=>a.h):L[+k].h]))}
});
app.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='bet'){e.preventDefault();A.own()}});
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-a]');if(b&&ready)return A[b.dataset.a](b.dataset.v,b);
  const o=S.view==='opens'&&e.target.closest('.g button');if(o){book.h=o.dataset.h;draw();$('.g [data-on]').focus({preventScroll:true});return}
  const c=e.target.closest('.g:not(.ro) button');if(c&&e.detail===0&&!locked(c.dataset.h)){ // clavier et lecteur d'écran
    if(S.view==='sim')setSel(S.mode==='b'?tagBottom(S.sel,c.dataset.h,S.act):tagHand(S.sel,c.dataset.h,S.act,tagOn(S.sel,c.dataset.h,S.act)));else if(S.mode==='b')setSel(tapBottom(S.sel,c.dataset.h,S.act));else{const s={...S.sel},h=c.dataset.h;if(s[h]===S.act)delete s[h];else s[h]=S.act;setSel(s)}}
});
app.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='find'){S.find=t.value;const p=t.selectionStart;draw();$('#find').focus();$('#find').setSelectionRange(p,p)}
  else if(t.id==='bulk')S.bulk=t.value;
  else if(t.id==='per')put('set',{...store.set,k:'set',perDay:+t.value});
  else if(t.id.startsWith('f-'))S.f[t.id.slice(2)]=t.type==='checkbox'?t.checked:t.value,t.id==='f-seq'&&draw();
  else if(t.id.startsWith('a-')){
    const[,w,k]=t.id.split('-');S.f.acts[k][w]=t.value;
    if(w==='n'){const b=document.querySelector(`[data-a=act][data-v="${k}"]`);if(b)b.textContent=t.value||'Action '+(+k+1);return}
    if(S.act!==+k)A.act(k);
    S.sel=fromText(+k);undo=[];paint(S.sel);const bad=parse(t.value).bad;$('#bad').textContent=bad.length?'Non reconnu : '+bad.join(', '):'';
  }
});
// Texte → sélection. Si une main est dans deux actions, celle qu'on est en train d'écrire l'emporte.
const fromText=last=>{const L=S.f.acts.map(a=>parse(a.h).set),s=S.f.seq?toSel(L.map((_,i)=>[...L[i]].filter(h=>!L.slice(0,i).some(x=>x.has(h))))):toSel(L);if(last!==undefined&&!S.f.seq)L[last].forEach(h=>s[h]=last);return s};
// Une fois la saisie finie, les autres champs reflètent la grille
app.addEventListener('change',async e=>{if(e.target.id==='photo'){openFiles([...e.target.files]);return}if(e.target.id.startsWith('hue-')){IMG.roles[+e.target.id.slice(4)]=+e.target.value;draw();return}if(e.target.id==='restore'){const f=e.target.files[0];if(f)restored(restore(await f.text()));return}if(e.target.id==='nick'){put('set',{...store.set,k:'set',nick:e.target.value.trim()});if(myCard().ranges.length)publish();toast('Pseudo enregistré')}if(/^a-h-/.test(e.target.id))S.f.acts.forEach((a,k)=>{if(parse(a.h).bad.length)return;a.h=notation(owned(S.sel,k));$('#a-h-'+k).value=a.h})});
// État gardé par une version antérieure de la page (une seule action)
const upgrade=()=>{if(!Array.isArray(S.sel))return;S.sel=toSel([S.sel]);S.act=0;if(S.f&&!S.f.acts)S.f.acts=[{n:'',h:S.f.h||''}];if(S.res)delete S.res};
const boot=d=>{if(d?.S&&V[d.S.view]){S=d.S;upgrade()}connect();desktop()};
window.claude?.hot?.snapshot?.(()=>({S}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
if(solo&&'serviceWorker'in navigator&&document.querySelector('link[rel=manifest]')){navigator.serviceWorker.register('sw.js').catch(()=>{});navigator.storage?.persist?.().catch(()=>{})}
}
