// Logique pure : mains, notation, correction, répétition espacée (SM-2, comme Anki)
const R='AKQJT98765432', HANDS=[];
for(let r=0;r<13;r++)for(let c=0;c<13;c++)HANDS.push(r===c?R[r]+R[r]:r<c?R[r]+R[c]+'s':R[c]+R[r]+'o');
const combos=h=>h.length===2?6:h[2]==='s'?4:12;
const count=hs=>[...hs].reduce((a,h)=>a+combos(h),0);
const pct=n=>(n/1326*100).toFixed(1).replace('.',',')+' %';
// Une ligne = les mains de même famille, de la plus forte à la plus faible (AKs…A2s)
const line=h=>h.length===2?[...R].map(x=>x+x):[...R.slice(R.indexOf(h[0])+1)].map(x=>h[0]+x+h[2]);

// Une sélection = {main: numéro d'action} ; une main absente est un fold.
const owned=(sel,k)=>HANDS.filter(h=>k===undefined?sel[h]!==undefined:sel[h]===k);
const same=(a,b)=>HANDS.every(h=>a[h]===b[h]);
// Toucher un « bottom » avec l'action k :
// - main vide : remplit jusqu'au sommet, sans toucher aux autres actions (3-bet QQ+ puis call 22 = JJ-22)
// - main d'une autre action : la reprend, ainsi que tout ce qui est au-dessus
// - main déjà dans k : raccourcit la ligne, ou efface le bloc si c'était le bottom
function tapBottom(sel,h,k=0){
  const s={...sel},L=line(h),i=L.indexOf(h),was=s[h];
  if(was!==k){for(let n=0;n<=i;n++)if(was!==undefined||s[L[n]]===undefined)s[L[n]]=k;return s}
  const wipe=(n,d)=>{let hit=false;for(;L[n]&&s[L[n]]!==undefined;n+=d)if(s[L[n]]===k){delete s[L[n]];hit=true}return hit};
  if(!wipe(i+1,1))wipe(i,-1);
  return s;
}
function notation(set){
  const s=new Set(set),out=[];
  const lines=[line('AA'),...['s','o'].flatMap(t=>[...R.slice(0,12)].map(x=>line(x+'2'+t)))];
  for(const L of lines)for(let i=0;i<L.length;i++){
    if(!s.has(L[i]))continue;
    let j=i;while(s.has(L[j+1]))j++;
    out.push(i===j?L[i]:i===0?L[j]+'+':L[i]+'-'+L[j]);i=j;
  }
  return out.join(', ');
}
function parse(text){
  const set=new Set(),bad=[];
  const one=x=>{
    const m=/^([AKQJT2-9])([AKQJT2-9])([SO]?)$/.exec(x);if(!m)return null;
    let[,a,b,t]=m;if(R.indexOf(a)>R.indexOf(b))[a,b]=[b,a];
    if(a===b)return t?null:[a+a];
    return t?[a+b+t.toLowerCase()]:[a+b+'s',a+b+'o'];
  };
  for(const raw of text.replace(/\s*[-–]\s*/g,'-').split(/[\s,;]+/)){
    if(!raw)continue;
    let[tok,w]=raw.split(':');tok=tok.toUpperCase().replace(/10/g,'T');
    if(w!==undefined&&!(parseFloat(w)>=0)){bad.push(raw);continue}
    if(w!==undefined&&parseFloat(w)<(parseFloat(w)>1?50:.5))continue;
    const plus=tok.endsWith('+'),[x,y,z]=tok.replace(/\+$/,'').split('-');
    const a=one(x),b=y===undefined?null:one(y);
    if(!a||z!==undefined||(y!==undefined&&(!b||b.length!==a.length||plus))){bad.push(raw);continue}
    const add=[];let ok=true;
    a.forEach((h,n)=>{
      const L=line(h),i=L.indexOf(h);
      if(plus)add.push(...L.slice(0,i+1));
      else if(!b)add.push(h);
      else{
        const g=b[n],j=L.indexOf(g);
        if(j>=0)add.push(...L.slice(Math.min(i,j),Math.max(i,j)+1));
        else{ // connecteurs : T9s-65s
          const p=R.indexOf(h[0]),q=R.indexOf(g[0]),gap=R.indexOf(h[1])-p;
          if(h[2]!==g[2]||R.indexOf(g[1])-q!==gap){ok=false;return}
          for(let k=Math.min(p,q);k<=Math.max(p,q);k++)add.push(R[k]+R[k+gap]+h[2]);
        }
      }
    });
    if(ok)add.forEach(h=>set.add(h));else bad.push(raw);
  }
  return{set,bad};
}
// Actions d'une range : [{n:nom, h:Set}] ↔ sélection
const toSel=acts=>{const s={};acts.forEach((a,k)=>[...a].forEach(h=>s[h]=k));return s};
function check(a,t){
  const ok=[],extra=[],miss=[],swap=[];
  for(const h of HANDS){const x=a[h],y=t[h];if(x===undefined&&y===undefined)continue;(x===y?ok:y===undefined?extra:x===undefined?miss:swap).push(h)}
  const tot=count(ok)+count(extra)+count(miss)+count(swap),exact=tot===count(ok);
  // jamais 100 % affiché s'il reste une erreur
  const score=exact?100:Math.min(99,Math.round(count(ok)/tot*100));
  return{ok,extra,miss,swap,exact,score,grade:exact?3:score>=90?2:1};
}
// Range combinée : les calques se suivent (LJ > HJ > CO…), chacun n'a que les mains qu'il ajoute
const MAX=8,POS=['UTG','UTG+1','UTG+2','LJ','HJ','CO','BU','SB','BB'];
// Correction d'une étape : seules comptent les mains ajoutées par la position k
function checkStep(sel,sol,k){
  const pick=s=>Object.fromEntries(owned(s,k).map(h=>[h,k]));return check(pick(sel),pick(sol));
}
// Consultation par profondeur : réunit les opens de toutes les positions, tables combinées ou ranges séparées
// Tables 6-max : on attend LJ, HJ, CO, BU (pour du full ring : POS.slice(0,7) et sixMax sans effet)
const FIRST=POS.slice(3,7);
// UTG d'une table 6-max = LJ ; une table qui a aussi UTG+1, UTG+2 ou LJ garde ses noms
const sixMax=N=>N.some(n=>/^(UTG\+[12]|LJ)$/.test(posName(n)))?N:N.map(n=>posName(n)==='UTG'?'LJ':n);
// « 75 bb », « 75BB », « 20-25 bb » ; sous 5 bb c'est une taille de relance (open 2,5 bb)
const depthOf=r=>{for(const t of[r.name,r.cat,r.ask])for(const m of(t||'').matchAll(/(\d+(?:[.,]\d+)?)(?:\s*[-–à]\s*(\d+))?\s*(?:bb|blindes?)(?![a-z])/gi)){const n=parseFloat(m[1].replace(',','.'));if(n>=5)return m[2]?n+'-'+m[2]:''+n}return''};
const posName=n=>{const t=n.trim().toUpperCase().replace(/\s/g,'');return/^(BU|BTN|BT|BUTTON|BOUTON)$/.test(t)?'BU':/^(LJ|LOJACK)$/.test(t)?'LJ':/^(HJ|HIJACK)$/.test(t)?'HJ':/^(CO|CUTOFF|CUT-OFF)$/.test(t)?'CO':/^(SB|SMALLBLIND|PETITEBLINDE)$/.test(t)?'SB':/^UTG\+?[12]$/.test(t)?'UTG+'+t.at(-1):t==='EP'?'UTG':n.trim()};
// Position d'une range simple d'ouverture (« Open CO 75 bb »), sinon ''
function openPos(r){
  if(r.acts.length!==1&&!/(?<![a-z])(opens?|rfi|ouvertures?)(?![a-z])/i.test(r.name))return''; // Raise + All-in : c'est aussi un open
  const T=r.name+' '+r.cat,re=/(?<![a-z0-9])(utg\s?\+\s?[12]|utg[12]?|lojack|lj|hijack|hj|cut-?off|co|button|bouton|btn|bu|sb|bb)(?![a-z0-9+])/gi;
  if(/(?<![a-z])(vs|contre|face|[345]-?bets?|call|d[ée]fense|iso|limp|squeeze)(?![a-z])/i.test(T))return'';
  const bare=r.name.replace(/\d+(?:[.,]\d+)?(?:\s*[-–à]\s*\d+)?\s*(?:bb|blindes?)(?![a-z])/gi,''),P=[...new Set([...bare.matchAll(re)].map(m=>posName(m[0])))];
  return P.length===1&&(/(?<![a-z])(opens?|rfi|ouvertures?)(?![a-z])/i.test(T)||!bare.replace(re,'').trim())?P[0]:'';
}
// Nature d'une action d'après son nom
const kindOf=n=>/all.?in|shove|push|jam|tapis/i.test(n)?'All-in':/call|limp|check|flat|suivi|complete/i.test(n)?'Call':/raise|relance|open|bet|iso|squeeze/i.test(n)?'Raise':'';
// Couleur de chaque action : raise rouge (8), call vert (9), all-in jaune (10), sinon une couleur libre.
// title sert quand l'action unique n'a pas de nom ; une deuxième relance (4-bet) prend une autre couleur
function tints(names,title,open){
  const FIX={Raise:8,Call:9,'All-in':10},free=[0,2,3,5,6,4,7,1],used=new Set();
  return names.map(n=>{
    let c=FIX[kindOf(n)];if(!n&&names.length===1)c=open?8:FIX[kindOf(title||'')];
    if(c===undefined||used.has(c))c=free.find(x=>!used.has(x));used.add(c);return c;
  });
}
// Mains d'une position par nature d'action, dans l'ordre Raise, Call, All-in
const byKind=A=>{const M=new Map();A.forEach(a=>{const k=kindOf(a.n)||a.n||'Raise';M.set(k,[...(M.get(k)||[]),...a.h])});
  const o=['Raise','Call','All-in'];return[...M].map(([n,h])=>({n,h:HANDS.filter(x=>h.includes(x))})).filter(a=>a.h.length).sort((a,b)=>(o.indexOf(a.n)+9)%9-(o.indexOf(b.n)+9)%9)};
const jam=p=>p.acts.find(a=>a.n==='All-in')?.h||[];
// Étape d'un exercice qui part de la range précédente : seules comptent les mains qui changent
function checkMove(sel,sol,from){
  const H=HANDS.filter(h=>sel[h]!==from[h]||sol[h]!==from[h]),pick=s=>Object.fromEntries(H.filter(h=>s[h]!==undefined).map(h=>[h,s[h]])),c=check(pick(sel),pick(sol));
  // Main à retirer, bien retirée : elle compte comme juste
  const gone=H.filter(h=>sel[h]===undefined&&sol[h]===undefined);if(gone.length){c.ok.push(...gone);if(!c.exact){const ok=count(c.ok);c.score=Math.min(99,Math.round(ok/(ok+count(c.extra)+count(c.miss)+count(c.swap))*100))}}
  return c;
}
// rs : [{id,name,cat,ask,t,seq,acts:[{n,h}]}] → une entrée par profondeur, la plus profonde d'abord
function openBook(rs){
  // Profondeurs où LJ ou UTG+1 existe déjà : là, UTG reste une vraie position UTG
  const E=new Map(),deep=new Set(rs.filter(r=>(r.seq?r.acts.map(a=>posName(a.n)):[openPos(r)]).some(n=>/^(LJ|UTG\+[12])$/.test(n))).map(depthOf));
  for(const r of[...rs].sort((a,b)=>b.t-a.t)){
    let P;if(r.seq){const u=[],N=sixMax(r.acts.map(a=>a.n));P=r.acts.map((a,i)=>{u.push(...a.h);return{n:posName(N[i]),h:[...u],acts:byKind([{n:'',h:[...u]}])}})}
    else{let n=openPos(r);if(!n)continue;if(n==='UTG'&&!deep.has(depthOf(r)))n='LJ';P=[{n,h:r.acts.flatMap(a=>a.h),acts:byKind(r.acts)}]}
    P=P.filter(p=>p.n!=='SB'&&p.n!=='BB');if(!P.length)continue;
    const d=depthOf(r),key=d?'d'+d:r.seq?'r'+r.id:'?',e=E.get(key)||{key,d,label:d?d+' bb':r.seq?r.name:'Sans profondeur',pos:[],src:[],clash:[]};E.set(key,e);
    let last=-1,used=false;
    P.forEach((p,i)=>{
      const f=POS.indexOf(p.n),at=last=f>=0?f:p.n.toUpperCase()==='MP'?3.5:last+.01*(i+1),q=e.pos.find(x=>x.n===p.n),h=HANDS.filter(x=>p.h.includes(x));
      if(!q){e.pos.push({n:p.n,at,h,acts:p.acts,id:r.id,seq:!!r.seq});used=true}else if((q.h.join()!==h.join()||jam(q).join()!==jam(p).join())&&!e.clash.includes(p.n))e.clash.push(p.n);
    });
    if(used)e.src.push({id:r.id,name:r.name,seq:r.seq});
  }
  return[...E.values()].map(e=>({...e,pos:e.pos.sort((a,b)=>a.at-b.at).slice(0,MAX),none:FIRST.filter(n=>!e.pos.some(p=>p.n===n))}))
    .sort((a,b)=>(parseFloat(b.d)||0)-(parseFloat(a.d)||0));
}
const totalSteps=L=>{
  const n=f=>L.reduce((a,x)=>a+count(x[f]),0),ok=n('ok'),tot=ok+n('extra')+n('miss'),exact=tot===ok;
  const score=exact?100:Math.min(99,Math.round(ok/tot*100));
  return{miss:L.flatMap(x=>x.miss),extra:L.flatMap(x=>x.extra),swap:[],exact,score,grade:exact?3:score>=90?2:1};
};
// « 3-bet = QQ+, AK / Call = JJ-22 », « LJ = 55+ > HJ = 22+ », ou une notation simple
function parseActs(text){
  const seq=text.includes('>'),P=text.split(seq?'>':'/').map(x=>{const i=x.indexOf('=');return{n:i<0?'':x.slice(0,i).trim(),...parse(i<0?x:x.slice(i+1))}});
  const bad=P.flatMap(p=>p.bad),seen=new Set();
  if(P.length>MAX)bad.push(MAX+' au maximum');
  // On peut écrire la range entière de chaque position : on ne garde que les mains nouvelles
  if(seq){const u=new Set();P.forEach(p=>{p.set=new Set([...p.set].filter(h=>!u.has(h)));p.set.forEach(h=>u.add(h))})}
  P.forEach((p,i)=>{if(P.length>1&&!p.n)bad.push('nom de l’action '+(i+1));if(!p.set.size)bad.push((p.n||'range')+' vide');p.set.forEach(h=>{if(seen.has(h))bad.push(h+' dans deux actions');seen.add(h)})});
  return{acts:P.map(p=>({n:p.n,h:p.set})),bad,seq};
}
// Journée qui bascule à 4 h du matin, heure locale
const dayStart=(now,plus=0)=>{const d=new Date(now);if(d.getHours()<4)d.setDate(d.getDate()-1);d.setDate(d.getDate()+plus);d.setHours(4,0,0,0);return d.getTime()};
const dayKey=(now,plus=0)=>{const d=new Date(dayStart(now,plus)),p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const MIN=6e4,DAY=864e5,NEW={st:'new',step:0,ivl:0,ease:2.5,due:0,reps:0,lapses:0};
// g : 1 à revoir, 2 difficile, 3 bien, 4 facile
function schedule(card,g,now){
  const s={...NEW,...card,reps:(card.reps||0)+1};
  const soon=m=>{s.due=now+m*MIN;return s};
  const days=n=>{s.st='review';s.step=0;s.ivl=Math.min(365,Math.max(1,Math.round(n)));s.due=dayStart(now,s.ivl);return s};
  if(s.st==='review'){
    const late=Math.max(0,Math.round((dayStart(now)-s.due)/DAY)),i=s.ivl;
    if(g===1){s.lapses++;s.ease=Math.max(1.3,s.ease-.2);s.st='relearn';s.ivl=1;return soon(10)}
    const hard=Math.max(i+1,Math.round(i*1.2)),good=Math.max(hard+1,Math.round((i+late/2)*s.ease));
    if(g===2){s.ease=Math.max(1.3,s.ease-.15);return days(hard)}
    if(g===3)return days(good);
    const easy=Math.max(good+1,(i+late)*s.ease*1.3);s.ease+=.15;return days(easy);
  }
  if(s.st==='relearn')return g===1?soon(10):g===2?soon(15):days(g===3?s.ivl:s.ivl+1);
  s.st='learn';
  if(g===1){s.step=0;return soon(1)}
  if(g===2)return soon(s.step?10:6);
  if(g===4)return days(4);
  if(s.step>=1)return days(1);
  s.step=1;return soon(10);
}
const delay=(s,now)=>s.st==='review'?(s.ivl<30?s.ivl+' j':(s.ivl/30).toFixed(1).replace('.',',').replace(',0','')+' mois'):Math.round((s.due-now)/MIN)+' min';
// Ordre : apprentissage échu, révisions, nouvelles, puis apprentissage à moins de 20 min
// Ordre d'une révision choisie : ce qui est dû, puis le nouveau, puis le reste ; mélangé dans chaque paquet
function runOrder(cards,now,rnd=Math.random){
  const k=c=>c.s.st==='new'?1:c.s.due<=now?0:2;
  return cards.map(c=>[k(c),rnd(),c.id]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]).map(x=>x[2]);
}
// Répondre avant la date prévue ne repousse pas la prochaine révision ; seul un oubli compte
const early=(c,now)=>c?.st==='review'&&c.due>now;
function queue(cards,now,newLeft){
  const by=(a,b)=>a.s.due-b.s.due,L=cards.filter(c=>/learn/.test(c.s.st)).sort(by);
  const learn=L.filter(c=>c.s.due<=now),rev=cards.filter(c=>c.s.st==='review'&&c.s.due<=now).sort(by);
  const fresh=cards.filter(c=>c.s.st==='new').sort((a,b)=>a.t-b.t).slice(0,Math.max(0,newLeft));
  const ahead=L.filter(c=>c.s.due>now&&c.s.due<=now+20*MIN);
  return{learn,rev,fresh,ahead,all:[...learn,...rev,...fresh,...ahead]};
}

/* ---------- Simulateur : déroulé d'un coup, montants en bb ---------- */
const SEAT=['LJ','HJ','CO','BU','SB','BB'],STREET=['Préflop','Flop','Turn','River'],NCARD=[0,3,4,5];
const r2=x=>Math.round(x*100)/100,bb=x=>String(r2(x)).replace('.',',');
// Rejoue tout le coup depuis le début : rien n'est calculé ailleurs, donc défaire = retirer la dernière action
function playHand(H){
  const seats=[H.me,...H.vs],live=new Set(seats),all=new Set(),inv={},log=[[],[],[],[]],pots=[];
  let s=0,put={SB:.5,BB:1},bet=1,acted=new Set(),last=-1,rise=0,pot=r2(1.5+H.ante),end='',win='';
  const order=()=>s?[...SEAT.slice(4),...SEAT.slice(0,4)]:SEAT,rem=p=>r2(H.stack-(inv[p]||0)-(put[p]||0));
  const turn=()=>{
    if(end)return'';const L=order(),can=[...live].filter(p=>!all.has(p));
    for(let i=1;i<=6;i++){const p=L[(last+i+6)%6];if(live.has(p)&&!all.has(p)&&((put[p]||0)<bet||(!acted.has(p)&&can.length>1)))return p}
    return'';
  };
  // Tour de mises terminé : fin du coup, ou rue suivante dès que ses cartes sont là
  const settle=()=>{
    while(!end&&(live.size<2||!turn())){
      if(live.size<2){win=[...live][0];const v=Object.entries(put).filter(([p])=>p!==win).map(x=>x[1]);pot=r2(pot-Math.max(0,(put[win]||0)-Math.max(0,...v)));pots[s]=pot;end='win';return}
      pots[s]=pot;
      if(s===3){end='show';return}
      if(H.board.length<NCARD[s+1])return;
      for(const p in put)inv[p]=r2((inv[p]||0)+put[p]);
      s++;put={};bet=0;acted=new Set();last=-1;rise=0;
    }
  };
  settle();let used=0;
  for(const a of H.acts){
    const p=turn();if(!p||p!==a.p)break;
    const was=put[p]||0,cap=r2(was+rem(p));let t;
    if(a.a==='f'){live.delete(p);t='fold'}
    else if(a.a==='c'){
      const to=Math.min(bet,cap);
      t=bet===was?'check':s||rise?'call '+bb(to):'limp';
      put[p]=to;pot=r2(pot+to-was);if(to>=cap&&to>was){all.add(p);t='call all-in '+bb(to)}
    }else{
      const to=Math.min(r2(a.to),cap);if(!(to>bet))break;
      t=to>=cap?'all-in '+bb(to):s?(bet?'relance à '+bb(to):'mise '+bb(to)+' ('+Math.round((to-was)/pot*100)+' % du pot)'):rise?(rise+2)+'-bet '+bb(to):'open '+bb(to);
      pot=r2(pot+to-was);put[p]=to;bet=to;rise++;acted=new Set();if(to>=cap)all.add(p);
    }
    acted.add(p);last=order().indexOf(p);log[s].push({p,t});used++;settle();
  }
  const p=turn(),was=put[p]||0;
  return{s,pot,pots,log,put,bet,rise,live,all,end,win,used,turn:p,rem,need:!end&&!p?NCARD[s+1]:0,call:p?r2(Math.min(bet-was,rem(p))):0,cap:p?r2(was+rem(p)):0};
}
// Tailles proposées : [libellé, total à mettre]
function sizes(P){
  const t=x=>Math.round(x*10)/10,x=n=>String(n).replace('.',',');
  const L=P.s?P.bet?[2.5,3,4].map(m=>['×'+x(m),t(P.bet*m)]):[25,33,50,75,100,150].map(q=>[q+' %',t(P.pot*q/100)]):P.rise?[2.5,3,3.5,4].map(m=>['×'+x(m),t(P.bet*m)]):[2,2.2,2.5,3,4].map(v=>['',v]);
  return L.filter(([,v])=>v>P.bet&&v<P.cap);
}
// Combos encore possibles une fois les cartes du board retirées
function left(h,dead){
  const has=(r,s)=>!dead.includes(r+s),S=[...'shdc'],a=S.filter(s=>has(h[0],s)),b=S.filter(s=>has(h[1],s)),both=a.filter(s=>b.includes(s)).length;
  return h.length===2?a.length*(a.length-1)/2:h[2]==='s'?both:a.length*b.length-both;
}
// Annotations : le numéro est enregistré avec la main (« AKs:4 »), donc ne jamais réordonner. 0 = dans la range, sans couleur
const TAGS=[['',''],['v','Quinte'],['v','Double paire'],['v','Over paire'],['v','Top paire'],['v','Seconde paire'],['v','Autre value'],['b','Set mining'],['b','Quinte mining'],['b','Flush mining'],['b','Over cards'],['b','Autre bluff']].map(([g,n])=>({g,n}));
const packTags=s=>owned(s).map(h=>s[h]?h+':'+s[h]:h).join(' ');
// Range de l'adversaire sur une rue : la sienne, sinon celle de la rue d'avant, couleurs comprises
const selAt=(H,p,s)=>{for(;s>=0;s--){const x=H.r[p]?.[s];if(x!==undefined)return Object.fromEntries((x?x.split(' '):[]).map(t=>{const[h,k]=t.split(':');return[h,TAGS[k]?+k:0]}))}return{}};
const rangeAt=(H,p,s)=>owned(selAt(H,p,s));
// Pinceau « Range » : ajoute ou retire des mains sans toucher aux couleurs des autres.
// Pinceau de couleur : ne colorie que des mains déjà dans la range ; retoucher enlève la couleur, pas la main
function tagBottom(sel,h,k){
  const from=owned(sel).filter(x=>!k||sel[x]===k),n=tapBottom(toSel([from]),h,0);
  return Object.fromEntries((k?owned(sel):owned(n)).map(x=>[x,k?n[x]!==undefined?k:sel[x]===k?0:sel[x]:sel[x]??0]));
}
function tagHand(sel,h,k,on){
  const s={...sel};
  if(!k){if(on)s[h]??=0;else delete s[h]}else if(s[h]!==undefined){if(on)s[h]=k;else if(s[h]===k)s[h]=0}
  return s;
}
const tagOn=(sel,h,k)=>k?sel[h]!==k:sel[h]===undefined;
// Enregistre une rue. Les rues suivantes déjà dessinées suivent : main ajoutée ici = ajoutée après, foldée ici = foldée après
function keepRange(H,p,st,sel){
  const was=selAt(H,p,st),mine={...H.r[p],[st]:packTags(sel)};
  for(let t=st+1;t<4;t++)if(mine[t]!==undefined){
    const x=selAt(H,p,t);HANDS.forEach(h=>{if(sel[h]===undefined)delete x[h];else if(was[h]===undefined)x[h]??=sel[h]});mine[t]=packTags(x);
  }
  return{...H.r,[p]:mine};
}
// Retour en arrière : les ranges des rues qui n'existent plus sont oubliées, la rue repartira de la précédente
const dropAfter=(r,s)=>Object.fromEntries(Object.entries(r).map(([p,x])=>[p,Object.fromEntries(Object.entries(x).filter(([t])=>+t<=s))]));
// Tire n cartes au hasard parmi celles qui ne sont pas déjà sorties
function drawCards(out,n,rnd=Math.random){
  const D=[...R].flatMap(r=>[...'shdc'].map(s=>r+s)).filter(c=>!out.includes(c)),L=[];
  while(L.length<n&&D.length)L.push(...D.splice(rnd()*D.length|0,1));
  return L;
}
