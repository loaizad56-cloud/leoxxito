// Instala, cierra por completo, abre sin servidor ni internet, vende y comprueba que nada se pierde. También prueba la actualización.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),assert=require('assert');
const R=path.join(__dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'};let version='';
const crear=()=>http.createServer((q,s)=>{let u=new URL(q.url,'http://x').pathname.replace(/^\/leoxxito/,'');if(u==='/')u='/index.html';const f=path.join(R,u);if(!fs.existsSync(f)){s.writeHead(404);return s.end()}let d=fs.readFileSync(f);if(u==='/sw.js'&&version)d=String(d).replace(/leoxxito-\d+/,version);s.writeHead(200,{'content-type':T[f.split('.').pop()]});s.end(d)});
const U='http://localhost:8124/leoxxito/',dir=fs.mkdtempSync(path.join(os.tmpdir(),'leo-')),errs=[];
const abrir=async()=>{const c=await chromium.launchPersistentContext(dir,{viewport:{width:1180,height:820},locale:'es-MX'});c.setDefaultTimeout(6000);const p=c.pages()[0];p.on('pageerror',e=>errs.push(e.message));await p.goto(U);return[c,p]};
(async()=>{let srv=crear();await new Promise(r=>srv.listen(8124,r));
let [c,p]=await abrir();await p.waitForSelector('.toast:has-text("sin internet")');await p.click('[data-a=empezar]');await p.fill('[name=nombre]','Maruchan');await p.fill('[name=precio]','19');await p.fill('[name=stock]','10');await p.click('button:text("Guardar producto")');await p.waitForSelector('dialog',{state:'hidden'});await c.close();
await new Promise(r=>{srv.closeAllConnections();srv.close(r)});
for(let i=1;i<=3;i++){[c,p]=await abrir();await p.click('.ficha:has-text("Maruchan")');await p.click('[data-a=paga]');await p.waitForSelector('.resultado');await p.waitForFunction(n=>document.querySelector('.hoy').innerText.includes('$'+n),[0,19,38,76][i]);if(i===2)await p.click('.ficha:has-text("Maruchan")'),await p.waitForTimeout(400);await c.close()}
[c,p]=await abrir();await p.waitForSelector('.ficha');assert.equal(await p.evaluate(()=>[...S.productos.values()][0].stock),6,'la venta a medias se conservó y se cobró');
// la base se corta en segundo plano: debe reabrirse sola
await p.evaluate(async()=>{const o=IDBDatabase.prototype.transaction;let n=1;IDBDatabase.prototype.transaction=function(...a){if(n-->0)throw new DOMException('Connection to Indexed Database server lost','UnknownError');return o.apply(this,a)}});await p.click('.ficha:has-text("Maruchan")');await p.click('[data-a=paga]');await p.waitForSelector('.resultado');
await p.click('#menu [data-v=ajustes]');await p.waitForSelector('#sin-red:has-text("Lista")');
version='leoxxito-99';srv=crear();await new Promise(r=>srv.listen(8124,r));await p.reload();await p.click('.toast button:text("Actualizar")');await p.waitForFunction(async()=>{const k=await caches.keys();return k.length===1&&k[0]==='leoxxito-99'});await p.waitForSelector('.ficha');assert.equal(await p.evaluate(()=>S.ventas.length),4);
await c.close();
const b=await chromium.launch(),x=await b.newContext({userAgent:'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) Safari',viewport:{width:820,height:1180}}),q=await x.newPage();await q.goto(U);await q.waitForSelector('.pasos');await q.screenshot({path:'/tmp/instalar.png'});await b.close();
assert.deepEqual(errs,[]);console.log('persistencia, sin internet y actualización: ok');process.exit()})().catch(e=>{console.error(e);process.exit(1)});
