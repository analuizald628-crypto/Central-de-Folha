const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'FOLHA_TXT_Unificador.html'),'utf8');
let output;const ui={'#lote':{value:'2000'},'#folha':{files:[]},'#encargos':{files:[]},'#gerar':{},'#status':{}};
const ctx={TextDecoder,Uint8Array,Blob,URL:{createObjectURL:b=>{output=b;return 'blob:test';},revokeObjectURL(){}},setTimeout(){},document:{querySelector:s=>ui[s],createElement:()=>({click(){}})}};
vm.createContext(ctx);vm.runInContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],ctx);
const file=(name,text)=>({name,arrayBuffer:async()=>new TextEncoder().encode(text).buffer});
const line=['00000002000','00000000001','2140200002','2140300006','000011','000030','00200100400','00000000000000011050','000000','HISTÓRICO HECAD | PREDIAL','0','','','00120001005','00000000001'].join('|')+'|';
const parsed=ctx.separarLinhaSankhya(line,'teste.txt',1);assert.equal(parsed.cols.length,15);assert.equal(parsed.cols[9],'HISTÓRICO HECAD / PREDIAL');assert.equal(parsed.cols[13],'00120001005');assert.equal(parsed.cols[14],'00000000001');assert(parsed.ajustado);
assert.throws(()=>ctx.separarLinhaSankhya(line.replace('2140200002','ABC'),'teste.txt',1),/numérico/);
assert.throws(()=>ctx.separarLinhaSankhya(line.replace('|0|||','|0|campo indevido||'),'teste.txt',1),/finais/);
const cents=v=>BigInt(v.includes(',')?v.replace(/[.,]/g,''):v);
(async()=>{
 let rawInputs=[line,line.replace('HECAD | PREDIAL','NORMAL').slice(0,-1)];
 if(process.argv[2]&&process.argv[3])rawInputs=process.argv.slice(2,4).map(p=>new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(p)));
 ui['#folha'].files=[file('folha.txt',rawInputs[0])];ui['#encargos'].files=[file('encargos.txt',rawInputs[1])];
 const originals=(await Promise.all([ctx.lerArquivo(ui['#folha'].files[0]),ctx.lerArquivo(ui['#encargos'].files[0])])).flat();
 const before=originals.map(r=>[...r.cols]);await ui['#gerar'].onclick();assert(output,ui['#status'].textContent);
 const text=await output.text();const lines=text.split('\r\n');assert.equal(lines.length,before.length);
 let total=0n;lines.forEach((l,i)=>{const r=ctx.separarLinhaSankhya(l,'consolidado.txt',i+1);assert(!r.ajustado);assert.equal(r.cols.length,15);assert.equal(r.cols[0],'00000002000');assert.equal(r.cols[1],String(i+1).padStart(11,'0'));assert.deepEqual(Array.from(r.cols.slice(2)),Array.from(before[i].slice(2)));total+=cents(r.cols[7]);});
 assert.equal(total,before.reduce((n,r)=>n+cents(r[7]),0n));assert.equal(new Set(lines.map(l=>l.split('|')[1])).size,lines.length);
 for(const name of ['FOLHA_ORBIS_GTS_Validacao.html','FOLHA_Central.html']){const h=fs.readFileSync(path.join(root,name),'utf8');for(const m of h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!m[1].includes('application/json'))new Function(m[2]);assert(h.includes("replace(/[|\\r\\n]+/g,' / ')"));}
 console.log(JSON.stringify({lancamentos:lines.length,historicosAjustados:originals.filter(r=>r.ajustado).length,totalCentavos:String(total),camposFinanceirosPreservados:true,lote:'2000'}));
 console.log('PASS: unificação real, 15 campos, barras no histórico, lote único, sequência e valores preservados.');
})().catch(e=>{console.error(e);process.exitCode=1;});
