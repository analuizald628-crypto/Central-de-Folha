'use strict';
const BackupCentral = (()=>{
  const stores = {'orbis-folha-arquivos':'slots','orbis_conciliacao_txt':'arquivos'};
  const allowed = k => k==='folhaGtsApp_v1'||k==='orbis-folha-central-v2'||k.startsWith('robo_inss_')||k.startsWith('liqconc_');
  function open(name){return new Promise((resolve,reject)=>{const r=indexedDB.open(name,1);r.onupgradeneeded=()=>r.result.createObjectStore(stores[name]);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error('Feche as outras abas da Central e tente novamente.'));});}
  async function read(name){const db=await open(name);try{return await new Promise((resolve,reject)=>{const tx=db.transaction(stores[name]);const out=[];const r=tx.objectStore(stores[name]).openCursor();r.onsuccess=()=>{const c=r.result;if(c){out.push([c.key,c.value]);c.continue();}};tx.oncomplete=()=>resolve(out);tx.onerror=()=>reject(tx.error);});}finally{db.close();}}
  async function write(name,records,replace=false){const db=await open(name);try{await new Promise((resolve,reject)=>{const tx=db.transaction(stores[name],'readwrite');const s=tx.objectStore(stores[name]);if(replace)s.clear();for(const [key,value] of records)s.put(value,key);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('Gravação interrompida'));});}finally{db.close();}}
  const b64 = bytes=>{let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);};
  async function encode(v){
    if(v instanceof Blob)return {kind:typeof File!=='undefined'&&v instanceof File?'file':'blob',name:v.name,lastModified:v.lastModified,type:v.type,data:b64(new Uint8Array(await v.arrayBuffer()))};
    if(Array.isArray(v))return Promise.all(v.map(encode));
    if(v&&typeof v==='object'){const o={};for(const [k,x] of Object.entries(v))o[k]=await encode(x);return o;}return v;
  }
  function decode(v){if(v&&['file','blob'].includes(v.kind)){const b=Uint8Array.from(atob(v.data),c=>c.charCodeAt(0));return v.kind==='file'?new File([b],v.name,{type:v.type,lastModified:v.lastModified}):new Blob([b],{type:v.type});}if(Array.isArray(v))return v.map(decode);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,decode(x)]));return v;}
  async function hash(v){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(v))))).map(x=>x.toString(16).padStart(2,'0')).join('');}
  function local(){return Object.fromEntries(Object.keys(localStorage).filter(allowed).map(k=>[k,localStorage.getItem(k)]));}
  async function snapshot(){const databases={};for(const name of Object.keys(stores))databases[name]=await read(name);return {localStorage:local(),databases};}
  async function create(){const payload=await encode(await snapshot());return {format:'orbis-central-completo',version:1,createdAt:new Date().toISOString(),source:location.origin,payload,sha256:await hash(payload)};}
  async function validate(doc){
    if(doc.format!=='orbis-central-completo'||doc.version!==1)throw new Error('Este não é um backup completo. O JSON da Validação GTS deve ser importado no próprio módulo; ele não contém os ajustes dos Encargos e da Conciliação.');
    if(await hash(doc.payload)!==doc.sha256)throw new Error('Backup alterado ou incompleto: a verificação de integridade falhou.');
    const p=doc.payload;if(!p||!p.localStorage||!p.databases)throw new Error('Estrutura de backup inválida.');
    for(const [k,v] of Object.entries(p.localStorage))if(!allowed(k)||typeof v!=='string')throw new Error('Cadastro inválido no backup.');
    for(const name of Object.keys(stores)){if(!Array.isArray(p.databases[name]))throw new Error('Banco ausente: '+name);for(const record of p.databases[name])if(!Array.isArray(record)||record.length!==2||typeof record[0]!=='string')throw new Error('Registro de arquivo inválido.');}
    for(const name of Object.keys(p.databases))if(!stores[name])throw new Error('Banco desconhecido no backup.');
    return decode(p);
  }
  async function restore(doc){const next=await validate(doc),before=await snapshot();try{
    // Chaves ausentes no backup são preservadas. Chaves presentes são restauradas integralmente.
    for(const name of Object.keys(stores))await write(name,next.databases[name]);
    for(const [k,v] of Object.entries(next.localStorage))localStorage.setItem(k,v);
  }catch(e){try{for(const name of Object.keys(stores))await write(name,before.databases[name],true);for(const k of Object.keys(localStorage).filter(allowed))if(!(k in before.localStorage))localStorage.removeItem(k);for(const [k,v] of Object.entries(before.localStorage))localStorage.setItem(k,v);}catch(rollback){throw new Error('Falha ao restaurar e ao recuperar os dados anteriores. Guarde os backups e solicite suporte: '+rollback.message);}throw new Error('Não foi possível restaurar; os dados anteriores foram recuperados. '+e.message);}}
  return {create,validate,restore,encode,decode,hash};
})();
if(typeof document!=='undefined'){
let selected;
const el=id=>document.getElementById(id),message=t=>el('status').textContent=t;
function download(doc,name){const url=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
el('exportar').onclick=async()=>{el('exportar').disabled=true;try{message('Reunindo cadastros, mapeamentos, competências e arquivos…');const doc=await BackupCentral.create();download(doc,'backup_COMPLETO_central_'+new Date().toISOString().slice(0,10)+'.json');message('Backup completo gerado. Cadastros salvos: '+Object.keys(doc.payload.localStorage).length+'. Guarde este arquivo para importar no novo endereço.');}catch(e){message('Backup não concluído: '+e.message);}finally{el('exportar').disabled=false;}};
el('arquivo').onchange=async e=>{selected=null;el('restaurar').disabled=true;try{if(!e.target.files[0])return;const doc=JSON.parse((await e.target.files[0].text()).replace(/^\uFEFF/,''));await BackupCentral.validate(doc);selected=doc;el('resumo').textContent='Backup completo de '+new Date(doc.createdAt).toLocaleString('pt-BR')+'\nOrigem: '+doc.source+'\nCadastros e configurações: '+Object.keys(doc.payload.localStorage).length+'\nArquivos da mesa de entrada: '+doc.payload.databases['orbis-folha-arquivos'].length+' grupos\nConciliação: '+doc.payload.databases.orbis_conciliacao_txt.length+' competências\nOs registros presentes serão substituídos pelos do backup. Dados novos ausentes no backup serão mantidos.';el('restaurar').disabled=false;message('Integridade conferida.');}catch(e){el('resumo').textContent='';message(e.message);}};
el('restaurar').onclick=async()=>{if(!selected||!confirm('Feche as outras abas da Central. Restaurar os registros do backup neste navegador? Será baixada uma cópia dos dados atuais antes da restauração.'))return;el('restaurar').disabled=true;try{download(await BackupCentral.create(),'backup_ANTES_da_restauracao_'+Date.now()+'.json');message('Restaurando…');await BackupCentral.restore(selected);message('Backup restaurado com sucesso. Feche as abas antigas deste site e abra a Central novamente para carregar todos os ajustes.');}catch(e){message(e.message);}finally{el('restaurar').disabled=false;}};
}
