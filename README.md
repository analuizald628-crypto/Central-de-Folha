# Central de Folhas · ORBIS

Sistema em HTML e JavaScript para apoiar o fechamento mensal da folha.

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

Os relatórios de folha e as planilhas dos usuários não fazem parte deste repositório. Os dados utilizados pela aplicação ficam no navegador conforme o módulo e não são compartilhados automaticamente entre computadores. Trocar o endereço do site não transfere o armazenamento do navegador.

Os HTMLs podem conter cadastros e regras contábeis incorporados. Mantenha o repositório privado até revisar esses conteúdos e definir quem pode acessá-los.

O site atualmente publicado permanece independente desta cópia. Publicar a aplicação em outro endereço é uma etapa separada da transferência do código para o GitHub.
