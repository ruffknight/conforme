![conforme](assets/banner.png)

# conforme

[English](README.md)

A lei portuguesa obriga os sites de empresas a mostrar certas informações: a ligação para o Livro de Reclamações, um NIF válido, o custo das chamadas para os números indicados e outras. São fáceis de esquecer e demoradas de verificar à mão.

O `conforme` lê as páginas principais de um site e diz o que encontrou, o que falta e o que uma pessoa deve confirmar, com a lei por trás de cada ponto.

```bash
npx github:ruffknight/conforme exemplo.pt
```

Precisa do Node 20.17 ou mais recente.

## O que verifica

| Tema | O que procura |
|---|---|
| Identificação da empresa | NIF com dígito de controlo válido, email, morada e dados do registo |
| Livro de Reclamações | Ligação para livroreclamacoes.pt na página inicial |
| Resolução alternativa de litígios | Entidade identificada e o respetivo site |
| Plataforma europeia ODR | Ligações esquecidas para a plataforma que encerrou em julho de 2025 |
| Custo das chamadas | A menção prevista na lei, de acordo com o tipo de número |
| Política de privacidade | Se existe, se abre e se cobre os pontos principais |
| Cookies e rastreadores | Rastreadores conhecidos no código, sem sinal de pedido de consentimento |
| Caixas pré-marcadas | Consentimento de marketing que já vem assinalado |
| Livre resolução em 14 dias | Nas lojas: o direito e o prazo |
| Acessibilidade | Nas lojas: um lembrete das regras de 2025 |

[Todas as regras, com fontes e limites](docs/rules.md) (em inglês)

## Opções

```
--shop / --no-shop   indica se é uma loja online (por omissão, deteta)
--no-consumers       o site nunca vende a consumidores
--lang pt|en         língua do relatório (por omissão, pt)
--markdown           relatório em Markdown
--json               relatório em JSON
--max-pages <n>      máximo de páginas a ler (por omissão, 12)
--timeout <segundos> limite por página (por omissão, 15)
```

O código de saída é 0 se nada faltar, 1 se faltar alguma coisa e 2 se não foi possível verificar.

## O que não faz

- **Não é aconselhamento jurídico.** Um relatório limpo não prova que o site cumpre a lei. Cobre só os pontos acima, e verifica se a informação existe, não se está certa.
- **Lê o HTML que o servidor envia** e não executa o JavaScript da página. Quando grande parte do site é construída no browser, avisa, e pede confirmação em vez de dizer que falta.
- **Não vê os cookies gravados por scripts.** Indica os rastreadores no código, e o comportamento confirma-se no browser.
- **Alguns sites bloqueiam visitas automáticas**, e nesse caso não há relatório.
- **As leis mudam.** Cada relatório mostra a data da última revisão das regras e avisa quando passaram mais de 180 dias.

## Contribuir

Encontrou um resultado errado ou uma lei que mudou? [Abra um issue](https://github.com/ruffknight/conforme/issues).

[Licença MIT](LICENSE)
