Você vai converter uma lista de turmas avulsas (PDF, planilha, tabela ou texto que eu anexei/colei) em um arquivo JSON no formato "preReq/turmas@1". Esse arquivo NÃO é uma grade completa: ele serve para somar turmas a uma grade horária que já existe no site (por exemplo, disciplinas que ficaram de fora da lista original). Junto com este prompt segue um arquivo de exemplo (exemplo-turmas.json): copie a estrutura dele exatamente.

## O que entregar
- Responda com UM único bloco de código ```json contendo o arquivo completo. Sem comentários dentro do JSON, sem vírgulas sobrando, sem "..." e sem abreviar.
- Depois do bloco, escreva uma seção "Dúvidas e suposições" listando tudo que você não conseguiu confirmar na fonte, ou deixe-a vazia se não houver.
- Não invente dados. Se faltar horário, docente ou vagas na fonte, registre na seção de dúvidas em vez de chutar.

## Formato

{
  "schema": "preReq/turmas@1",
  "turmas": [
    {
      "codigo": "DCC008", "disciplina": "Cálculo Numérico", "turma": "A",
      "docente": "Nome do Docente", "vagas": 5,
      "horarios": [
        { "dia": "Segunda", "inicio": "10:00", "fim": "12:00", "local": "Sala 101" }
      ]
    }
  ]
}

Não há "meta" nem "config": o arquivo só tem "schema" e "turmas".

### turmas (obrigatório, pelo menos 1)
Uma entrada por turma (cada turma de cada disciplina é um item separado):
- codigo (recomendado): código da disciplina como na fonte, sem espaços. Se a disciplina já existe na grade, use o MESMO código e o MESMO nome dela, e a turma será somada a ela. O par codigo + turma deve ser único.
- disciplina (obrigatório): nome da disciplina.
- turma (obrigatório): identificação da turma, em texto ("A", "B", "01").
- docente (opcional): nome completo como na fonte.
- vagas: inteiro >= 0, ou null se a fonte não informa.
- horarios (obrigatório, pelo menos 1): lista de encontros semanais:
  - dia: exatamente um de "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo" (com acento e inicial maiúscula).
  - inicio e fim: "HH:MM" em 24 horas, com zero à esquerda ("08:00", "21:00"). O fim deve ser depois do início.
  - local (opcional): sala, laboratório ou "EAD"; omita ou use null se não houver.
  - Disciplina que ocorre em dois dias é UMA turma com DOIS itens em horarios.

## Regras de qualidade
1. Inclua TODAS as turmas da fonte e informe a contagem na seção de dúvidas.
2. Converta códigos de horário da instituição (como "35T23") APENAS se a fonte trouxer a tabela de equivalência; caso contrário, peça a tabela em vez de adivinhar.
3. Texto em português com a acentuação original. Aspas duplas padrão, UTF-8.
4. Antes de responder, releia o JSON como se fosse validá-lo: campos obrigatórios presentes, dias escritos corretamente, horas no formato HH:MM, pares codigo + turma sem repetição.

Minha fonte de dados está anexada/colada abaixo ou nesta conversa. Comece a conversão.
