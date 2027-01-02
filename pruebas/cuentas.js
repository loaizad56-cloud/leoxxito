// Cuentas: cada quien entra con sus números y solo llega a lo suyo; la contraseña y los datos de antes se conservan.
const {chromium}=require('playwright'),assert=require('assert'),http=require('http'),fs=require('fs'),path=require('path');
const R=path.join(__dirname,'..'),T={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',png:'image/png',webmanifest:'application/json'};
(async()=>{const s=http.createServer((q,r)=>{const f=path.join(R,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':T[f.split('.').pop()]||'text/plain'});r.end(b)})});await new Promise(o=>s.listen(8141,o));
const b=await chromium.launch(),errs=[];
const U='http://localhost:8141/',foto=(p,n)=>p.screenshot({path:`${__dirname}/s-q-${n}.png`});
await Promise.all([['h',1180,820],['i',390,844]].map(async([k,w,h])=>{
const c=await b.newContext({viewport:{width:w,height:h},locale:'es-MX'});await c.addInitScript(()=>localStorage.setItem('leoxxito-caja-luego',new Date().toLocaleDateString('sv')));const p=await c.newPage();p.setDefaultTimeout(8000);p.on('pageerror',e=>errs.push(e.message));
const tec=async t=>{for(const x of t)await p.click(`#candado [data-c="${x}"]`)},fuera=()=>p.waitForFunction(()=>!document.querySelector('#candado').open),entra=async(n,t)=>{await p.click(`.elegir-cuenta button:has-text("${n}")`);await tec(t);await fuera()},sale=()=>p.evaluate(()=>A.bloquear());
await p.goto(U);await p.click('[data-a=ver-ejemplo]');await p.waitForSelector('.ficha');
// ya había contraseña: pasa a ser la del super administrador, con su código
await p.evaluate(()=>A.ir('ajustes'));await p.click('[data-a=clave-crear]');await tec('482613');await p.waitForSelector('h2:text("Escríbela otra vez")');await tec('482613');await p.waitForSelector('button:text("Ya lo apunté")');const rec=(await p.textContent('#candado h2')).replace(/\D/g,'');await p.click('button:text("Ya lo apunté")');await fuera();
await foto(p,k+'-ajustes0');const antes=await p.evaluate(()=>[S.productos.size,S.ventas.length]);
await p.click('[data-a=cuentas-crear]');await foto(p,k+'-crear');await p.click('footer .fuerte');await p.waitForSelector('.error');
await p.fill('[name=n-admin]','1357');await p.fill('[name=n-v1]','1357');await p.fill('[name=n-v2]','8642');await p.click('footer .fuerte');await p.waitForSelector('.error:has-text("mismos números")');
await p.fill('[name=n-admin]','2468');await p.click('footer .fuerte');await p.waitForSelector('.cuentas-l');await foto(p,k+'-ajustes');
await p.reload();await p.waitForSelector('.elegir-cuenta');await p.waitForTimeout(300);await foto(p,k+'-quien');
// quien vende: solo la pantalla de vender
await p.click('.elegir-cuenta button:has-text("Sección B")');await p.keyboard.type('482613');await p.waitForSelector('#c-sub.mal');await foto(p,k+'-clave');await p.keyboard.type('1357');await fuera();await p.waitForSelector('.ficha');
assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#menu button')].map(b=>b.dataset.a+(b.dataset.v||''))),k==='h'?['irvender','caja','bloquear']:['irvender','bloquear']);assert.equal(await p.locator('.ficha.nueva').count(),0);assert.doesNotMatch(await p.innerText('.vender'),/vendido|Padres/);
await p.evaluate(()=>{for(const v of['ventas','ajustes','inventario']){A.ir(v)}});assert(await p.locator('.vender').count());
// ni poniendo a mano un botón que no le toca
await p.evaluate(()=>{const x=document.createElement('button');x.id='trampa';x.dataset.a='borrar-todo';x.style='position:fixed;z-index:99;inset:0';document.body.append(x)});await p.click('#trampa');assert.equal(await p.evaluate(()=>document.querySelector('#hoja').open),false);await p.evaluate(()=>document.querySelector('#trampa').remove());
await p.keyboard.type('7501234567890');await p.keyboard.press('Enter');assert.equal(await p.locator('#f-prod').count(),0,'no da de alta productos');
await p.click('.ficha:has-text("Mazapán")');if(k==='i')await p.click('#barra');await foto(p,k+'-vende');await p.click('.exacto');await p.waitForSelector('.resultado');
assert.equal(await p.evaluate(()=>S.ventas.at(-1).quien),'v1');const id=await p.evaluate(()=>S.ventas.at(-1).id);
// un código desconocido escrito en el buscador tampoco abre el alta
await p.click('[data-a=nueva-venta]').catch(()=>{});await p.evaluate(()=>{S.hecha=null;pintar()});await p.fill('#busca','7501234567890');await p.press('#busca','Enter');await p.waitForTimeout(100);assert.equal(await p.locator('#f-prod').count(),0);await p.fill('#busca','');
// la caja: quien vende la abre y la cierra, sin ver cuánto debería haber ni poder meter o sacar
if(k==='h'){await p.click('[data-a=caja-abrir]');await p.click('[data-a=cerrar]');await p.click('#menu [data-a=caja]');await p.click('[data-a=caja-seguir]');await p.fill('[name=d10000]','3');await p.click('#hoja button:text-is("Abrir caja")');await p.waitForSelector('dialog#hoja',{state:'hidden'});await foto(p,k+'-caja-v');assert(!await p.evaluate(()=>['caja-mover','caja-borrar','caja-borrar-todas','caja-cierre'].some(puede)));assert(!await p.evaluate(()=>{const y=S.yo;S.yo='admin';const r=puede('caja-borrar')||puede('caja-borrar-todas')||!puede('caja-mover');S.yo=y;return r}));
await p.click('#menu [data-a=caja]');assert.doesNotMatch(await p.innerText('#hoja'),/\$/);await p.click('[data-a=caja-cerrar]');await p.fill('[name=d10000]','2');await p.click('#hoja button:text-is("Ya conté")');await p.waitForSelector('#hoja:has-text("Cuenta una vez más")');assert.doesNotMatch(await p.innerText('#hoja'),/\$/);await foto(p,k+'-caja-rev');await p.click('[data-a=caja-recontar]');assert.equal(await p.inputValue('[name=d10000]'),'2');await p.click('#hoja button:text-is("Ya conté")');await p.click('[data-a=caja-asi]');await p.waitForSelector('dialog#hoja',{state:'hidden'});assert.deepEqual(await p.evaluate(()=>[S.cajas[0].abrio,S.cajas[0].cerro,S.cajas[0].contado-S.cajas[0].esperado]),['Sección B','Sección B',-10000])}else assert.equal(await p.locator('.caja').count(),0);
// no cancela lo de otros ni lo que ya tiene rato
await p.evaluate(()=>cancelarVenta(S.ventas[0].id));await p.evaluate(id=>{const v=S.ventas.find(x=>x.id===id);v.at-=700000;return cancelarVenta(id)},id);assert.equal(await p.evaluate(id=>S.ventas.find(x=>x.id===id).cancelada,id),false);
// el administrador: inventario y estadísticas, pero no cuentas, ni borrar, ni unir aparatos
await sale();await p.click('[data-c=qadmin]');await tec('2468');await fuera();
await p.evaluate(()=>A.ir('ventas'));await p.waitForSelector('.quienes');await foto(p,k+'-ventas');await p.click('.quienes [data-v=v1]');await p.waitForFunction(()=>document.querySelector('.principal-kpi strong').textContent==='$7');
await p.evaluate(()=>A.vt('historial'));await p.waitForSelector('#historial .lista li');assert.equal(await p.locator('#historial .lista li').count(),1);await foto(p,k+'-historial');
assert.deepEqual(await p.evaluate(()=>[...document.querySelectorAll('#menu button')].map(b=>b.dataset.a+(b.dataset.v||''))),['irvender',...(k==='h'?['caja']:[]),'irventas','irinventario','irpedidos','irpadres','avisos','bloquear']);assert(await p.isVisible('#menu [data-a=bloquear]'));await foto(p,k+'-admin');
await p.evaluate(()=>A.ir('ajustes'));assert(await p.locator('.vender').count(),'sin Ajustes');const todo=await p.evaluate(()=>['cuentas-crear','cuenta','sincro-activar','sincro-codigo','sincro-unir','sincro-quitar','aparato','aparato-quitar','borrar-todo','restaurar','respaldar','clave-cambiar','ajustes'].filter(puede));assert.deepEqual(todo,[]);assert.equal(await p.locator('#restaurar').count(),0);assert.equal(await p.locator('[data-a=borrar-todo]').count(),0);
await p.evaluate(()=>A.ir('inventario'));await p.waitForSelector('.prod');
// entrar con una cuenta propia no borra los fallos hechos contra la del super administrador, y sin código no hay atajo
for(let i=0;i<4;i++){await sale();await p.click('[data-c=qsuper]');await tec('99999'+i);await p.waitForSelector('#c-sub.mal');if(i<3){await p.click('button:text("Cambiar de cuenta")');await p.click('[data-c=qadmin]');await tec('2468');await fuera()}}
await tec('999998');await p.waitForSelector('#c-sub:has-text("Espera")');await p.evaluate(()=>{const c=JSON.parse(localStorage['leoxxito-clave']);c.intentos.super.pausa=0;localStorage['leoxxito-clave']=JSON.stringify(c)});await p.click('button:text("Olvidé mi contraseña")');await p.click('button:text("No tengo el código")');await p.waitForSelector('h2:text("Hace falta el código")');assert.equal(await p.locator('button:text("Empezar la espera")').count(),0);await p.click('button:text("Volver")');await p.click('button:text("Volver")');await p.click('button:text("Cambiar de cuenta")');await p.click('[data-c=qadmin]');await tec('2468');await fuera();
// olvidar la del super administrador: su código sigue sirviendo
await sale();await p.click('.elegir-cuenta button:has-text("Super")');await p.click('button:text("Olvidé mi contraseña")');await tec(rec);await p.waitForSelector('h2:text("Elige 6 números")');await tec('730519');await p.waitForSelector('h2:text("Escríbela otra vez")');await tec('730519');await p.click('button:text("Ya lo apunté")');await fuera();
assert.equal(await p.evaluate(()=>S.yo),'super');assert.equal(await p.evaluate(()=>S.vista),k==='i'?'ventas':'vender');await p.evaluate(()=>A.ir('ajustes'));await p.click('[data-a=cuenta][data-v=v1]');await foto(p,k+'-cuenta');await p.fill('[name=nombre]','Cafetería');await p.click('footer .fuerte');await p.waitForSelector('.cuentas-l :text("Cafetería")');
// empezar de cero conserva las cuentas; la copia no las lleva
const copia=await p.evaluate(async()=>{let j;const o=JSON.stringify;const f=window.File;window.File=class extends f{constructor(a,...r){super(a,...r);j=a[0]}};navigator.canShare=()=>false;await respaldar();window.File=f;return j});assert(copia.includes('Mazapán')&&!copia.includes('"rec"'));
assert.deepEqual(await p.evaluate(()=>[S.productos.size,S.ventas.length]),[antes[0],antes[1]+1]);
await p.evaluate(()=>vaciarTodo());assert.equal(await p.evaluate(()=>S.cuentas.length),4);await p.reload();await p.click('.elegir-cuenta button:has-text("Super")');await tec('730519');await fuera();assert.equal(await p.evaluate(()=>S.productos.size),0);
}));
assert.deepEqual(errs,[]);console.log('cuentas: ok');process.exit()})().catch(e=>{console.error(e);process.exit(1)});
