// Regressão do gerador no navegador, sem gravar nas planilhas originais.
// Uso: NODE_PATH=<runtime>/node_modules node tests/provisoes-saldo-anterior.cjs <13.xlsx> <ferias.xlsx>
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../Provisões Trabalhistas - GTS.html'),'utf8');
for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!m[1].includes('application/json'))new Function(m[2]);
const repairSource=html.slice(html.indexOf('function corrigirSaldoAnterior13('),html.indexOf('async function processarPlanilha('));
const repair=new Function(repairSource+';return corrigirSaldoAnterior13;')();
const formulas=new Map([[4,'P4+Q4'],[5,'R4+S4'],[9,' $Y$4 + $Z$4 '],[10,'AA4+AB4'],[8,'X4']]);
const sheet={formula:(r,c)=>{assert.equal(c,3);return formulas.get(r);},gravarFormula:(r,c,f)=>{assert.equal(c,3);formulas.set(r,f);}};
assert.deepEqual(repair(sheet),['C4','C5','C9','C10']);assert.equal(formulas.get(9),'Y4+Z4+AA4');assert.equal(formulas.get(10),'AB4');assert.equal(formulas.get(8),'X4');assert.deepEqual(repair(sheet),[]);
formulas.set(9,'Y4+Z4+AA4+123');formulas.set(10,null);assert.deepEqual(repair(sheet),[]);assert.equal(formulas.get(9),'Y4+Z4+AA4+123');assert.equal(formulas.get(10),null);
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try{
  const page=await browser.newPage();
  await page.addScriptTag({path:require.resolve('jszip/dist/jszip.min.js')});
  const start=html.indexOf('(function (raiz)');
  await page.addScriptTag({content:html.slice(start,html.indexOf('</script>',start))});
  for(const [i,file]of process.argv.slice(2).entries()){
   const result=await page.evaluate(async({input,tipo})=>{
    const zip=await JSZip.loadAsync(input,{base64:true});
    const original=await JSZip.loadAsync(input,{base64:true});
    const valores=Object.fromEntries(NucleoProvisoes.CHAVES.map(k=>[k,[0,0,0,0,0,0,0]]));
    const run=await NucleoProvisoes.processarPlanilha(zip,[{tipo,ano:2026,mes:11,filial:1,arquivo:'PDF de teste',valores}],{DOMParser,XMLSerializer});
    const parser=new DOMParser();
    const wb=parser.parseFromString(await zip.file('xl/workbook.xml').async('string'),'application/xml');
    const rels=parser.parseFromString(await zip.file('xl/_rels/workbook.xml.rels').async('string'),'application/xml');
    const targets=Object.fromEntries(Array.from(rels.getElementsByTagName('Relationship')).map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
    const sheets=[];
    for(const s of Array.from(wb.getElementsByTagName('sheet'))){
     const target=targets[s.getAttribute('r:id')];const p=target.startsWith('/')?target.slice(1):target.startsWith('xl/')?target:'xl/'+target;
     const xml=await zip.file(p).async('string');const doc=parser.parseFromString(xml,'application/xml');
     const cell=id=>Array.from(doc.getElementsByTagName('c')).find(c=>c.getAttribute('r')===id);
     const formula=id=>cell(id)?.getElementsByTagName('f')[0]?.textContent??null;
     const before=parser.parseFromString(await original.file(p).async('string'),'application/xml');
     const previous=new Map(Array.from(before.getElementsByTagName('c')).map(c=>[c.getAttribute('r'),c.outerHTML]));
     const name=s.getAttribute('name');let unrelated=0;
     if(name!=='Mês l 11')for(const c of Array.from(doc.getElementsByTagName('c'))){if(tipo==='13'&&['C4','C5'].includes(c.getAttribute('r')))continue;if(previous.get(c.getAttribute('r'))!==c.outerHTML)unrelated++;}
    sheets.push({name,C4:formula('C4'),C5:formula('C5'),C8:formula('C8'),C9:formula('C9'),C10:formula('C10'),D9:formula('D9'),D10:formula('D10'),E9:formula('E9'),E10:formula('E10'),F9:formula('F9'),F10:formula('F10'),unrelated,cacheC4:!!cell('C4')?.getElementsByTagName('v').length});
    }
    const calc=wb.getElementsByTagName('calcPr')[0];
    return {tipo,sheets,calc:calc.getAttribute('calcMode'),recalc:calc.getAttribute('fullCalcOnLoad'),registro:run.registro};
   },{input:fs.readFileSync(file).toString('base64'),tipo:i===0?'13':'ferias'});
   assert.equal(result.calc,'auto');assert.equal(result.recalc,'1');
   for(const s of result.sheets){
    assert.equal(s.unrelated,0,'Células não relacionadas alteradas em '+s.name);
    if(i===0&&s.name!=='Mês l 01'){assert.equal(s.C4,'P4+Q4+R4');assert.equal(s.C5,'S4');}
    if(i===0&&s.name==='Mês l 01'){assert.equal(s.C4,null);assert.equal(s.C5,null);}
    if(i===0){assert.equal(s.C8,'X4');assert.equal(s.C9,'Y4+Z4+AA4');assert.equal(s.C10,'AB4');assert.equal(s.D9,'-SUM(Y8:AA11)');assert.equal(s.D10,'-SUM(AB8:AB11)');assert.equal(s.E9,'Y3+Z3+AA3+Y7+Z7+AA7');assert.equal(s.E10,'AB3+AB7');assert.equal(s.F9,'C9+D9+E9');assert.equal(s.F10,'C10+D10+E10');}
    if(i===1){assert.equal(s.C4,'R4+S4+T4');assert.equal(s.C5,'U4');}
   }
   const generated=result.sheets.find(s=>s.name==='Mês l 11');assert(generated);assert.equal(generated.cacheC4,false);
   const names=result.sheets.map(s=>s.name);assert.equal(names.indexOf('Mês l 11'),names.indexOf('Mês l 10')+1);
   console.log(JSON.stringify({tipo:result.tipo,abas:result.sheets.length,historicoPreservado:true,formulasConferidas:true}));
  }
  if(process.argv.length<4)throw Error('Informe as planilhas de 13º e férias para executar a regressão completa.');
  console.log('PASS: mês 11, histórico, saldos fixos de janeiro, férias e recálculo ao abrir.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
