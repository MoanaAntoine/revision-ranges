const {chromium}=require('playwright'),A=require('assert');(async()=>{const b=await chromium.launch(),errs=[];
for(const inApp of[false,true]){const p=await b.newPage({viewport:{width:1100,height:800}});p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(inApp=>{localStorage['ranges-v1']=JSON.stringify({'r-a':{k:'range',cat:'c',name:'n',h:'AA',t:Date.now(),s:{st:'new'}}});window.claude={use:async n=>n!=='desktop'?null:inApp?{fs:{},app:{dock:{setIcon:async u=>{window.icon=u}}}}:{install:{state:async()=>'available',request:async()=>{window.asked=navigator.userActivation.isActive;return'installed'},open:async()=>'opened'}}}},inApp);
await p.goto('http://localhost:8123/');
if(inApp){await p.waitForFunction(()=>window.icon);const n=await p.evaluate(()=>icon.length);A(n<250000&&n>200);A.equal(await p.locator('[data-a=desk]').count(),0)}
else{await p.click('text=Installer sur cet ordinateur');A.equal(await p.evaluate(()=>asked),true);await p.waitForSelector('text=Ouvrir l’app installée');await p.screenshot({path:process.env.OUT+'/d.png'})}}
console.log('desktop OK',errs);await b.close()})().catch(e=>{console.error(e);process.exit(1)})
