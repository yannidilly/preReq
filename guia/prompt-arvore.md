Você vai converter uma matriz curricular (PDF, planilha, tabela ou texto que eu anexei/colei) em um arquivo JSON no formato "preReq/arvore@1", usado por um site de "árvore de disciplinas" (grafo de pré-requisitos). Junto com este prompt segue um arquivo de exemplo (exemplo-arvore.json): copie a estrutura dele exatamente.

## O que entregar
- Responda com UM único bloco de código ```json contendo o arquivo completo. Sem comentários dentro do JSON, sem vírgulas sobrando, sem "..." e sem abreviar a lista.
- Depois do bloco, escreva uma seção "Dúvidas e suposições" listando tudo que você não conseguiu confirmar na fonte, ou deixe-a vazia se não houver.
- Não invente dados. Se algo não estiver na fonte (horas, pré-requisito, período), não chute: deixe de fora ou registre em "observacao" e cite na seção de dúvidas.

## Formato

{
  "schema": "preReq/arvore@1",
  "meta": {
    "id": "...", "titulo": "...", "curso": "...", "instituicao": "...",
    "versao": "...", "fonte": "..."
  },
  "config": { "rotuloEletivas": "Eletivas", "horasEletivasMeta": 240 },
  "areas": [ { "id": "...", "nome": "...", "cor": "#rrggbb" } ],
  "periodos": [ { "numero": 1, "horasRecomendadas": 360 } ],
  "disciplinas": [ { ... } ]
}

### meta
- id (obrigatório): identificador curto em minúsculas, números e hífen, ex.: "cc-ufjf-2023". Vira o nome do arquivo.
- titulo, curso, instituicao (obrigatórios): textos. O site agrupa os arquivos por instituição e curso comparando esses textos (sem diferenciar maiúsculas e acentos), então escreva SEMPRE do mesmo jeito: a instituição pela sigla usual ("UFJF", "UFV", "USP") e o curso só com o nome ("Ciência da Computação"), sem turno, habilitação ou ano. Esses detalhes vão em "titulo" e "versao".
- versao (opcional): ex.: "Matriz 2023". fonte (opcional): documento de onde os dados saíram.

### config (opcional)
- rotuloEletivas: nome no plural usado na tela, ex.: "Eletivas" ou "Optativas".
- horasEletivasMeta: horas de eletivas exigidas para formar. Inclua sempre que houver eletivas.
- horasObrigatoriasMeta: só use se a meta oficial for diferente da soma das obrigatórias.

### areas (obrigatório)
Categorias que definem a COR de cada disciplina (ex.: Básica/Tecnológica/Humanística, ou os departamentos/prefixos de código). Cada disciplina referencia uma área.
- id: texto curto único (ex.: "FB"). nome: texto legível. cor: hexadecimal #rrggbb.
- Use cores distintas entre si e legíveis sobre fundo escuro (nem muito escuras, nem quase brancas).
- Se a fonte não tiver categorias, use o prefixo do código (DCC, MAT, BIO...) como área.
- Disciplinas eletivas são agrupadas na tela por área; se a fonte agrupa eletivas por áreas de conhecimento, crie essas áreas.

### periodos (opcional)
Lista de { numero, horasRecomendadas }. Só inclua se a fonte informar a carga recomendada por período.

### disciplinas (obrigatório)
Uma entrada por disciplina:
- codigo (obrigatório): exatamente como na fonte, sem espaços ("DCC199"; se a fonte escreve "BIO 111", use "BIO111"). Único no arquivo.
- nome (obrigatório) e horas (obrigatório, número; carga horária total).
- tipo (obrigatório): "obrigatoria" ou "eletiva" (inclui "optativa").
- periodo: inteiro >= 1, OBRIGATÓRIO para "obrigatoria" (período sugerido na grade) e proibido para "eletiva".
- area (obrigatório): id de uma área declarada em "areas".
- prerequisitos (opcional): expressão em texto, veja abaixo. Omita se não houver.
- prerequisitoVariavel (opcional): true quando a fonte diz que o pré-requisito é "variável"/definido a cada oferta (ex.: tópicos especiais, seminários). Nesse caso omita "prerequisitos".
- observacao (opcional): qualquer informação útil que não cabe nos campos (ex.: componente prática, equivalência antiga).

## Sintaxe de "prerequisitos"
- Códigos separados por "e" e "ou": "DCC199 e MAT154", "BIO111 ou BIO113".
- Parênteses para agrupar: "(BIO111 ou BIO113) e BIO112". Sempre use parênteses ao misturar "e" com "ou".
- Sufixo * = correquisito (pode ser cursada junto, nunca bloqueia): "BIO112*".
- Horas totais cursadas: número seguido de h: "DCC203 e 1560h". Para "1500 tot", escreva "1500h".
- Escreva "e" e "ou" em minúsculas, tudo separado por espaço.
- Só use códigos de disciplinas que EXISTEM neste arquivo. Se a fonte cita um código que não está na lista (equivalência antiga, disciplina de outro curso), retire-o da expressão e registre em "observacao" (ex.: "Também referencia DCC107, fora deste catálogo."). Exceção: se ele fizer parte de um "ou" cujas outras alternativas existem, retire só a alternativa ausente e anote.
- Não crie ciclos (A exige B e B exige A). Correquisitos mútuos com * são permitidos.

## Regras de qualidade
1. Inclua TODAS as disciplinas obrigatórias e TODAS as eletivas da fonte. Confira a contagem ao final e informe-a na seção de dúvidas ("N obrigatórias, M eletivas").
2. Confira se a soma das horas das obrigatórias bate com o total da fonte, quando ele existir, e avise se não bater.
3. Mantenha a ordem da fonte (por período; depois eletivas por área).
4. Texto em português com a acentuação original. Aspas duplas padrão, UTF-8.
5. Toda "area" usada deve estar em "areas", e toda área declarada deve ser usada.
6. Antes de responder, releia o JSON como se fosse validá-lo: campos obrigatórios presentes, códigos únicos, pré-requisitos apontando para códigos existentes, sem ciclos.

Minha fonte de dados está anexada/colada abaixo ou nesta conversa. Comece a conversão.
