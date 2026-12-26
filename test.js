const fs=require('fs'),A=require('assert');
new Function('A',fs.readFileSync(__dirname+'/logic.js','utf8')+`
const n=t=>notation(parse(t).set),eq=A.strictEqual;
eq(HANDS.length,169);eq(new Set(HANDS).size,169);eq(count(HANDS),1326);
eq(n('22+'),'22+');eq(count(parse('22+').set),78);
eq(n('A9s+ a5s-A2s,KQo 99 - 66'),'99-66, A9s+, A5s-A2s, KQo');
eq(n('T9s-65s'),'T9s, 98s, 87s, 76s, 65s');eq(n('AK'),'AKs, AKo');eq(n('KA'),'AKs, AKo');eq(n('1010+'),'TT+');
eq(n('AKs:1,AQs:0.3,AJs:0.5'),'AKs, AJs');
A.deepStrictEqual(parse('AKs foo AhKh A5s-K4o AAs').bad,['foo','AhKh','A5s-K4o','AAs']);
for(let k=0;k<500;k++){const s=HANDS.filter(()=>Math.random()<.4),r=parse(notation(s));eq(r.bad.length,0);A.deepStrictEqual([...r.set].sort(),s.sort())}
const O=(...x)=>toSel(x.map(y=>parse(y).set)),N=(s,k)=>notation(owned(s,k));
let s=tapBottom({}, 'A9s');eq(N(s),'A9s+');s=tapBottom(s,'JJ');s=tapBottom(s,'A5s');s=tapBottom(s,'AQs');eq(N(s),'JJ+, AQs+');s=tapBottom(s,'AQs');eq(N(s),'JJ+');
eq(N(tapBottom(O('ATs+,A5s-A2s'),'A2s')),'ATs+');
s=tapBottom(O('QQ+, A5s-A4s'),'22',1);s=tapBottom(s,'A2s',1);eq(N(s,0),'QQ+, A5s-A4s');eq(N(s,1),'JJ-22, A6s+, A3s-A2s');
eq(N(tapBottom(s,'77',1),1),'JJ-77, A6s+, A3s-A2s');eq(N(tapBottom(s,'A2s',1),1),'JJ-22');eq(N(tapBottom(s,'A2s',1),0),'QQ+, A5s-A4s');
s=tapBottom(O('','22+'),'QQ',0);eq(N(s,0),'QQ+');eq(N(s,1),'JJ-22');
let c=check(O('AA'),O('AA,KK'));eq(c.score,50);eq(c.grade,1);eq(check({},{}).score,100);
c=check(O('AA,QQ','KK'),O('AA','QQ,JJ'));eq([c.ok,c.extra,c.miss,c.swap].join('|'),'AA|KK|JJ|QQ');eq(c.score,25);
let P=parseActs('3-bet = QQ+, AK / Call = JJ-22, AQs:0.6');eq(P.bad.length,0);eq(P.acts[1].n,'Call');eq(notation(P.acts[1].h),'JJ-22, AQs');
eq(parseActs('3-bet = QQ+ / Call = QQ-22').bad.join(),'QQ dans deux actions');eq(parseActs('22+').bad.length,0);eq(parseActs('22+ / A9s').bad.length,2);
P=parseActs('LJ = 55+, A9s+ > HJ = 22+, A5s+ > CO = A2s+');eq(P.bad.length,0);eq(P.seq,true);eq(notation(P.acts[1].h),'44-22, A8s-A5s');eq(notation(P.acts[2].h),'A4s-A2s');
{const s=toSel(P.acts.map(a=>a.h)),c=checkStep(toSel([[],['44','33','KQs']]),s,1);eq(c.miss.join(),'A8s,A7s,A6s,A5s,22');eq(c.extra.join(),'KQs');eq(totalSteps([check({AA:0},{AA:0}),c]).score,Math.round(18/(18+16+6+4)*100))}
const now=new Date(2026,11,22,12).getTime();let k=schedule(NEW,3,now);eq(k.st,'learn');eq(delay(k,now),'10 min');
k=schedule(k,3,now);eq(delay(k,now),'1 j');eq(k.due,new Date(2026,11,23,4).getTime());
let iv=[];for(let t=k.due,i=0;i<6;i++){k=schedule(k,3,t);iv.push(k.ivl);t=k.due}console.log('intervalles Bien:',iv.join(' '));
for(const st of [{...NEW},{...NEW,st:'review',ivl:1,due:now},{...NEW,st:'review',ivl:20,due:now}]){const d=[1,2,3,4].map(g=>schedule(st,g,now).due);A(d[0]<d[1]&&d[1]<d[2]&&d[2]<d[3],d.join())}
k=schedule({...NEW,st:'review',ivl:20,due:now},1,now);eq(k.st,'relearn');eq(k.lapses,1);
eq(dayKey(new Date(2026,11,22,2).getTime()),'2026-12-21');
const cs=[{t:1,s:NEW},{t:2,s:NEW},{t:3,s:{...NEW,st:'review',due:now-1}},{t:4,s:{...NEW,st:'learn',due:now+5*MIN}}];
eq(queue(cs,now,1).all.map(x=>x.t).join(),'3,1,4');
for(const t of ['55+, A2s+, K9s+, QTs+, JTs, T9s, 98s, ATo+, KJo+','44+, A2s+, K7s+, Q9s+, J9s+, T9s, 98s, 87s, 76s, ATo+, KTo+, QJo','22+, A2s+, K4s+, Q8s+, J8s+, T8s+, 97s+, 87s, 76s, 65s, A8o+, KTo+, QTo+, JTo','22+, A2s+, K2s+, Q3s+, J5s+, T6s+, 96s+, 85s+, 75s+, 64s+, 54s, A3o+, K8o+, Q9o+, J9o+, T9o','22+, A2s+, K3s+, Q5s+, J7s+, T7s+, 97s+, 86s+, 75s+, 65s, 54s, A5o+, K9o+, QTo+, JTo'])console.log(pct(count(parse(t).set)));
eq(tints(['Raise','Call','All-in'],'').join(),'8,9,10');eq(tints(['3-bet','4-bet','Shove'],'').join(),'8,0,10');eq(tints([''],'Open CO',true).join(),'8');eq(tints([''],'BB call vs BU').join(),'9');eq(tints([''],'Mémo').join(),'0');
{const c=checkMove({AA:0,KK:1,'22':0},{AA:0,KK:0,'33':0},{AA:0,QQ:0});eq([c.ok,c.swap,c.extra,c.miss].map(x=>x.join()).join('|'),'QQ|KK|22|33');eq(c.score,25);eq(checkMove({AA:0},{AA:0},{AA:0}).score,100)}
{const n0=1e12,C=[['a','review',n0+5],['b','new',0],['c','review',n0-5],['d','learn',n0-1]].map(([id,st,due])=>({id,s:{st,due}}));eq(runOrder(C,n0,()=>.5).join(),'c,d,b,a');eq(early(C[0].s,n0),true);eq(early(C[1].s,n0),false);eq(early(C[2].s,n0),false)}
{const H=(o,acts=[],board=[])=>playHand({me:'CO',vs:['BB'],stack:100,ante:1,board,...o,acts:acts.map(x=>{const[p,a]=x.split(':');return{p,a:a[0],...(a[1]?{to:+a.slice(1)}:{})}})}),F=['As','Kd','7h'];
let P=H({});eq([P.turn,P.pot,P.call,P.cap].join(),'CO,2.5,1,100');
P=H({},['CO:r2.5']);eq([P.turn,P.pot,P.call].join(),'BB,5,1.5');
P=H({},['CO:r2.5','BB:c']);eq([P.turn,P.pot,P.need,P.pots[0]].join(),',6.5,3,6.5');
P=H({},['CO:r2.5','BB:c'],F);eq([P.s,P.turn,P.call,P.rem('BB')].join(),'1,BB,0,97.5');
P=H({},['CO:r2.5','BB:c','BB:c','CO:r3.3','BB:r10','CO:c'],F);eq([P.pot,P.need,P.log[1].map(a=>a.t).join('/')].join('|'),'26.5|4|check/mise 3,3 (51 % du pot)/relance à 10/call 10');
P=H({},['CO:r2.5','BB:r9','CO:r22','BB:f']);eq([P.end,P.win,P.pot,P.log[0].map(a=>a.t).join('/')].join('|'),'win|CO|19.5|open 2,5/3-bet 9/4-bet 22/fold');
P=H({me:'SB'},['SB:c']);eq([P.turn,P.call,P.pot].join(),'BB,0,3');P=H({me:'SB'},['SB:c','BB:c'],F);eq([P.turn,P.pot].join(),'SB,3');
P=H({me:'BB',vs:['CO','BU']},['CO:r2.5','BU:c','BB:c','BB:c','CO:c','BU:r4','BB:f'],F);eq([P.turn,P.pot,P.call].join(),'CO,13,4');
P=H({stack:20},['CO:r20','BB:c']);eq([P.turn,P.need,P.pot].join(),',3,41.5');P=H({stack:20},['CO:r20','BB:c'],[...F,'2c','3c']);eq([P.end,P.s,P.pot].join(),'show,3,41.5');
P=H({me:'BU',vs:['SB','BB'],stack:20},['BU:r20','SB:f']);eq([P.turn,P.call,P.pot].join(),'BB,19,22.5');
P=H({},['BB:c','CO:c']);eq(P.used,0);P=H({},['CO:r2.5','BB:c','BB:c','CO:c','BB:c','CO:c','BB:r5','CO:f'],[...F,'2c','3c']);eq([P.end,P.win,P.pot].join(),'win,BB,6.5');
eq(sizes(H({})).length,5);eq(sizes(H({},['CO:r2.5','BB:c'],F)).map(x=>x[1]).join(),'1.6,2.1,3.3,4.9,6.5,9.8');
eq(left('AA',F),3);eq(left('AKs',F),2);eq(left('AKo',F),7);eq(left('QQ',F),6);eq(left('T9o',[]),12);eq(HANDS.reduce((a,h)=>a+left(h,F),0),49*48/2);
const G={r:{BB:{0:'AA KK',2:''}}};eq(rangeAt(G,'BB',1).join(),'AA,KK');eq(rangeAt(G,'BB',3).length,0);eq(rangeAt(G,'CO',0).length,0);
const T={r:{BB:{0:'AA:3 KK AKs:10'}}},q=selAt(T,'BB',2);eq(packTags(q),'AA:3 AKs:10 KK');eq(packTags(selAt({r:{BB:{0:'AA:99'}}},'BB',0)),'AA');
let g=toSel([parse('99+, A9s+').set]);g=tagBottom(g,'JJ',3);eq(owned(g,3).join(),'AA,KK,QQ,JJ');g=tagBottom(g,'77',0);eq([g['77'],g.JJ].join(),'0,3');g=tagHand(g,'QQ',3,tagOn(g,'QQ',3));eq(g.QQ,0);eq(tagHand(g,'72o',3,true)['72o'],undefined);g=tagHand(g,'KK',0,tagOn(g,'KK',0));eq(g.KK,undefined);
const all=owned(g);g=tagBottom(g,'A2s',4);eq(owned(g).join(),all.join());eq(g.ATs,4);
const K={r:{BB:{0:'AA KK QQ',1:'AA:3 KK'}}};let k=keepRange(K,'BB',0,toSel([['AA','QQ','JJ']]));eq(k.BB[1],'AA:3 JJ');eq(k.BB[0],'AA QQ JJ');eq(keepRange(K,'BB',1,{AA:0}).BB[0],'AA KK QQ');eq(JSON.stringify(dropAfter(K.r,0)),'{"BB":{"0":"AA KK QQ"}}')}
{const o=['As','Kd'],all=drawCards(o,60);eq(all.length,50);eq(new Set([...all,...o]).size,52);eq(drawCards([],3).length,3);eq(drawCards(o,1,()=>.9999).join(),'2c')}
for(const[n,d]of[['Opens 75 BB','75'],['LJ 20-25bb','20-25'],['open 2,5 bb à 40 bb','40'],['open 2.5bb',''],['SB vs BB','']])eq(depthOf({name:n}),d);
const sr=(name,h,cat='')=>({id:name,name,cat,t:1,acts:[{n:'',h}]});
for(const[n,p]of[['Open CO 75 bb','CO'],['UTG 100bb','UTG'],['RFI UTG+1','UTG+1'],['BTN 75bb','BU'],['BB vs open CO',''],['HJ 3-bet',''],['CO mémo','']])eq(openPos(sr(n,[])),p);
const bk=openBook([{id:'a',name:'T 75 bb',cat:'',t:2,seq:true,acts:[{n:'LJ',h:['AA']},{n:'BTN',h:['KK']},{n:'SB',h:['QQ']}]},{...sr('Open UTG 75 bb',['AA','72o'])},{...sr('Open LJ 75 bb',['KK'])},{...sr('Open CO 40 bb',['AA'])}]);
eq(bk.map(e=>e.label).join(),'75 bb,40 bb');eq(bk[0].pos.map(p=>p.n+':'+p.h).join(' '),'UTG:AA,72o LJ:AA BU:AA,KK');eq(bk[0].clash.join(),'LJ');eq(bk[0].none.join(),'HJ,CO');eq(bk[0].src.length,2);eq(sixMax(['UTG','HJ']).join(),'LJ,HJ');eq(sixMax(['UTG','UTG+1','LJ']).join(),'UTG,UTG+1,LJ');{const r=sr('Open CO 12 bb',['AA']);r.acts.push({n:'All-in',h:['KK']});eq(openBook([r])[0].pos[0].h.join(),'AA,KK')}
eq(openBook([sr('Open UTG 100 bb',['AA'])])[0].pos[0].n,'LJ');
console.log('OK')`)(A);
