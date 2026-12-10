# Central de Folhas · ORBIS

Sistema em HTML e JavaScript para apoiar o fechamento mensal da folha.

Base de referência da Validação atualizada para **10.2026**. Veja [o conteúdo recuperado e os limites da migração](BASE_OUTUBRO_2026.md). As edições já salvas no navegador não são substituídas automaticamente; use o botão “Aplicar base oficial 10.2026” quando desejar carregar a base distribuída.

## Funcionalidades

- Validação da folha e preparação de lançamentos.
- Cálculo e conferência dos encargos da empresa.
- Provisões trabalhistas de férias e décimo terceiro.
- Conciliação de líquidos e impostos.
- Composições contábeis em Excel.
- Consolidação dos arquivos TXT para conferência e importação no Sankhya.

## Executar

A entrada principal é `index.html`. Sirva esta pasta em um servidor HTTP estático para utilizar a Central e seus módulos na mesma origem. Não há etapa de compilação.

`FOLHA_Central.html` é uma cópia da entrada principal. Ao alterá-la, atualize também `index.html`.

## Dados e acesso

### Atualizar colaboradores com a planilha XLSM do DP

Em Validação da folha → Colaboradores → Importar planilha de Colaboradores, selecione o XLSM original. A aba ATIVOS é lida usando os resultados das fórmulas salvos no Excel, sem executar macros. A mesma importação atualiza Validação e Encargos neste navegador; feche as outras abas dos módulos antes e reabra Encargos depois. O cadastro XLSM também pode ser anexado na mesa de entrada da Central.

Um backup dos cadastros anteriores é baixado antes da gravação. Colaboradores ausentes na planilha não são excluídos; campos vazios, códigos inválidos e conflitos com mapeamentos já preenchidos não apagam os ajustes anteriores. Confira as pendências exibidas com o número da linha (empresa ausente, fórmula sem resultado, projeto sintético/inativo, CR antigo e conflitos de mapeamento). Linhas válidas são importadas mesmo com pendências em outras linhas. Para recalcular fórmulas sem resultado salvo, abra e salve o arquivo no Excel antes de reenviar.

Essa atualização entre os dois módulos é local. Ela não implementa sincronização entre computadores.

Os relatórios de folha e as planilhas dos usuários não fazem parte deste repositório. Os dados utilizados pela aplicação ficam no navegador conforme o módulo e não são compartilhados automaticamente entre computadores. Trocar o endereço do site não transfere o armazenamento do navegador.

Os HTMLs incluem cadastros, regras e dados contábeis incorporados. Na versão pública, esses conteúdos podem ser consultados por visitantes.

## Hospedagem pública no GitHub Pages

Endereço previsto: https://analuizald628-crypto.github.io/Central-de-Folha/

O site público funciona sem login e é publicado pelo GitHub Pages a partir da branch `main`, pasta raiz. Não depende do ChatGPT para executar os módulos.

A mudança de endereço não transfere os dados salvos no navegador do endereço antigo. Reimporte os arquivos e cadastros necessários no novo endereço. Cada pessoa continua usando seu próprio armazenamento local.

## Publicar correções

## Transferir todos os ajustes entre endereços

Use “Backup completo / Restaurar” na lateral da Central. Na origem, exporte no mesmo navegador e perfil em que os dados foram salvos. No destino, selecione o backup completo, confira o resumo e restaure. A ferramenta inclui os cadastros locais dos módulos, os TXTs da Conciliação guardados em IndexedDB e os arquivos salvos na mesa de entrada. O JSON antigo da Validação é parcial e deve ser importado apenas nesse módulo.

Feche as outras abas da Central durante exportação e restauração. A restauração baixa uma cópia dos dados atuais antes de gravar. As chaves presentes no backup substituem os registros correspondentes; as demais permanecem. Guarde os backups fora do repositório público. Dados exclusivamente em memória, arquivos nunca salvos e dados de outros navegadores/perfis não fazem parte da exportação.

### Procedimento de publicação

1. Atualize este repositório a partir de `main` e implemente a correção nos arquivos de origem.
2. Execute `node scripts/prepare-site.cjs` para preparar `dist/` e sincronizar as entradas da Central.
3. Confira o funcionamento afetado e envie a correção ao GitHub.
4. Aguarde a publicação do GitHub Pages e confira o endereço do site.

Com o GitHub Pages ativado para `main`, as próximas correções enviadas à branch são publicadas pelo próprio GitHub. Não há credenciais de implantação guardadas neste repositório.
