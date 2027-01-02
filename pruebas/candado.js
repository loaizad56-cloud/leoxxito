// Contraseña: crearla, entrar, equivocarse, olvidarla y no perder datos ni ventas a medias.
const {chromium}=require('playwright'),assert=require('assert'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',png:'image/png',webmanifest:'application/json'};
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(b)})});await new Promise(o=>s.listen(8139,o));
const b=await chromium.launch(),c=await b.newContext({viewport:{width:1180,height:820}}),errs=[];await c.addInitScript(()=>localStorage.setItem('leoxxito-caja-luego',new Date().toLocaleDateString('sv')));let p=await c.newPage();const oye=p=>p.on('pageerror',e=>errs.push(e.message));oye(p);
const U='http://localhost:8139/',tec=async t=>{for(const k of t)await p.click(`#candado [data-c="${k}"]`)},ab=()=>p.evaluate(()=>document.querySelector('#candado').open),fuera=()=>p.waitForFunction(()=>!document.querySelector('#candado').open),titulo=t=>p.waitForSelector(`#candado h2:text("${t}")`),sub=t=>p.waitForSelector(`#c-sub:has-text("${t}")`);
await p.goto(U);await p.click('[data-a=ver-ejemplo]');await p.waitForSelector('.ficha');assert(!await ab());
await p.click('#menu [data-v=ajustes]');await p.click('[data-a=clave-crear]');await tec('111111');await sub('fácil');await tec('482613');await titulo('Escríbela otra vez');await tec('482610');await sub('No coincide');await tec('482613');
await p.waitForSelector('button:text("Ya lo apunté")');const rec=(await p.textContent('#candado h2')).replace(/\D/g,'');assert.equal(rec.length,6);await p.screenshot({path:__dirname+'/s-c-codigo.png'});await p.click('button:text("Ya lo apunté")');await fuera();
const g=await p.evaluate(()=>localStorage.getItem('leoxxito-clave'));assert(!g.includes('482613')&&!g.includes(rec),'no se guarda en claro');
assert(!await p.evaluate(async()=>JSON.stringify(await DB.todo('kv')).includes('pin')),'no va en la copia');
// abrir de nuevo, con venta a medias
await p.click('#menu [data-v=vender]');await p.click('.ficha >> nth=0');await p.waitForTimeout(500);await p.close();p=await c.newPage();oye(p);await p.goto(U);await titulo('Escribe tu contraseña');await p.waitForTimeout(400);await p.screenshot({path:__dirname+'/s-c-entrar.png'});
await p.keyboard.press('Escape');await p.keyboard.press('Escape');await p.waitForTimeout(100);assert(await ab(),'Escape no la quita');
await p.evaluate(()=>hojaAvisos());assert(await p.evaluate(()=>!!document.elementFromPoint(590,410).closest('#candado')),'queda encima de cualquier ventana');await p.evaluate(()=>cerrarHoja());
await p.keyboard.type('000000');await sub('Esa no es');await p.keyboard.type('482613');await fuera();assert.equal(await p.evaluate(()=>S.ticket.length),1,'la venta a medias sigue');
// sin uso: no interrumpe la venta; sin venta sí se cierra; una hoja a medio llenar se conserva
await p.evaluate(()=>{const n=Date.now;Date.now=()=>n()+3600000});await p.waitForTimeout(15500);assert(!await ab(),'no interrumpe la venta');
await p.evaluate(()=>{A.vaciar();A.nuevo('');document.querySelector('[name=nombre]').value='A medias';const n=Date.now;Date.now=()=>n()+3600000});await p.waitForFunction(()=>document.querySelector('#candado').open,null,{timeout:17000});
await tec('482613');await fuera();assert.equal(await p.inputValue('#f-prod [name=nombre]'),'A medias');await p.evaluate(()=>cerrarHoja());
// intentos y olvido
await p.click('[data-a=bloquear]');for(let i=0;i<5;i++){await tec('999999');await p.waitForTimeout(250)}await sub('Espera');await p.reload();await sub('Espera');await tec('482613');await p.waitForTimeout(200);assert(await ab(),'la pausa sobrevive a recargar');
await p.evaluate(()=>{const c=JSON.parse(localStorage['leoxxito-clave']);c.intentos={};localStorage['leoxxito-clave']=JSON.stringify(c)});
await p.click('button:text("Olvidé mi contraseña")');await tec(rec);await titulo('Elige 6 números');assert.equal(await p.locator('#candado button:text("Cancelar")').count(),0);await tec('730519');await titulo('Escríbela otra vez');await tec('730519');await p.click('button:text("Ya lo apunté")');await fuera();
await p.click('[data-a=bloquear]');await p.click('button:text("Olvidé mi contraseña")');await p.click('button:text("No tengo el código")');await p.click('button:text("Empezar la espera")');await sub('Podrás crear una nueva');
await p.evaluate(()=>{const c=JSON.parse(localStorage['leoxxito-clave']);c.renueva=1;localStorage['leoxxito-clave']=JSON.stringify(c)});await p.reload();await p.click('button:text("Crear contraseña nueva")');await tec('516284');await titulo('Escríbela otra vez');await tec('516284');await p.click('button:text("Ya lo apunté")');await fuera();
assert.equal(await p.evaluate(()=>S.productos.size),24,'los datos siguen');
await p.click('#menu [data-v=ajustes]');await p.screenshot({path:__dirname+'/s-c-ajustes.png'});await p.click('[data-a=clave-quitar]');await tec('516284');await fuera();await p.reload();await p.waitForSelector('.ficha');assert(!await ab());
assert.deepEqual(errs,[]);console.log('contraseña: ok');await b.close();s.close()})().catch(e=>{console.error(e);process.exit(1)});
