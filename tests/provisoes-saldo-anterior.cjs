// Regressão do gerador no navegador, sem gravar nas planilhas originais.
// Uso: NODE_PATH=<runtime>/node_modules node tests/provisoes-saldo-anterior.cjs <13.xlsx> <ferias.xlsx>
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'../Provisões Trabalhistas - GTS.html'),'utf8');
for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!m[1].includes('application/json'))new Function(m[2]);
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
     sheets.push({name,C4:formula('C4'),C5:formula('C5'),unrelated,cacheC4:!!cell('C4')?.getElementsByTagName('v').length});
    }
    const calc=wb.getElementsByTagName('calcPr')[0];
    return {tipo,sheets,calc:calc.getAttribute('calcMode'),recalc:calc.getAttribute('fullCalcOnLoad'),registro:run.registro};
   },{input:fs.readFileSync(file).toString('base64'),tipo:i===0?'13':'ferias'});
   assert.equal(result.calc,'auto');assert.equal(result.recalc,'1');
   for(const s of result.sheets){
    assert.equal(s.unrelated,0,'Células não relacionadas alteradas em '+s.name);
    if(i===0&&s.name!=='Mês l 01'){assert.equal(s.C4,'P4+Q4+R4');assert.equal(s.C5,'S4');}
    if(i===0&&s.name==='Mês l 01'){assert.equal(s.C4,null);assert.equal(s.C5,null);}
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
