// Lecture d'une image de range, entièrement sur l'appareil : trouver la grille 13×13, puis lire les couleurs.
// img = {width, height, data RGBA}
function findGrid(img){
  const{width:w,height:h,data:d}=img,V=new Float32Array((h+1)*w),H=new Float32Array((w+1)*h);
  const diff=(i,j)=>Math.min(1,(Math.abs(d[i]-d[j])+Math.abs(d[i+1]-d[j+1])+Math.abs(d[i+2]-d[j+2]))/70);
  // Sommes cumulées des contours verticaux (par colonne) et horizontaux (par ligne)
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    V[(y+1)*w+x]=V[y*w+x]+(x<w-1?diff(i,i+4):0);
    H[y*(w+1)+x+1]=H[y*(w+1)+x]+(y<h-1?diff(i,i+w*4):0);
  }
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const prof=(n,f)=>{const p=Float32Array.from({length:n},(_,i)=>f(i));return p.map((v,i)=>Math.max(v,p[i-1]||0,p[i+1]||0))};
  const cols=(a,b)=>{a=clamp(Math.round(a),0,h-1);b=clamp(Math.round(b),a+1,h);return prof(w,x=>(V[b*w+x]-V[a*w+x])/(b-a))};
  const rows=(a,b)=>{a=clamp(Math.round(a),0,w-1);b=clamp(Math.round(b),a+1,w);return prof(h,y=>(H[y*(w+1)+b]-H[y*(w+1)+a])/(b-a))};
  // Peigne de 14 traits réguliers : fort sur les traits, faible au milieu des cases
  const comb=(P,n,lo,hi)=>{
    let best={s:-9,o:0,p:1};hi=Math.min(hi,(n+3)/13);
    for(let p=lo;p<=hi;p+=.125)for(let o=-2;o<=n+1-13*p;o++){
      let a=0,c=0,m=0;
      for(let k=0;k<14;k++){const x=Math.round(o+k*p);if(x>1&&x<n-2){a+=P[x];c++}if(k<13)m+=P[Math.round(o+(k+.5)*p)]||0}
      const s=c<12?-9:a/c-.02*(14-c)-.4*m/13;
      if(s>best.s)best={s,o,p};
    }
    return best;
  };
  // Sans bordures : 13 colonnes de texte régulières, creuses entre les cases
  const text=(P,n,lo,hi)=>{
    let best={s:-9,o:0,p:1};hi=Math.min(hi,(n+3)/13);const C=new Float32Array(n+1);for(let i=0;i<n;i++)C[i+1]=C[i]+P[i];
    const mean=(a,b)=>{a=clamp(Math.round(a),0,n-1);b=clamp(Math.round(b),a+1,n);return(C[b]-C[a])/(b-a)};
    for(let p=lo;p<=hi;p+=.125)for(let o=-2;o<=n+1-13*p;o++){
      let a=0,b=0;for(let k=0;k<13;k++){a+=mean(o+(k+.3)*p,o+(k+.7)*p);b+=mean(o+(k-.12)*p,o+(k+.12)*p)}
      const s=(a-b)/13;if(s>best.s)best={s,o,p};
    }
    return best;
  };
  const all=[];const min=Math.max(6,Math.min(w,h)*.3/13),W=[[0,1],[0,.5],[.25,.75],[.5,1],[0,.34],[.33,.67],[.66,1]];
  let wide=false; // cases nettement plus larges que hautes, texte dans le coin (GTO Wizard)
  const run=(F,a,b)=>{
    let X=F(cols(a*h,b*h),w,min,w),Y;
    for(let i=0;i<2;i++){
      Y=F(rows(X.o,X.o+13*X.p),h,Math.max(min*.5,X.p*(wide?.5:.62)),X.p*1.45);
      X=F(cols(Y.o,Y.o+13*Y.p),w,Math.max(min*.5,Y.p*.69),Y.p*(wide?2:1.6));
    }
    const g={x:X.o+.5,y:Y.o+.5,w:13*X.p,h:13*Y.p};
    if(!all.some(q=>!!q.wide===wide&&Math.abs(q.x-g.x)+Math.abs(q.y-g.y)+Math.abs(q.w-g.w)+Math.abs(q.h-g.h)<3))all.push(wide?{...g,wide}:g);
  };
  for(const[a,b]of W)run(comb,a,b);
  all.forEach(g=>g.fit=cellFit(img,g));
  // Le mode texte ne sert que si les traits n'ont rien donné de net
  if(Math.max(...all.map(g=>g.fit))<.85){for(const[a,b]of W.slice(0,4))run(text,a,b);all.forEach(g=>g.fit??=cellFit(img,g))}
  if(Math.max(...all.map(g=>g.fit))<.74){wide=true;for(const[a,b]of W)run(comb,a,b);all.forEach(g=>{if(g.wide)g.fit=cellFit(img,g,true)})}
  const best=all.sort((a,b)=>b.fit-a.fit)[0];
  // Sans bordures, le peigne peut s'accrocher au texte : tester les décalages d'une demi-case et d'une case
  const P=best.w/13,Q=best.h/13,at=(a,b)=>({...best,x:best.x+a*P,y:best.y+b*Q});let top=best.fit+.015,out=best;
  for(const a of[0,-.5,.5,-1,1])for(const b of[0,-.5,.5,-1,1]){if(!a&&!b)continue;const f=cellFit(img,at(a,b),best.wide);if(f>top){top=f;out={...at(a,b),fit:f}}}
  return out;
}
// Note de 0 à 1 : dans une bonne case, le pourtour est uni et le texte est au centre, ou dans le coin haut gauche (GTO Wizard)
function cellFit(img,box,corner){
  const N=20,d=img.data;let sum=0;
  for(let i=0;i<169;i++){
    const m=new Map(),ring=[],mid=[];
    for(let a=2;a<N-2;a++)for(let b=2;b<N-2;b++){
      const tl=corner&&a<10&&b<11,edge=!tl&&(a<4||a>15||b<3||b>16),core=corner?tl:a>6&&a<13&&b>5&&b<14;if(!edge&&!core)continue;
      const x=Math.round(box.x+(i%13+(b+.5)/N)*box.w/13),y=Math.round(box.y+((i/13|0)+(a+.5)/N)*box.h/13);
      if(x<0||y<0||x>=img.width||y>=img.height)continue;
      const j=(y*img.width+x)*4;(edge?ring:mid).push(j);
      if(edge){const k=(d[j]>>4)<<8|(d[j+1]>>4)<<4|d[j+2]>>4,q=m.get(k);q?q.n++:m.set(k,{n:1,j})}
    }
    if(ring.length<60||mid.length<40)continue;
    let t=null;m.forEach(q=>{if(!t||q.n>t.n)t=q});
    const same=L=>L.filter(j=>Math.abs(d[j]-d[t.j])+Math.abs(d[j+1]-d[t.j+1])+Math.abs(d[j+2]-d[t.j+2])<48).length/L.length,ink=1-same(mid);
    sum+=same(ring)*(ink>.05&&ink<.85?1:.3);
  }
  return sum/169;
}
// OKLab : distances proches de la perception
function lab(r,g,b){
  const f=v=>(v/=255)<=.04045?v/12.92:((v+.055)/1.055)**2.4;r=f(r);g=f(g);b=f(b);
  const l=Math.cbrt(.4122*r+.5363*g+.0515*b),m=Math.cbrt(.2119*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);
  return[.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s];
}
const far=(a,b)=>Math.hypot((a[0]-b[0])*.7,a[1]-b[1],a[2]-b[2]),chroma=c=>Math.hypot(c[1],c[2]);
// Couleurs présentes dans la grille et part de chacune dans chaque case
function readCells(img,box){
  const N=22,cells=[],bins=new Map();
  for(let i=0;i<169;i++){
    const r=i/13|0,c=i%13,m=new Map();
    for(let a=0;a<N;a++)for(let b=0;b<N;b++){
      const x=Math.round(box.x+(c+.1+.8*(b+.5)/N)*box.w/13),y=Math.round(box.y+(r+.1+.8*(a+.5)/N)*box.h/13);
      if(x<0||y<0||x>=img.width||y>=img.height)continue;
      const j=(y*img.width+x)*4,k=(img.data[j]>>3)<<10|(img.data[j+1]>>3)<<5|img.data[j+2]>>3;
      m.set(k,(m.get(k)||0)+1);
    }
    cells.push(m);for(const[k,n]of m)bins.set(k,(bins.get(k)||0)+n);
  }
  const rgb=k=>[(k>>10&31)*8+4,(k>>5&31)*8+4,(k&31)*8+4],memo=new Map(),L=k=>{let v=memo.get(k);if(!v)memo.set(k,v=lab(...rgb(k)));return v};
  let pal=[];
  for(const[k,n]of[...bins].sort((a,b)=>b[1]-a[1])){
    const q=pal.find(p=>far(p.l,L(k))<.055);if(q)q.n+=n;else if(pal.length<40)pal.push({l:L(k),rgb:rgb(k),n});
  }
  const share=P=>cells.map(m=>{
    const s=P.map(()=>0);let t=0;
    for(const[k,n]of m){let b=-1,bd=.09;P.forEach((p,i)=>{const e=far(p.l,L(k));if(e<bd){bd=e;b=i}});if(b>=0){s[b]+=n;t+=n}}
    return s.map(v=>t?v/t:0);
  });
  // Ne garder que les fonds de case : le texte et les bordures ne dominent jamais une case
  const top=S=>{const c=S[0].map(()=>0);S.forEach(s=>{const m=Math.max(...s);if(m>0)c[s.indexOf(m)]++});return c};
  let c=top(share(pal));pal=pal.map((p,i)=>({...p,c:c[i]})).filter(p=>p.c).sort((a,b)=>b.c-a.c).slice(0,24);
  let S=share(pal);c=top(S);
  return{pal:pal.map((p,i)=>({rgb:p.rgb,l:p.l,c:c[i]})),share:S};
}
// Rôle de chaque couleur : -1 = fold, sinon numéro d'action
function guessRoles({pal,share}){
  const at=h=>{const s=share[HANDS.indexOf(h)];return s.indexOf(Math.max(...s))};
  const mode=L=>{const n={};L.forEach(h=>n[at(h)]=(n[at(h)]||0)+1);return+Object.keys(n).sort((a,b)=>n[b]-n[a])[0]};
  const aa=at('AA'),fold=new Set([mode(['72o','82o','92o','32o','42o','62o','73o'])]),st=mode(['32s','42s','72s','82s','62s']);
  if(st!==aa)fold.add(st);
  const grey=i=>chroma(pal[i].l)<.045,col=pal.map((_,i)=>i).filter(i=>!fold.has(i)&&!grey(i));
  pal.forEach((_,i)=>{if(grey(i)&&(col.length||i!==aa))fold.add(i)});
  const hue=i=>(Math.atan2(pal[i].l[2],pal[i].l[1])*180/Math.PI+360)%360;
  // Certains logiciels teintent la même action autrement selon paire, suited ou offsuit :
  // deux teintes voisines qui ne partagent aucune de ces familles sont la même action
  const fam=i=>new Set(HANDS.filter(h=>at(h)===i).map(h=>h[2]||'p'));
  let G=pal.map((_,i)=>i).filter(i=>!fold.has(i)).map(i=>({m:[i],c:pal[i].c,f:fam(i),h:hue(i),l:pal[i].l[0],g:grey(i)}));
  for(;;){
    let b=null;
    G.forEach((x,i)=>G.slice(i+1).forEach(y=>{const d=Math.abs((x.h-y.h+540)%360-180);if(!x.g&&!y.g&&d<42&&Math.abs(x.l-y.l)<.2&&![...x.f].some(t=>y.f.has(t))&&(!b||d<b.d))b={x,y,d}}));
    if(!b)break;
    const{x,y}=b,z=x.c>=y.c?x:y;G=G.filter(q=>q!==x&&q!==y);G.push({...z,m:[...x.m,...y.m],c:x.c+y.c,f:new Set([...x.f,...y.f])});
  }
  // Rouges d'abord (relances), puis verts (calls), puis le reste
  const kind=g=>g.g?3:g.h<75||g.h>340?0:g.h>=105&&g.h<200?1:2;
  G.sort((a,b)=>kind(a)-kind(b)||(a.l<.45)-(b.l<.45)||b.c-a.c); // rouge sombre = all-in, après les raises
  const roles=pal.map(()=>-1),order=nested(G.map(g=>HANDS.filter(h=>g.m.includes(at(h)))));
  if(order)G=order.map(i=>G[i]);
  const names=order?positions(G.length):[];
  G.forEach((g,k)=>{
    const j=k<MAX?k:MAX-1;g.m.forEach(i=>roles[i]=j);
    if(!order&&k<MAX){const n=kind(g)===0&&g.l<.45?'All-in':['Raise','Call'][kind(g)];names.push(n&&!names.includes(n)?n:'Action '+(k+1))}
  });
  return{roles,names,seq:!!order};
}
// n positions qui finissent au bouton, comme une table d'opens (5 couleurs en 6-max : LJ à SB)
const positions=n=>n===5?POS.slice(3,8):n>7?POS.slice(0,n):POS.slice(7-n,7);
// Table d'opens par position ? Au moins 3 couleurs, rangées de la plus forte à la plus faible sur presque chaque ligne
function nested(L){
  if(L.length<3||L.length>MAX)return null;
  const of={};L.forEach((l,k)=>l.forEach(h=>of[h]=k));
  const w=L.map(()=>L.map(()=>0)),lines=[line('AA'),...['s','o'].flatMap(t=>[...R.slice(0,12)].map(x=>line(x+'2'+t)))];
  for(const l of lines)for(let i=0;i<l.length;i++)for(let j=i+1;j<l.length;j++){const a=of[l[i]],b=of[l[j]];if(a!==undefined&&b!==undefined&&a!==b)w[a][b]++}
  const win=L.map((_,a)=>L.reduce((n,_,b)=>n+Math.sign(w[a][b]-w[b][a]),0)),o=L.map((_,i)=>i).sort((a,b)=>win[b]-win[a]);
  let good=0,bad=0;o.forEach((a,i)=>o.slice(i+1).forEach(b=>{good+=w[a][b];bad+=w[b][a]}));
  return bad<=.04*(good+bad)?o:null;
}
// Couleurs + rôles → sélection, et cases où deux couleurs se partagent la main
function toRange({share},roles){
  const sel={},doubt=[];
  share.forEach((s,i)=>{
    const t={};s.forEach((v,j)=>t[roles[j]]=(t[roles[j]]||0)+v);
    const o=Object.entries(t).sort((a,b)=>b[1]-a[1]);
    if(!o.length||!o[0][1]){doubt.push(HANDS[i]);return}
    if(+o[0][0]>=0)sel[HANDS[i]]=+o[0][0];
    if(o[0][1]<.72)doubt.push(HANDS[i]);
  });
  return{sel,doubt};
}
