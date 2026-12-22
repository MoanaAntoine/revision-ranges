// Construit la version installable dans docs/ (à héberger telle quelle) : node build.js
const fs=require('fs'),path=require('path'),crypto=require('crypto');
process.chdir(__dirname);const out='docs';fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out+'/fonts',{recursive:true});
const fonts=fs.readdirSync('pwa/fonts').filter(f=>f.endsWith('.woff2'));
const css=fonts.map(f=>{const[,fam,w]=/^(barlow(?:-condensed)?)-latin-(\d+)/.exec(f);return`@font-face{font-family:"${fam==='barlow'?'Barlow':'Barlow Condensed'}";font-weight:${w};font-display:swap;src:url(fonts/${f}) format("woff2")}`}).join('\n');
let h=fs.readFileSync('index.html','utf8');
const swap=(a,b)=>{if(!a.test(h))throw Error('introuvable : '+a);h=h.replace(a,b)};
swap(/<meta name="claude:search"[^>]*>/,'<meta name="description" content="Réviser ses ranges de poker par répétition espacée.">');
swap(/<link rel="stylesheet" href="https:\/\/fonts[^>]*>/,`<meta http-equiv="Content-Security-Policy" content="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:">
<meta name="theme-color" content="#123f94"><link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png">`);
swap(/<style>/,'<style>\n'+css);
fs.writeFileSync(out+'/index.html',h);
for(const f of['app.js','logic.js','vision.js','banner.js'])fs.copyFileSync(f,out+'/'+f);
for(const f of['manifest.webmanifest','icon-192.png','icon-512.png','icon-mask.png'])fs.copyFileSync('pwa/'+f,out+'/'+f);
for(const f of fs.readdirSync('pwa/fonts'))fs.copyFileSync('pwa/fonts/'+f,out+'/fonts/'+f);
fs.writeFileSync(out+'/.nojekyll','');
const files=['index.html','app.js','logic.js','vision.js','banner.js','manifest.webmanifest','icon-192.png',...fonts.map(f=>'fonts/'+f)];
const v=crypto.createHash('sha256');files.forEach(f=>v.update(fs.readFileSync(path.join(out,f))));
const ver=v.digest('hex').slice(0,10);
fs.writeFileSync(out+'/sw.js',fs.readFileSync('pwa/sw.js','utf8').replace('__VERSION__',ver).replace('__FILES__',JSON.stringify(['./',...files.slice(1)])));
console.log('docs/ version',ver);
