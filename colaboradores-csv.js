(function(root){
  'use strict';
  const binary=/PK[\x00-\x1f]|Content_Types\.xml|xl\/worksheets|\uFFFD|[\x00-\x08\x0b\x0c\x0e-\x1f]/;
  function invalid(c){const name=String(c.nome||'').trim();return !name||!/[A-Za-zÀ-ž]/.test(name)||/[^\p{L}\p{M} .'-]/u.test(name)||Object.values(c).some(v=>binary.test(String(v??'')));}
  function parse(text){
    text=String(text).replace(/^\uFEFF/,'');
    const header=text.split(/\r\n|\r|\n/,1)[0];
    const delimiter=header.includes(';')?';':header.includes('\t')?'\t':',';
    const rows=[];let fields=[],value='',quoted=false,line=1,start=1,quoteError=false;
    const flush=()=>{fields.push(value);if(fields.some(v=>v.trim()))rows.push({values:fields,line:start,error:quoteError});fields=[];value='';quoteError=false;start=line;};
    for(let i=0;i<text.length;i++){
      const ch=text[i];
      if(ch==='"'){
        if(quoted&&text[i+1]==='"'){value+='"';i++;}
        else if(quoted){quoted=false;}
        else if(value===''){quoted=true;}
        else{value+=ch;quoteError=true;}
      }else if(ch===delimiter&&!quoted){fields.push(value);value='';}
      else if(ch==='\r'||ch==='\n'){
        if(ch==='\r'&&text[i+1]==='\n')i++;
        line++;
        if(quoted)value+='\n';else flush();
      }else value+=ch;
    }
    if(quoted)quoteError=true;
    if(value||fields.length)flush();
    return rows;
  }
  function company(v,fallback){const s=String(v||fallback||'MATRIZ').trim().toUpperCase();return ['MTZ','MATRIZ','1'].includes(s)?'MATRIZ':['FILIAL','2'].includes(s)?'FILIAL':s;}
  function norm(v){return String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase();}
  function merge(existing,rows,fields,fallback){
    const records=existing.map(c=>({...c})),issues=[],accepted=[];let added=0,updated=0;
    const index=new Map();records.forEach((c,i)=>{if(!invalid(c))index.set(company(c.empresa)+'|'+norm(c.nome),i);});
    for(let n=0;n<rows.length;n++){
      const row=Array.isArray(rows[n])?{values:rows[n],line:n+2}:rows[n];
      if(row.error||row.values.length!==fields.length){issues.push({line:row.line,reason:'Quantidade de colunas ou aspas inválidas'});continue;}
      const rec={};let reason='';
      fields.forEach((f,i)=>{
        if(!f)return;const raw=String(row.values[i]??'').trim();
        if(f==='codProjeto'||f==='centroCustoSankhyaCod'){
          if(raw&&!/^\d+(?:[.,]0+)?$/.test(raw)){reason='Código de Projeto ou CR inválido';return;}
          rec[f]=raw?Number(raw.replace(',','.')):null;
        }else rec[f]=raw;
      });
      if(reason||invalid(rec)){issues.push({line:row.line,reason:reason||'Nome ausente ou conteúdo corrompido'});continue;}
      if(fields.includes('empresa')&&!rec.empresa){issues.push({line:row.line,reason:'Empresa não informada na planilha'});continue;}
      rec.empresa=company(rec.empresa,fallback);
      if(!['MATRIZ','FILIAL'].includes(rec.empresa)){issues.push({line:row.line,reason:'Empresa inválida'});continue;}
      const key=rec.empresa+'|'+norm(rec.nome),i=index.get(key);
      if(i!==undefined){for(const [f,v]of Object.entries(rec))if(v!==null&&v!=='')records[i][f]=v;updated++;}
      else{index.set(key,records.length);records.push(rec);added++;}
      accepted.push({line:row.line,record:{...rec}});
    }
    return {records,issues,added,updated,accepted};
  }
  function stringify(headers,rows){const esc=v=>{const s=String(v??'');return /[;\x22\r\n]/.test(s)?String.fromCharCode(34)+s.replace(/\x22/g,String.fromCharCode(34,34))+String.fromCharCode(34):s;};return '\uFEFF'+[headers,...rows].map(r=>r.map(esc).join(';')).join('\r\n');}
  const api={invalid,parse,merge,company,norm,stringify};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ColabCSV=api;
})(globalThis);
