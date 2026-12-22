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
function queue(cards,now,newLeft){
  const by=(a,b)=>a.s.due-b.s.due,L=cards.filter(c=>/learn/.test(c.s.st)).sort(by);
  const learn=L.filter(c=>c.s.due<=now),rev=cards.filter(c=>c.s.st==='review'&&c.s.due<=now).sort(by);
  const fresh=cards.filter(c=>c.s.st==='new').sort((a,b)=>a.t-b.t).slice(0,Math.max(0,newLeft));
  const ahead=L.filter(c=>c.s.due>now&&c.s.due<=now+20*MIN);
  return{learn,rev,fresh,ahead,all:[...learn,...rev,...fresh,...ahead]};
}
