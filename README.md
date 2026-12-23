# preReq

Ferramentas para planejar disciplinas da graduação, num site estático (HTML, CSS e JavaScript puro, sem build e sem backend).

- **Árvore de disciplinas**: a matriz curricular como um grafo de dependências. Mostra o que está bloqueado, o que já pode ser cursado e o que cada disciplina destrava.
- **Grade horária**: escolha turmas de um período, veja conflitos de horário e vagas, e adicione disciplinas que não estejam na lista.
- **Seus próprios arquivos**: qualquer pessoa pode importar um JSON (gerado com ajuda de uma IA). Tudo fica no `localStorage` do navegador.
- **Tema claro e escuro**, com fontes grandes e legíveis.

> Ferramenta de apoio criada por estudantes. Não substitui a matriz curricular oficial nem o sistema acadêmico: confirme sempre pré-requisitos e vagas com a coordenação do curso.

## Como se usa

1. No primeiro acesso, escolha a **instituição** e o **curso**. A escolha fica salva e pode ser trocada a qualquer momento pelos seletores no topo de qualquer página.
2. Na página inicial, escolha entre **Árvore de disciplinas** e **Grade horária** (as duas opções aparecem lado a lado).
3. Na tela seguinte, escolha um dos arquivos disponíveis para aquele curso (do repositório ou importados por você) ou **importe um novo**, com link para o guia de importação.
4. Marque disciplinas concluídas (árvore) ou monte sua grade (grade horária). O progresso é salvo automaticamente.

## Páginas

| Página | O que faz |
|---|---|
| [index.html](index.html) | Início: escolha de instituição e curso (primeiro acesso) e das duas opções, árvore e grade. |
| [selecao.html](selecao.html) | Lista os arquivos do curso (`?tipo=arvore\|grade`) e permite importar. |
| [arvore.html](arvore.html) | Árvore de disciplinas. Recebe `?fonte=repo\|user&id=<id>`. |
| [grade.html](grade.html) | Grade horária. Recebe `?fonte=repo\|user&id=<id>`. |
| [planejamento.html](planejamento.html) | Planejamento do curso: disciplinas que faltam distribuídas por semestre, com choques de horário do histórico de grades (/1 com /1, /3 com /3). Permite vários planos com nome (duplicar para testar alternativas), com exportação e importação em arquivo. |
| [dados.html](dados.html) | Meus dados: exporta tudo o que está salvo no navegador em um arquivo e restaura a partir dele. |
| [guia.html](guia.html) | Guia de importação: prompts para IA, arquivos de exemplo e importador. |

### Árvore de disciplinas

- Colunas por período, setas de dependência, cor por área.
- Estados: **concluída**, **disponível** (borda dourada) e **bloqueada**.
- Clique numa disciplina disponível para concluí-la; clique numa concluída para desfazer.
- **Simular**: marque disciplinas para ver o que seria liberado, sem salvar nada. As marcadas na simulação aparecem em azul tracejado.
- Passe o mouse para ver pré-requisitos (com o que já foi cumprido) e o que a disciplina libera.
- Barras de progresso de horas obrigatórias e eletivas, busca por nome ou código e seção recolhível de eletivas/optativas.
- Pré-requisitos com `e`, `ou`, parênteses, correquisitos e mínimo de horas cursadas.

### Grade horária

- Lista de turmas por disciplina, com docente, horários e vagas.
- Prévia ao passar o mouse, conflitos em vermelho listrado, busca e filtro de turmas que conflitam.
- Resumo com disciplinas escolhidas, vagas somadas e número de conflitos.
- **Adicionar disciplina**: o botão no topo da lista abre um formulário (código, disciplina, turma, docente, vagas e quantos horários forem necessários) ou aceita um arquivo/texto JSON de turmas (`preReq/turmas@1`). As turmas adicionadas ficam salvas no navegador, entram na lista como se fizessem parte do arquivo (inclusive nos conflitos e no quadro) e podem ser editadas ou removidas. Usando o mesmo código de uma disciplina existente, a nova turma é somada a ela.

## Como rodar

O site publicado está em **https://yannidilly.github.io/preReq/**.

Para rodar localmente, use um servidor, porque o site busca os JSONs com `fetch` (abrir o HTML direto do disco não funciona):

```bash
python3 -m http.server 8000
# acesse http://localhost:8000
```

Funciona em qualquer hospedagem estática, como o GitHub Pages. Todos os caminhos são relativos.

## Estrutura

```
index.html  selecao.html  arvore.html  grade.html  guia.html
assets/
  css/   base.css (tema claro/escuro e componentes)  paginas.css  arvore.css  grade.css
  js/    tema.js         aplica o tema salvo no <head>
         icons.js        ícones SVG em estilo cartoon
         storage.js      camada única de localStorage
         prereq.js       parser e avaliador de expressões de pré-requisito
         historico.js    choques de horário entre semestres anteriores
         validate.js     validação dos formatos (navegador e Node)
         common.js       carregamento de dados, cabeçalho, tema, avisos, download
         contexto.js     instituição e curso escolhidos (une repositório e importados)
         importer.js     componente de importação (arrastar e soltar)
         home.js  selecao.js  arvore.js  grade.js  guia.js
data/
  catalog.json          índice GERADO dos arquivos do repositório
  arvores/<id>.json     árvores de disciplinas
  grades/<id>.json      grades horárias
guia/
  prompt-arvore.md  prompt-grade.md  prompt-turmas.md        prompts para colar na IA
  exemplo-arvore.json  exemplo-grade.json  exemplo-turmas.json   exemplos (dados fictícios)
tools/
  validar.js            validador de linha de comando
  gerar-catalogo.js     gera data/catalog.json
```

As páginas compartilham o mesmo tema (`base.css`), cabeçalho, botões, campos, selects e ícones. Novas páginas devem reaproveitar esses blocos e carregar `tema.js` no `<head>`.

## Instituição e curso

Os arquivos são agrupados por `meta.instituicao` e `meta.curso`. Os textos são comparados sem diferenciar maiúsculas, acentos e pontuação, então `"UFJF"` e `"ufjf"` são a mesma instituição. Mesmo assim, use sempre a mesma grafia (sigla da instituição e só o nome do curso) em todos os arquivos que devem aparecer juntos, por exemplo a árvore e a grade do mesmo curso. Detalhes como turno, habilitação ou ano vão em `titulo` e `versao`.

A lista de instituições e cursos do seletor é a união do que está no repositório com o que a pessoa importou. Ao importar um arquivo de outra instituição ou curso, o site avisa e oferece trocar para ele.

## Formatos de dados

Todo arquivo tem um campo `schema` que define o tipo: `preReq/arvore@1`, `preReq/grade@1` ou `preReq/turmas@1`. O formato completo está descrito nos prompts ([árvore](guia/prompt-arvore.md), [grade](guia/prompt-grade.md), [turmas](guia/prompt-turmas.md)) e demonstrado nos exemplos ([árvore](guia/exemplo-arvore.json), [grade](guia/exemplo-grade.json), [turmas](guia/exemplo-turmas.json)).

### Árvore (`preReq/arvore@1`), resumo

```jsonc
{
  "schema": "preReq/arvore@1",
  "meta":   { "id": "cc-ufjf-2023", "titulo": "...", "curso": "Ciência da Computação", "instituicao": "UFJF", "versao": "...", "fonte": "..." },
  "config": { "rotuloEletivas": "Eletivas", "horasEletivasMeta": 240 },
  "areas":  [ { "id": "FB", "nome": "Básica", "cor": "#2fb8c6" } ],
  "periodos": [ { "numero": 1, "horasRecomendadas": 360 } ],
  "disciplinas": [
    { "codigo": "DCC200", "nome": "Algoritmos II", "horas": 90, "tipo": "obrigatoria",
      "periodo": 2, "area": "FB", "prerequisitos": "DCC199" }
  ]
}
```

Sintaxe de `prerequisitos`: `A e B`, `A ou B`, `(A ou B) e C`, `BIO112*` (correquisito, nunca bloqueia) e `1560h` (horas totais cursadas). Códigos que não existem no arquivo contam como não cumpridos.

### Grade (`preReq/grade@1`), resumo

```jsonc
{
  "schema": "preReq/grade@1",
  "meta":   { "id": "cc-ufjf-2027-1", "titulo": "...", "curso": "Ciência da Computação", "instituicao": "UFJF", "periodoLetivo": "2027/1" },
  "turmas": [
    { "codigo": "DCC008", "disciplina": "Cálculo Numérico", "turma": "A", "docente": "...", "vagas": 5,
      "horarios": [ { "dia": "Segunda", "inicio": "10:00", "fim": "12:00", "local": "Secretaria" } ] }
  ]
}
```

O campo `codigo` é a chave que liga uma turma à disciplina correspondente na árvore, o que permite integrar os dois modos no futuro.

### Turmas avulsas (`preReq/turmas@1`)

Só `schema` e `turmas` (mesmos itens da grade, sem `meta`). Não é importado como arquivo próprio: serve para somar turmas a uma grade existente, pelo botão "Adicionar disciplina".

## Adicionar arquivos ao repositório

1. Gere o JSON (veja o guia de importação) e salve em `data/arvores/<id>.json` ou `data/grades/<id>.json`. O nome do arquivo deve ser igual a `meta.id`.
2. Regere o catálogo e valide:

```bash
node tools/gerar-catalogo.js          # atualiza data/catalog.json (o site lê só esse índice)
node tools/validar.js                 # valida tudo em data/ e guia/ e confere se o catálogo está atualizado
node tools/validar.js arquivo.json    # arquivos específicos
```

O validador retorna erros (que impedem a importação) e avisos (por exemplo, pré-requisitos que citam códigos fora do arquivo, ou disciplina que exige outra do mesmo período ou posterior). O catálogo é um arquivo gerado: não o edite à mão.

Quem não usa Git pode enviar o arquivo pelo navegador (upload no GitHub, que abre um Pull Request). O passo a passo ilustrado está em [guia.html#publicar](guia.html#publicar). O envio passa por análise antes de entrar no site, e o catálogo pode ser regenerado por quem revisa.

## Importação pelos usuários

Na tela de seleção (ou no guia), a pessoa arrasta um `.json`. O arquivo é validado no navegador e, se estiver correto, fica salvo no `localStorage` e aparece em "Seus arquivos" do curso a que pertence. Em caso de erro, o site lista os problemas e oferece "Copiar erros para a IA", que gera uma mensagem pronta para colar na conversa e pedir a correção.

O guia ([guia.html](guia.html)) oferece, para cada tipo (árvore, grade e turmas avulsas):

- o prompt pronto para copiar (com ou sem o arquivo de exemplo embutido);
- o arquivo de exemplo para anexar;
- o passo a passo e os problemas mais comuns.

## Dados no navegador

Todas as chaves usam o prefixo `preReq:`:

| Chave | Conteúdo |
|---|---|
| `preReq:prefs` | `{ instituicao, curso, tema }` |
| `preReq:user:<tipo>:<id>` | JSON importado pela pessoa |
| `preReq:progress:<tipo>:<fonte>:<id>` | Progresso: `{ concluidas: [...] }` na árvore, `{ selecao: { <codigo>: <turma> } }` na grade |
| `preReq:extras:grade:<fonte>:<id>` | `{ turmas: [...] }` adicionadas à grade pela pessoa |

`<tipo>` é `arvore` ou `grade`; `<fonte>` é `repo` ou `user`. O progresso e as turmas adicionadas são separados dos dados, então atualizar um arquivo não apaga as marcações. As chaves das versões antigas dos sites (`ufjf-cc-grade-arvore-v1`, `ufv-lcb-grade-arvore-v1` e `grade65AC-v1`) são migradas automaticamente na primeira abertura.

Limpar os dados do site ou trocar de navegador ou dispositivo reinicia tudo isso. Nada é enviado a servidor algum.

## Arquivos incluídos

| Arquivo | Origem |
|---|---|
| `data/arvores/cc-ufjf-2023.json` | Matriz Curricular 2023 de Ciência da Computação Integral (UFJF) e planilha de eletivas (94 disciplinas) |
| `data/arvores/cb-ufv.json` | Catálogo de Graduação da UFV, Licenciatura em Ciências Biológicas (47 obrigatórias e 153 optativas) |
| `data/grades/cc-ufjf-2027-1.json` | Turmas de 2027/1 de Ciência da Computação (UFJF) |
| `data/grades/cc-ufjf-2023-1.json` a `cc-ufjf-2026-3.json` | Histórico de turmas de Ciência da Computação (UFJF), de 2023/1 a 2026/3 |

## Histórico

Este projeto unifica três páginas que existiam separadas: a árvore de Ciência da Computação (UFJF), a árvore de Ciências Biológicas (UFV) e o montador de grade por período. As duas árvores passaram a ser um único visualizador alimentado por JSON, e o modo simulação da árvore foi removido.

## Sobre este projeto

Desenvolvido com o auxílio do [Claude Code](https://claude.com/claude-code): extração dos dados dos documentos oficiais, design e implementação.
