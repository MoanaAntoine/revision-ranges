// Bandeau sombre au-dessus de la grille (GTO Wizard) : profondeur après « MTT Avg. », position en vert pâle.
// Lecture sur l'appareil : chaque caractère est comparé à un modèle 8×12 (police Inter), précédé de largeur/hauteur en %.
const GLYPHS='074:02aeea201dfccfc17f900af6cf2003fbee0000fefd0000dffd0000dfee0000eecf2003fb7f900af71dfbbfd103bffb20 143:005cfffe6cffeffeffb57ffe93007ffe00007ffe00007ffe00007ffe00007ffe00007ffe00007ffe00007ffe00007ffe 268:04beeb305ffcdff4cf6008fbba1003fd000006fb00002df40002df70002df80002df80002df90000dffcccccefffffff 371:04beeb304efbbfe2af6008f8451005f900002bf5003dee60002acfc3000006fc540001efef4005fd7ffbbff606cffc60 478:0001dfb00007ffb0002edfb0009f6fb003ea1fb00af31fb04f901fb0be312fb1ffeeeffebbbbbfeb00002fb000002fb0 569:5ffffff76fdbbbb58f7000009f500000af9cdb50cfeabff5352008fc000001ff660002ffdf6008fb6ffcdfe405cffb30 672:019deb400bfdcfe36fa107fabf300154ed29ba30fdcddfe3ffa108faff3001eedf2001ee8f7006fb2dfbafe403bffc40 769:fffffffebbbbbcfe000008fa00002ef300008fa00001ef300008fa00001df400007fa00001df400007fa00001df40000 872:04beeb303efabfd29f7008f79f4006f85fa11bf307feee603dfbbfc2cf5007fafe0002feef3005fd8fd99ef607dffc60 972:05cfea205ffbcfc1cf5009f7fd0003fbfd0004fdcf601afe5ffcdcee05bc93ec440004f9cf501bf55febdfa006dfe910 A94:002ff200005ff500009cd90000d9ad0002f67f2005f34f6009f00ea00deaaed02feeeef25f5114f69f1001fadc0000ce B74:fffffd50febbcfe3fd0009f8fd0006f8fd002be3ffeefe50fe99aee4fd0005fbfd0001eefd0005fdffccdff7fffffd70 C86:019eeb301bfedfe26fa106f9be2000cdeb000012f9000000f9000000eb000011be1000bd7f9106f91cfdcfe202aefb30 D82:ffffe810feccefa0fa002bf5fa0002fbfa0000cefa0000affa0000affa0000cefa0003fafa003cf5feddff90ffffc700 E65:ffffffffffcbbbbbff300000ff300000ff411111fffeefe8ffccccc7ff300000ff300000ff300000ffdcccccffffffff F64:ffffffffffcbbbbbff300000ff300000ff300000ffa99994fffffff7ff644442ff300000ff300000ff300000ff300000 G86:019eeb300bfedfd26fa107f9be2000bbeb000000f9003444f9009fffeb0047bfbe1000be7f9005fa1cfdcfe302aefc40 H82:fa0000affa0000affa0000affa0000affb2222bffffffffffebbbbeffa0000affa0000affa0000affa0000affa0000af I17:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff J64:000004ff000004ff000004ff000004ff000004ff000004ff000004ff551004ffff4004ffdf9009fc6ffccff506cffc50 K83:fa0009f8fa005fc1fa02ee30fa0bf600fa7f9000fbef6000ffeee100ff57f800fb01de20fa006f90fa000cf3fa0005fb L62:ff500000ff500000ff500000ff500000ff500000ff500000ff500000ff500000ff500000ff500000ffdcccccffffffff M106:ff2002ffff5005fffe9009effbc00cbff9f22f9ff6f55f6ff5d88d5ff5aaa95ff56dd65ff53ff35ff50dd05ff50aa05f N84:ff3000bfffa000bffef300bffbea00bffa9f30bffa3fa0bffb0af3bffb03f9bffb00aebffb003ffffb000afffb0003ff O89:02aeea100bfddfb06f8119f6bd1001ebea0000aef800009ff800009fea0000aebd1001eb6f8008f61cfddfc102bffa20 P72:fffffd50ffbbdff5fe0007fcfe0001fffe0001fffe0008fcffddefe4ffdddb40fe000000fe000000fe000000fe000000 Q83:02aeea101cfccfc17f7007f6cc0000dcf90000aef800009ff900009fdc0281cd9f40cbf82ee9bfd204cffec1000332e7 R76:fffffc30febbdfd2fd001af7fd0005fafd0006f9fd335df6ffffffa0fe99fd10fd00af50fd004fc0fd000bf6fd0005fc S74:03beec502efcbff59f7004fbaf4000558fc400001cffd930016befe4000018fd870000dfdf4003fe6ffbbef806dffd70 T81:fffffffebbbeebbb000dd000000dd000000dd000000dd000000dd000000dd000000dd000000dd000000dd000000dd000 U80:fb0000cffb0000cffb0000cffb0000cffb0000cffb0000cffb0000cffb0000cffd0000eebf8118fb4efeefe304cffc30 V93:ec0000cdae1001fa6f4005f62f8008f20cb00bc009e11e9006f44f5002f77f2000ca9c00009dc900005ff500002ff200 W134:e409a03ec60bc05ca70dd07a891ed1986b3cc3a64c4ba5c42e6986e20e9769e10cb55cd00ae33eb008f11f9007d00d70 X91:8f5004f82eb00be108f44f8002eaae10008ff800002ff200004ff50000beeb0004f88f400be12eb05f7008f5ce1002ec Y90:ce1001ec6f7007f61dd00dd107f55f7002eaae20009ee900003ff300000cc000000bb000000bb000000bb000000bb000 Z74:efffffffbbbbbcfd00000bf400008f900002ed20000af600006fb00001df300008f800004fc10000cfdcccccefffffff a84:03adec502dfffff59fc42afb263004fe000138ff06beffff7ffda9ffef8103ffff2005ffef603cff9ffdecff1affb3dd b69:fe000000fe000000fe013100fe5dfe70fed9aff6ff6007fcfe1002fffd0001efff2003feff8009fbfecccff4db3cfd50 c88:019deb400bffffe35fe64bfabf8002ebef300020ff100000ff100000ef300020bf7001eb6fe53afb1cfffff402bffd50 d69:000000df000000df001310df07efd5df6ffa9defcf7006ffff2001effe1000dfef3002efbf9008ff4ffccdef05dfc3bd e89:029eea301cffffd17fc43bf8bf4003fcee3222eeffffffffffbbbbbbee100000cf4001637fc328fc1dffeff503bffd60 f48:0008dffb008ffca600cff10088eff884ddfffdd700cfe00000cfe00000cfe00000cfe00000cfe00000cfe00000cfe000 g67:05cec4dd5ffbbdfebf8008feff2002fefe1001feef3003feafb33bfe2dfffafe016852fe272004fd7fd88df706cffc60 h66:ff200000ff200000ff202200ff5cffa1ffdaaef9ff7007fdff2003ffff2003ffff2003ffff2003ffff2003ffff2003ff i20:6beffeb67dffffd700233200388888846ffffff66ffffff66ffffff66ffffff66ffffff66ffffff66ffffff66ffffff6 j24:002befd80017ab9500045553001cfff8001cfff8001cfff8001cfff8001cfff8001cfff8001cfff8448ffff5effeca40 k68:ff000000ff000000ff000121ff003ef5ff02df60ff1cf800ffbfa000ffffc000ff8df800ff04ff40ff007fd1ff000cfa l17:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff m138:d4d90ae3fbff7ffafd7fe7cef70bc06ff50aa05ff50aa05ff50aa05ff50aa05ff50aa05ff50aa05ff50aa05ff50aa05f n86:dc18ed60fe9ffff4ffd87efbff6006fdff3003feff2003ffff2003ffff2003ffff2003ffff2003ffff2003ffff2003ff o92:02aeea201cffffc16fd55df6bf6006fbef2002fefe1001effe1001efef2002fecf6006fc7fd44cf71dffffd103bffb30 p67:dc3cec50fedbbff5ff7008fbfe1002fefd0001effe1002ffff8009fbfedccff4fe3bec50fe000000fe000000fe000000 q67:05cec3bd5ffbbdefbf8007ffef2001effe1000dfff2001efbf9008ff4ffccdef05ceb3df000000df000000df000000df r56:ddd25cfefff7ffffffffe988fffc1000fff50000fff40000fff40000fff40000fff40000fff40000fff40000fff40000 s82:04beeb404effffe3afb22afacf600252afd520004effeb5004aefff700015cfd581004ffdf9129fd7ffeeff606dffd60 t47:02efe20002eff200abfffba8effffffb23eff42102eff20002eff20002eff20002eff20001eff40000affeca0018dffd u86:ff2003ffff2003ffff2003ffff2003ffff2003ffff2003ffff2003ffff2004ffff5007ffcfd68eff6ffff9ff07ee82cc v100:ef2002fdbf4005f97f7008f63fa00bf20dd01ec00af34f9006f67f5003f99f2000dbcc0000aee900006ff500003ff200 w145:e60aa06ec80bb08ca90dd09a8b1ee1b86d2dd2d64e4bb4e42f7997f20ea88ae00cd66dc00af44fa008f22f8006e11e60 x93:bf8007fb5fd10cf50cf65fc005fbaf6001cfed10006ff700008ff80002edee1008f99f701ef34fd17fa00bf7df5005fd y72:df2003fc8f6007f73fa00bf20ce12fb007f56f6003f9ae2000bdea00007ff500002fe100004fa00019df40004fe70000 z82:dffffffcdffffffc56668ff80000afc10004ff40001df800009fc10005ff40002dfa00009ff86666ffffffffffffffff +102:000ed000000ed000000ed000000ed000666ee665fffffffefffffffe666ee665000ed000000ed000000ed000000ed000'.split(' ').map(s=>{const[a,p]=s.slice(1).split(':');return{c:s[0],r:a/100,p:[...p].map(x=>parseInt(x,16)/15)}});
// Positions comparées en mot entier (20×10) : L et J se touchent souvent
const wordSet=t=>t.split(' ').map(s=>{const[c,a,p]=s.split(':');return{c,r:a/100,p:[...p].map(x=>parseInt(x,16)/15)}});
const SEATS=wordSet('UTG+1:410:a00a5ddd42dc1000004dc01c49e93abc800300cec01c00c01d12c00a018dc01c00c03b00300a001dc01c00c04903319d910dc01c00c0490ee1beb10dc01c00c03b03c00a000de13b00c01d11c00a000dbbc800c00bbb9004000d3ed200b003dd2000000b UTG+2:435:a0389ddb09e4000006e5b0396bc83eac00200c9bb0390580760c10a01b0bb0390580a30310a0010bb0390580b22318d9102ab0390580b29f3aeb2095b0390580a32a30a001d0d0580580860b20a00870bad505803e9c00400ea94eb0047009e500001eee UTG1:320:d102b2dddd905dd5008df103d19be961ebbe25eff103d004c007c00b675ff103d004c00a7002211ff103d004c00b5033201ff103d004c00b50cf901ff203d004c00a7028901fe406c004c007b00a701fad9e8004c002ebaf201f2cfb1003b0005ee7001e UTG2:348:c00678dddb05dc202dd3f007869ea81eacb09bbaf007800d206b01e2c22df007800d20970031102df007800d20a503310079f007800d20a50ef402d3f107800d209703c40990e30a700d206b01d23e20ac9f300d202eabc0bd982df7000c2005ed30beed UTG:266:d4005b0cddddb019ed60f5006d099dd9809eabf5f5006d000a9002f600bbf5006d000a9006e10024f5006d000a9007c00333f5006d000a9007c00efff5006d000a9006e0037fe800ac000a9002f5009c9f9af7000a9000ae9af61afe90000980001afe70 EP:156:ffffffff505ffffffc50ff977777205fe777aff6ff400000005fe00009fdff400000005fe00006feffdcccca005fe0002cfbffb99998005ffeeeffc2ff400000005fe9998510ff400000005fe0000000ffa88888305fe0000000ffffffff505fe0000000 MP:200:ffc00004ffa05ffffe81fff40009ffa05fb78cf9fce9001dcfa05f8001eefabe105f8fa05f8000dffb7f60ae4fa05f8005fcfb2fb2ea2fa05feeefe4fb0be6f62fa05fc99720fb06fce12fa05f800000fb01ef902fa05f800000fb009f402fa05f800000 LJ:136:ff8000000000000008ffff8000000000000008ffff8000000000000008ffff8000000000000008ffff8000000000000008ffff8000000000000008ffff8000000039930008ffff800000005ff6000affffd99999800bfe97aff8eeeeeeeec0018dffeb60 HJ:161:ff300003ff20000004ffff300003ff20000004ffff300003ff20000004ffff300003ff20000004ffffeeeeeeff20000004ffffa9999aff20000004ffff300003ff20892004ffff300003ff20df5005feff300003ff208fe88ef8ee200002ee2008dffd70 CO:188:018deea300004aeed7101cfc9aee4005eea9cfb18f90004ec02ee30009f7de100005616f800002fcfc000000008f500000dffc000000008f500000cfde100004516f800002ed9f80003ed02ee30009f81cfc8aee4006fe98cfc1019dfeb400004befd810 BTN:259:ffff90dfffff48f5005ffa7af467ce7728fc005ff501e7008c0008de505ff502f5008c0008cac05ffcbe90008c0008d4f45ffa8af4008c0008d0bb5ff500ca008c0008d04f9ff500bb008c0008d00bdffa89f8008c0008d004ffffffa1008c0008d000bf BU:171:fffffeb3008f900002ffff777cfd108f900002fffe1001ef308f900002fffe1004fd108f900002ffffdcdfc2008f900002ffff888bfc208f900002fffe10009f808f900002fffe10009f906fd20007fcffa99cfe400bfea9cfe4eeeeeda400017dffea40 SB:163:029deeb5000addddc9303efa89ef700cfb99bfe39f90003b900cf5000af88fc30000000cf5001bf61bffca62000cfcaadd600037adfe500cfa88aed40000006fe10cf50006fdcd50002ff20cf50005ff7fe978dfa00cfb99aef905cfffd7100aeeeedb60 BB:166:ffffffc5001ffffffc50ff877aff301ff877afe3ff2000bf701ff2000bf7ff2002df301ff2002de3ffcbbed5001ffbbbed40ff988aed401ff988afd4ff20007fb01ff20007fcff20005fd01ff20006feff9889ef801ff9889ef9ffffffc7101ffffffc70'),VERBS=wordSet('Raise:324:9a92000004a000000000e9bb0000026000000000d00d2043013015100340d00b38de34a1dcb05ee6d02d181684a4a071b32ceee9004994a2d510d55dd4c40bca94a07dc1ebbad0692c0594a011c3c001d02d1d3a94a4b3d2a75bb00a39f98390bf903de5 Call:225:02aee91000000004c14d1dc77db000000004e14f8d1003f401685004e14fd80000420bdae904e14fe600000018206e04e14fe60000000146bf14e14fd80000322dda9f14e14f8d1003f56e105f14e14f2dc67db05e43bf14e14f02bfea101afe8d14d14e Allin:261:004a100370744d00000000ae5005b0b62800000000d9a005b0b61403234003d4e005b0b63d09bdf807a1e305b0b63d09c16e0b60b705b0b63d09802f1ecbdb05b0b63d09702f5d778e15b0b63d09702f99000e55b0b63d09702fd6000a95b0b63d09702f Bet:203:efffe910000000001620ea448f80000000002f60e8000bb0006a9402afb8e8002d8009eabf52bfc8edccea104f4009d02f60eb779f707e777af22f60e80008e18e9999922f60e80007f26f2001102f60eb778eb01db44cc01ea4deeed92003cffb2007ee Limp:231:b1000d20000000000000e1000300000000000000e1000a178c87d8068bb3e1000d2992d72e18c27be1000d2960b40c28701ee1000d2960b40c28701ee3220d2960b40c28b16ccddd1b1850930a28acd40000000000000008700000000000000000087000 Fold:257:efffd0000000b700002fe74440000000b700002fe3000018a500b701894fe30000bdae40b70adacfea9954e207b0b72f306feccc66b003d0b74d003fe30007b002e0b74d002fe30005d004c0b73e104fe30001d84c70b70da4bfd300004dfb109604ee7e Check:401:1bd409000000000027006b8c0a00000000003800b20b2a63017202723815b0031dcc0acb0aca3868b0000d0b1b0a2b0938b1b0000b0a4c6b59003d90b0021a0a4daa58003eb0b20a2a0a3a01290339b27b7c0a0a2b4b1c4b38681be4090915f906f6271b Take:298:fffff300003c0000000044e54100003c0000000000e2006a503c0370398100e204e9e33c0c51dac800e20230963c7a05a02d00e20037d73de307b77e00e206d8b73fd708c99900e20a50973c4d16900100e20984d73c0b72e57c00c203ed963a04c07ee4 action:372:000000000058000000000000000073350000000004200421a612024012418dc05ed4ed472de43cea7193a2658347762a3b1c04b3b0008347920b380babc3b0008347a20b380bc083b0228347930b380bc3c396a587476969380b9ea33ec14e471ce2370a');
const DIGITS=GLYPHS.filter(g=>/[0-9b]/.test(g.c));
// Texte d'une zone : lignes de caractères {c, x0, x1, y0, y1}. val(j) = clarté 0-255 du pixel d'indice j
function readText(img,y1,val,T){
  const w=img.width,h=Math.min(img.height,Math.floor(y1)),on=new Uint8Array(w*Math.max(0,h)),V=new Uint8ClampedArray(on.length),C=[];
  for(let i=0;i<on.length;i++){V[i]=val(i*4);on[i]=V[i]>T?1:0}
  const st=[];
  for(let i=0;i<on.length;i++)if(on[i]===1){
    let x0=w,x1=0,a=h,b=0,n=0;st.push(i);on[i]=2;
    while(st.length){
      const k=st.pop(),x=k%w,y=k/w|0;n++;if(x<x0)x0=x;if(x>x1)x1=x;if(y<a)a=y;if(y>b)b=y;
      for(let v=Math.max(0,y-1);v<=Math.min(h-1,y+1);v++)for(let u=Math.max(0,x-1);u<=Math.min(w-1,x+1);u++)if(on[v*w+u]===1){on[v*w+u]=2;st.push(v*w+u)}
    }
    C.push({x0,x1:x1+1,y0:a,y1:b+1,n});
  }
  // Un caractère : ni cadre, ni icône géante, ni poussière
  const ok=C.filter(c=>{const H=c.y1-c.y0,W=c.x1-c.x0;return H<w*.045&&W<H*4.5+6&&c.n>=2&&!(W>H*1.2&&H>9&&c.n<W*H*.24)}).sort((p,q)=>p.x0-q.x0),lines=[];
  for(const c of ok){
    const H=c.y1-c.y0,l=lines.filter(l=>Math.min(l.y1,c.y1)-Math.max(l.y0,c.y0)>=H*.5&&c.x0-l.x1<(l.y1-l.y0)*1.5&&H<(l.y1-l.y0)*2.2).sort((p,q)=>q.x1-p.x1)[0];
    if(!l){if(H>5)lines.push({y0:c.y0,y1:c.y1,x0:c.x0,x1:c.x1,g:[c]});continue}
    const z=l.g.at(-1);
    // Point d'un i ou d'un j : même caractère
    if(c.x0<z.x1-1&&(c.y1<=z.y0+1||z.y1<=c.y0+1)){z.x0=Math.min(z.x0,c.x0);z.x1=Math.max(z.x1,c.x1);z.y0=Math.min(z.y0,c.y0);z.y1=Math.max(z.y1,c.y1)}else l.g.push(c);
    l.x1=Math.max(l.x1,c.x1);l.y0=Math.min(l.y0,c.y0);l.y1=Math.max(l.y1,c.y1);
  }
  // Clarté ramenée à 0-1 entre fond et encre, puis moyenne par case d'une grille m×n
  const shape=(c,m,n)=>{
    let hi=0,lo=255;for(let y=c.y0;y<c.y1;y++)for(let x=c.x0;x<c.x1;x++){const v=V[y*w+x];if(v>hi)hi=v}
    for(const x of[c.x0-1,c.x1])for(let y=c.y0;y<c.y1;y++)if(x>=0&&x<w)lo=Math.min(lo,V[y*w+x]);
    const W=c.x1-c.x0,H=c.y1-c.y0,at=(x,y)=>Math.min(1,Math.max(0,(V[Math.min(h-1,y)*w+Math.min(w-1,x)]-lo)/(hi-lo||1))),p=[];
    for(let j=0;j<n;j++)for(let i=0;i<m;i++){let t=0;for(let b=0;b<3;b++)for(let a=0;a<3;a++)t+=at(Math.floor(c.x0+W*(i+(a+.5)/3)/m),Math.floor(c.y0+H*(j+(b+.5)/3)/n));p.push(t/9)}
    return p;
  };
  const match=(c,L,m,n)=>{
    const p=shape(c,m,n),W=c.x1-c.x0,H=c.y1-c.y0;let best={e:9,c:'?'};
    for(const g of L){let e=0;for(let i=0;i<p.length;i++)e+=(p[i]-g.p[i])**2;e=e/p.length+.12*Math.log((W+.3)/(H+.3)/g.r)**2;if(e<best.e)best={e,c:g.c}}
    return best;
  };
  // Caractères collés dans une petite image : couper là où ça se lit le mieux
  const split=(c,L=GLYPHS,d=0)=>{
    const b=match(c,L,8,12),W=c.x1-c.x0,H=c.y1-c.y0;if(b.e<.045||W<H*.8||d>4)return[{...c,...b}];
    let best=null;
    for(let x=c.x0+Math.max(2,Math.round(H*.18));x<=Math.min(c.x1-2,c.x0+Math.round(H*1.05));x++){const l=match({...c,x1:x},L,8,12);if(!best||l.e<best.e)best={x,...l}}
    if(!best||best.e>b.e*.8)return[{...c,...b}];
    return[{...c,x1:best.x,c:best.c,e:best.e},...split({...c,x0:best.x},L,d+1)];
  };
  // Nombre en tête d'une suite de blocs, relus avec les chiffres seuls ; le « bb » qui suit ne compte pas
  const num=raw=>{
    let s='',H=0;const top=Math.max(0,...raw.map(c=>c.y1-c.y0));
    all:for(const c of raw){
      const z=c.y1-c.y0;if(z<top*.3){if(s)s+='.';continue}
      if(H&&z<H*.88)break;
      for(const q of split(c,DIGITS)){if(q.c==='b'||q.e>.16)break all;s+=q.c}
      H=Math.max(H,z);
    }
    const n=parseFloat(s);return n>=1&&n<=999?n:0;
  };
  const words=l=>{const W=[];l.g.forEach((c,i)=>{if(!i||c.x0-l.g[i-1].x1>(l.y1-l.y0)*.3)W.push([]);W.at(-1).push(c)});
    return W.map(g=>{const c={x0:g[0].x0,x1:Math.max(...g.map(c=>c.x1)),y0:Math.min(...g.map(c=>c.y0)),y1:Math.max(...g.map(c=>c.y1))},m=match(c,SEATS,20,10),v=match(c,VERBS,20,10);
      return{raw:l.raw.filter(r=>r.x0>=c.x0&&r.x0<c.x1),s:g.map(c=>c.c).join(''),x:c.x0,c,v:v.e<.1?v.c:'',p:m.e<.13&&!g.some(c=>c.c==='.')?m.c:''}})};
  return lines.map(l=>{
    const raw=l.g,top=Math.max(...l.g.map(c=>c.y1-c.y0));
    const g=raw.flatMap(c=>c.y1-c.y0<top*.3?[{...c,c:c.y0>l.y0+top*.5&&c.x1-c.x0<top*.35?'.':'-'}]:split(c)).map(c=>c.e>.13?{...c,c:'?'}:c);
    const o={...l,raw,g,num,s:g.map((c,i)=>(i&&c.x0-g[i-1].x1>top*.3?' ':'')+c.c).join('')};o.words=words(o);return o;
  });
}
// → {pos, bb, acts:[{pos,act}], full} ; champs vides si rien n'est lu
function readBanner(img,box){
  const d=img.data,out={pos:'',bb:0,acts:[],full:false};if(box.y<14)return out;
  const all=readText(img,box.y,j=>.3*d[j]+.59*d[j+1]+.11*d[j+2],95);
  // Vert pâle : couleur moyenne de l'encre du mot
  const green=({x0,x1,y0,y1})=>{const t=[0,0,0];let n=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){const j=(y*img.width+x)*4;if(d[j+1]>120){n++;for(let k=0;k<3;k++)t[k]+=d[j+k]}}return n&&(t[1]-t[0])/n>28&&(t[1]-t[2])/n>22};
  const hits=all.flatMap(l=>l.words.map((q,i)=>({...q,l,n:l.words[i+1]?l.num(l.words[i+1].raw):0}))).filter(q=>q.p&&green(q.c)).sort((a,b)=>!!b.n-!!a.n||b.l.y1-a.l.y1),me=hits[0];
  for(const l of all){const t=l.g.map(c=>c.c).join('').toUpperCase(),m=/A[VUY][G9O6]/.exec(t);if(m){const x=l.g[m.index+2].x1,n=l.num(l.raw.filter(c=>c.x0>=x-1&&c.y1-c.y0>=(l.y1-l.y0)*.3));if(n){out.bb=n;break}}}
  if(!me)return out;
  out.pos=posName(me.p);if(!out.bb)out.bb=me.n;
  const row=all.filter(l=>Math.min(l.y1,me.l.y1)-Math.max(l.y0,me.l.y0)>(me.l.y1-me.l.y0)*.5).flatMap(l=>l.words).sort((a,b)=>a.x-b.x);
  // Après une position vient toujours son tapis : ce mot-là n'est jamais une position (« 30 » ressemble à « SB »)
  let who='',stack=false;for(const q of row){if(stack){stack=false;continue}const p=q.p;if(p){if(/^(LJ|UTG\+?[12])$/.test(p))out.full=true;who=posName(p);stack=true;continue}
    const act=/Raise|Bet|Allin/.test(q.v)?'raise':/Call|Limp/.test(q.v)?'call':'';if(act&&who&&q.x<me.x){out.acts.push({pos:who,act});who=''}}
  return out;
}
// Nom et groupe proposés
function bannerName({pos,bb,acts,full},seq){
  const d=bb?' '+bb+' bb':'';if(seq)return{name:bb?'Opens'+d:'',cat:'Opens'};if(!pos)return{name:'',cat:''};
  const p=pos==='UTG'&&!full?'LJ':pos,R=acts.filter(a=>a.act==='raise');
  if(!acts.length)return{name:'Open '+p+d,cat:'Opens'};
  if(!R.length)return{name:p+' vs limp '+acts[0].pos+d,cat:'vs limp'};
  const w=['open','3-bet','4-bet'][Math.min(2,R.length-1)];return{name:p+' vs '+w+' '+R.at(-1).pos+d,cat:R.length>1?'vs '+w:'Défense '+p};
}
