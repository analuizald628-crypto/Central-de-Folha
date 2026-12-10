(function(root){
 'use strict';
 const C=typeof module!=='undefined'&&module.exports?require('./colaboradores-csv.js'):root.ColabCSV;
 function cell(v){if(v===null||v===undefined)return '';if(typeof v==='object'){if('formula'in v||'sharedFormula'in v)return 'result'in v?cell(v.result):'#FORMULA_SEM_RESULTADO';if(v.error)return v.error;if(v.richText)return v.richText.map(t=>t.text).join('');if('text'in v)return v.text;}return v;}
 function fieldsFor(headers,rows,field){
   const fields=headers.map(field),groups=[];
   headers.forEach((v,i)=>{if(['CENTRO DE CUSTO SANKHYA','CENTRO CUSTO SANKHYA'].includes(C.norm(v)))groups.push(i);});
   if(groups.length>1){
     const numeric=groups.filter(i=>{const vals=rows.map(r=>cell(r.values[i])).filter(x=>x!==''&&x!==null);return vals.length&&vals.every(x=>/^\d+(?:\.0+)?$/.test(String(x).trim())||String(x).startsWith('#'));});
     if(numeric.length!==1)throw new Error('Não foi possível distinguir o código e a descrição das colunas Centro de Custo Sankhya. Confira os cabeçalhos.');
     const descriptions=groups.filter(i=>i!==numeric[0]);if(descriptions.length!==1)throw new Error('Mais de uma coluna de descrição do Centro de Custo Sankhya.');
     fields[numeric[0]]='centroCustoSankhyaCod';fields[descriptions[0]]='centroCustoSankhyaDesc';
   }
   return fields;
 }
 function prepare(headers,rows,field){
   const fields=fieldsFor(headers,rows,field),warnings=[];
   const prepared=rows.map(r=>({line:r.line,values:Array.from({length:fields.length},(_,i)=>cell(r.values[i]))})).filter(r=>fields.some((f,i)=>f&&String(r.values[i]).trim()));
   for(const row of prepared){
     fields.forEach((f,i)=>{
       if(!['codProjeto','centroCustoSankhyaCod'].includes(f))return;
       const raw=String(row.values[i]??'').trim(),n=Number(raw);
       let reason='';if(!raw||raw.startsWith('#')||raw==='-')reason='Código ausente ou fórmula sem resultado';
       else if(!/^\d+(?:\.0+)?$/.test(raw)||!Number.isSafeInteger(n)||n<=0)reason='Código não numérico ou inválido';
       else if(f==='codProjeto'&&(n%10===0||Number(String(n).slice(0,2))<11))reason='Projeto sintético ou inativo: precisa de código analítico';
       else if(f==='centroCustoSankhyaCod'&&String(n).startsWith('1'))reason='Centro de Custo antigo iniciado por 1';
       if(reason){warnings.push({line:row.line,reason:(f==='codProjeto'?'Projeto: ':'Centro de Custo: ')+reason+'. O mapeamento existente será mantido.'});row.values[i]='';}
     });
   }
   const groups=new Map(),issues=[];let duplicates=0;
   for(const row of prepared){const value=f=>row.values[fields.indexOf(f)];const key=C.norm(value('empresa'))+'|'+C.norm(value('nome'));if(!groups.has(key))groups.set(key,[]);groups.get(key).push(row);}
   const unique=[];
   for(const group of groups.values()){
     const conflict=['codProjeto','centroCustoSankhyaCod'].some(f=>new Set(group.map(r=>r.values[fields.indexOf(f)]).filter(v=>v!==''&&v!==null&&v!==undefined).map(String)).size>1);
     if(conflict){for(const row of group)issues.push({line:row.line,reason:row.values[fields.indexOf('nome')]+': colaborador repetido com mapeamentos diferentes na planilha. Nenhuma dessas linhas foi aplicada.'});continue;}
     const merged={...group[0],values:[...group[0].values]};
     for(const row of group.slice(1))fields.forEach((f,i)=>{if(f&&(merged.values[i]===''||merged.values[i]===null||merged.values[i]===undefined))merged.values[i]=row.values[i];});
     unique.push(merged);duplicates+=group.length-1;
   }
   if(duplicates)warnings.push({line:unique[0]?.line||1,reason:duplicates+' linha(s) repetida(s) da planilha foram desconsideradas; cada colaborador é atualizado uma vez por empresa.'});
   return {fields,rows:unique,warnings,issues,duplicates};
 }
 function mergeValidation(existing,prepared,fallback){
   const index=new Map(existing.filter(c=>!C.invalid(c)).map(c=>[C.company(c.empresa)+'|'+C.norm(c.nome),c]));
   const warnings=[...prepared.warnings];
   const rows=prepared.rows.map(row=>{
     const values=[...row.values],get=f=>values[prepared.fields.indexOf(f)];
     const old=index.get(C.company(get('empresa'),fallback)+'|'+C.norm(get('nome')));
     if(old)for(const [code,label]of [['codProjeto','projeto'],['centroCustoSankhyaCod','centroCustoSankhyaDesc']]){
       const i=prepared.fields.indexOf(code),previous=old[code],incoming=values[i];
       if(i>=0&&previous&&incoming&&Number(previous)!==Number(incoming)){
         warnings.push({line:row.line,reason:get('nome')+': '+code+' da planilha ('+incoming+') difere do cadastro ('+previous+'). Mapeamento cadastrado preservado; confira antes de alterar.'});
         values[i]='';const desc=prepared.fields.indexOf(label);if(desc>=0)values[desc]='';
       }
     }
     return {...row,values};
   });
   const result=C.merge(existing,rows,prepared.fields,fallback);
   return {...result,issues:[...(prepared.issues||[]),...result.issues],warnings};
 }
 function syncEncargos(existing,accepted){
   const records=existing.map(c=>({...c})),index=new Map(),warnings=[];let added=0,updated=0;
   const key=c=>C.company(c.empresa)+'|'+C.norm(c.nome);
   records.forEach((c,i)=>index.set(key(c),i));
   for(const {record:c,line}of accepted){
     const k=key(c),i=index.get(k);let target;
     if(i===undefined){target={nome:c.nome,empresa:c.empresa,cencus:'',projeto:''};index.set(k,records.length);records.push(target);added++;}
     else{target=records[i];updated++;}
     if(c.cod)target.cod=c.cod;
     for(const [from,to]of [['codProjeto','projeto'],['centroCustoSankhyaCod','cencus']]){
       const value=c[from];if(value===null||value===undefined||value==='')continue;
       if(target[to]&&Number(target[to])!==Number(value))warnings.push({line,reason:c.nome+': '+to+' nos Encargos ('+target[to]+') difere da planilha ('+value+'). Mapeamento dos Encargos preservado.'});
       else target[to]=value;
     }
   }
   return {records,added,updated,warnings};
 }
 function fromWorkbook(workbook,field,requireAtivos=false){
   const ativos=workbook.worksheets.find(s=>C.norm(s.name)==='ATIVOS');
   if(requireAtivos&&!ativos)throw new Error('A planilha .xlsm do DP precisa conter a aba ATIVOS. Nenhum cadastro foi alterado.');
   const sheet=ativos||workbook.worksheets.find(s=>s.state!=='hidden'&&s.state!=='veryHidden');
   if(!sheet)throw new Error('Nenhuma aba visível com cadastro encontrada.');
   const matrix=[];sheet.eachRow({includeEmpty:false},(row,line)=>matrix.push({line,values:row.values.slice(1).map(cell)}));
   const header=matrix.findIndex(r=>r.line<=50&&r.values.some(v=>field(cell(v))==='nome'));
   if(header<0)throw new Error('Cabeçalho com coluna Nome não encontrado na aba '+sheet.name+'.');
   if(!ativos){const fields=matrix[header].values.map(field);return {fields,rows:matrix.slice(header+1).map(r=>({...r,values:Array.from({length:fields.length},(_,i)=>cell(r.values[i]))})),sheet:sheet.name,sync:false};}
   const prepared=prepare(matrix[header].values,matrix.slice(header+1),field);
   return {...prepared,sheet:sheet.name,sync:!!ativos};
 }
 function storeBoth(storage,gts,enc){
   const keys=['folhaGtsApp_v1','robo_inss_colab_v1'],before=keys.map(k=>storage.getItem(k));
   try{storage.setItem(keys[0],JSON.stringify(gts));storage.setItem(keys[1],JSON.stringify(enc));}
   catch(e){try{keys.forEach((k,i)=>before[i]===null?storage.removeItem(k):storage.setItem(k,before[i]));}catch(rollback){throw new Error('Falha de armazenamento. Guarde o backup de segurança para recuperar a base: '+rollback.message);}throw new Error('Importação não salva. As bases anteriores foram recuperadas: '+e.message);}
 }
 const api={cell,prepare,fromWorkbook,mergeValidation,syncEncargos,storeBoth};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ColabDP=api;
})(globalThis);
