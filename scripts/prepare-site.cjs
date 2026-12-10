const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const files = ['FOLHA_Central.html', 'FOLHA_Composicao_Contabil.html',
  'FOLHA_Conciliacao_Liquidos_Impostos.html', 'FOLHA_ORBIS_Encargos_Empresa.html',
  'FOLHA_ORBIS_GTS_Validacao.html', 'FOLHA_TXT_Unificador.html',
  'Provisões Trabalhistas - GTS.html', 'exceljs.min.js', 'FOLHA_Backup_Completo.html', 'backup-completo.js', 'colaboradores-csv.js', 'colaboradores-dp.js'];
// Verifica todos os insumos antes de preparar o pacote.
for (const name of files) fs.accessSync(path.join(root, name), fs.constants.R_OK);
fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
for (const name of files) fs.copyFileSync(path.join(root, name), path.join(root, 'dist', name));
fs.copyFileSync(path.join(root, 'FOLHA_Central.html'), path.join(root, 'index.html'));
fs.copyFileSync(path.join(root, 'FOLHA_Central.html'), path.join(root, 'dist', 'index.html'));
console.log('Pacote preparado em dist/. Não publica nem altera as permissões do site.');
