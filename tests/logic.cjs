/* Prueba de la lógica real de ambas demos sin depender de un navegador instalado.
 * No sustituye a tests/browser.cjs: no mide diseño, foco real ni representación. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
function script(name) {
  const html=fs.readFileSync(path.join(root,name),'utf8');
  return [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m=>m[1]).join('\n');
}
let focus=null;
function element(id,dataset={},hidden=false) {
  const classes=new Set(hidden?['hidden']:[]);
  const handlers={};
  return {id,dataset,textContent:'',innerHTML:'',hidden,attrs:{},
    classList:{add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)},
    addEventListener:(type,fn)=>handlers[type]=fn,
    click(){return handlers.click?.()??this.onclick?.()},
    setAttribute(k,v){this.attrs[k]=v},
    querySelector(sel){assert.equal(sel,'h3');return{focus:()=>{focus=id}}}};
}
const elems=Object.fromEntries(['stage1','stage2','stage3','stage4','diagnosis','result','result-detail','next','restart','carta-panel'].map(id=>[id,element(id,{},/^stage[234]$/.test(id))]));
const answers=['west','east','north'].map(v=>element(v,{answer:v}));
const transfer=['north','west','east'].map(v=>element(v,{transfer:v}));
const modes=['a','b','c'].map(v=>element(v,{mode:v}));
vm.runInNewContext(script('metodo.html'),{document:{getElementById:id=>elems[id],querySelectorAll:s=>({'[data-answer]':answers,'[data-transfer]':transfer,'[data-mode]':modes})[s]}});
const shown=id=>!elems[id].classList.contains('hidden');
answers[1].click(); assert.ok(shown('stage2')&&!shown('stage1'));assert.match(elems.diagnosis.textContent,/Correcto/);assert.equal(focus,'stage2');
elems.next.click();assert.ok(shown('stage3')&&!shown('stage2'));assert.equal(focus,'stage3');
transfer[1].click();assert.ok(shown('stage4'));assert.match(elems.result.textContent,/resuelto/);assert.equal(focus,'stage4');
elems.restart.click();assert.ok(shown('stage1')&&!shown('stage4'));assert.equal(focus,'stage1');
answers[2].click();assert.match(elems.diagnosis.textContent,/dificultad/);
elems.next.click();transfer[2].click();assert.match(elems.result.textContent,/oportunidad/);
modes[1].click();assert.equal(modes[1].attrs['aria-pressed'],'true');assert.equal(modes[0].attrs['aria-pressed'],'false');assert.match(elems['carta-panel'].innerHTML,/Primero el ojo/);
console.log('OK lógica Learn: acierto, error, transferencia, reinicio y selector; llamadas de foco verificadas');
(async()=>{
  const compartir=element('compartir'), aviso=element('aviso');
  let copied, shared;
  const navigator={clipboard:{writeText:async url=>{copied=url}}};
  vm.runInNewContext(script('sim.html'),{document:{getElementById:id=>({compartir,aviso})[id]},navigator,location:{href:'https://example.test/preview/sim.html'},URL});
  assert.equal(compartir.hidden,false);
  await compartir.click();assert.equal(copied,'https://example.test/preview/sim.html#reto');assert.equal(aviso.textContent,'Enlace copiado.');
  navigator.share=async obj=>{shared=obj};
  await compartir.click();assert.equal(shared.url,copied);assert.match(shared.title,/Orzando SIM/);
  navigator.share=async()=>{throw new Error('share unsupported')};
  await compartir.click();assert.match(aviso.textContent,/Copia este enlace/);
  console.log('OK lógica SIM: compartir y copiar enlace con sustitutos locales, sin enviar nada');
})().catch(err=>{console.error(err);process.exitCode=1});
