const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync(path.join(__dirname,'../FOLHA_ORBIS_GTS_Validacao.html'),'utf8');
for(const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g))if(!m[1].includes('application/json'))new Function(m[2]);
const data=id=>JSON.parse(html.match(new RegExp('<script[^>]*id="'+id+'"[^>]*>([\\s\\S]*?)</script>'))[1]);
const state={baseDados:[],depara:data('data-depara'),colaboradores:data('data-colaboradores'),contas:data('data-contas'),competencia:'11.2026',empresaAtiva:'MTZ'};
const ctx={state,DEFAULTS:{meta:{U1:'',V1:''}},Date,console};vm.createContext(ctx);
vm.runInContext(html.slice(html.indexOf('function normalizeLookupText('),html.indexOf('function fmtNum('))+html.slice(html.indexOf('function computeBaseDados('),html.indexOf('function computeResumo('))+html.slice(html.indexOf('function tokenizeCSVLine('),html.indexOf("document.getElementById('btnProcessReplace')")),ctx);
const pipe=(empresa=1)=>['00000002000','00000000001','2140100006','3310100008','000011','000030','00200100200','00000000000000100000','000000','FOLHA DE PAGAMENTO - 11.2026 - 8797 - DIAS BOLSA AUXILIO - NOME TESTE','0','','','00120008001',String(empresa).padStart(11,'0'),''].join('|');
const imported=ctx.parseTXTFolha('\uFEFF'+pipe(2)+'\r');assert.equal(imported.rows.length,1);assert.equal(imported.rows[0].debito,3310100008);assert.equal(imported.rows[0].credito,2140100006);assert.equal(imported.rows[0].valor,1000);assert.equal(imported.rows[0].empresa,'FILIAL');assert.equal(imported.rows[0].data,'2026-11-30');assert.equal(imported.rows[0].colaborador,'NOME TESTE');
assert.equal(ctx.parseTXTFolha(pipe().replace('00000000000000100000','1.001,39')).rows[0].valor,1001.39);
const untouched=JSON.stringify(state);assert.throws(()=>ctx.parseTXTFolha(pipe()+'\n'+pipe().replace('000030','000031')),/Linha 2/);assert.equal(JSON.stringify(state),untouched);
assert.throws(()=>ctx.parseTXTFolha(pipe(3)),/empresa/);assert.throws(()=>ctx.parseTXTFolha(pipe().replace('000011','000010')),/data/);
const legacy=[['1','1','123','100.00','','20261130','HISTORICO','','','','','','NOME TESTE'],['1','1','456','','100.00','20261130','HISTORICO','','','','','','NOME TESTE']].map(r=>r.map(s=>'"'+s+'"').join(',')).join('\r\n');
const old=ctx.parseTXTFolha(legacy);assert.equal(old.rows.length,1);assert.equal(old.rows[0].debito,123);assert.equal(old.rows[0].credito,456);assert.equal(old.rows[0].valor,100);
if(process.argv[2]){
 const bytes=fs.readFileSync(process.argv[2]);let text;try{text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);}catch{text=new TextDecoder('windows-1252').decode(bytes);}
 const lines=text.trim().split(/\r\n|\n|\r/);const result=ctx.parseTXTFolha(text);assert.equal(result.rows.length,lines.length);
 const expected=lines.reduce((sum,l)=>{const v=l.split('|')[7];return sum+BigInt(v.includes(',')?v.replace(/[.,]/g,''):v);},0n);const total=result.rows.reduce((sum,r)=>sum+BigInt(Math.round(r.valor*100)),0n);assert.equal(total,expected);
 state.baseDados=result.rows;const calculated=ctx.computeBaseDados();assert.equal(calculated.length,lines.length);
 result.rows.forEach((r,i)=>{const f=lines[i].split('|');assert.equal(r.debito,Number(f[3]));assert.equal(r.credito,Number(f[2]));assert.equal(calculated[i].debitoContabilizar,r.debito);assert.equal(calculated[i].creditoContabilizar,r.credito);assert(!r.historico.includes('\uFFFD'));});
 console.log(JSON.stringify({arquivoReal:{lancamentos:result.rows.length,totalCentavos:String(total),datas:[...new Set(result.rows.map(r=>r.data))],empresas:[...new Set(result.rows.map(r=>r.empresa))],contasPreservadas:true}}));
}
console.log('PASS: TXT pipe e legado, centavos, contas, empresas, datas, acentos e falha sem alterar a base.');
