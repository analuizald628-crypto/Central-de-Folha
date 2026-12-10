# Base de referência de outubro de 2026

Atualização de 10/12/2026, a partir do backup de Validação identificado como competência 10.2026, sem alterar as datas reais dos lançamentos.

## Conteúdo recuperado

Atualização posterior em 10/12/2026: o CSV limpo conferido foi mesclado à base de colaboradores da Validação e dos Encargos. As duas bases distribuídas agora têm 408 colaboradores válidos: 394 atualizados e 14 adicionados na Validação. Campos vazios não substituíram Projetos, Centros de Custo ou códigos existentes. Mapeamentos de eventos, contas e lançamentos foram preservados.

- 3.407 lançamentos da base de Validação.
- 223 regras de eventos e 262 mapeamentos de contas.
- 447 contas no plano cadastrado.
- 396 registros válidos de colaboradores no backup, consolidados por nome normalizado com a base anterior, resultando em 394 nomes únicos.
- 758 registros contendo conteúdo binário de arquivo não foram incluídos na base distribuída. O backup original permanece intacto fora do repositório.
- Base inicial dos colaboradores de Encargos sincronizada a partir dos cadastros válidos da Validação. Isso não equivale a recuperar ajustes próprios dos Encargos que não estão no backup de Validação.

## Aplicação

Em um navegador novo, a Validação abre com a referência de outubro. Em navegadores com dados já salvos, as edições locais são preservadas. O botão “Aplicar base oficial 10.2026” baixa primeiro um backup do estado atual e substitui apenas a Validação pela base de referência. As rotinas de backup completo, conferência do 13º, provisões e demais correções recentes continuam disponíveis.

## Ajustes que dependem do navegador antigo

O backup completo localizado em 10/12/2026 foi exportado do endereço do GitHub, não da Central antiga. Não contém cadastros próprios de Encargos, arquivos da mesa de entrada nem TXTs guardados da Conciliação. Não foi usado para declarar esses módulos atualizados até outubro.

Para recuperar esses ajustes, exporte “Backup completo / Restaurar” no endereço antigo, no mesmo perfil de navegador em que eram utilizados. Importe o arquivo no novo site. Não envie o backup completo ao repositório público.
