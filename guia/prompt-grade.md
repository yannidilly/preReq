Você vai converter uma oferta de turmas de um período letivo (PDF, planilha, tabela ou texto que eu anexei/colei) em um arquivo JSON no formato "preReq/grade@1", usado por um site que monta grades horárias e detecta conflitos de horário. Junto com este prompt segue um arquivo de exemplo (exemplo-grade.json): copie a estrutura dele exatamente.

## O que entregar
- Responda com UM único bloco de código ```json contendo o arquivo completo. Sem comentários dentro do JSON, sem vírgulas sobrando, sem "..." e sem abreviar a lista de turmas.
- Depois do bloco, escreva uma seção "Dúvidas e suposições" listando tudo que você não conseguiu confirmar na fonte, ou deixe-a vazia se não houver.
- Não invente dados. Se faltar horário, docente ou vagas na fonte, registre na seção de dúvidas em vez de chutar.

## Formato

{
  "schema": "preReq/grade@1",
  "meta": {
    "id": "...", "titulo": "...", "curso": "...", "instituicao": "...", "periodoLetivo": "2027/1"
  },
  "turmas": [
    {
      "codigo": "DCC008", "disciplina": "Cálculo Numérico", "turma": "A",
      "docente": "Nome do Docente", "vagas": 5,
      "horarios": [
        { "dia": "Segunda", "inicio": "10:00", "fim": "12:00", "local": "Secretaria" }
      ]
    }
  ]
}

### meta
- id (obrigatório): identificador curto em minúsculas, números e hífen, ex.: "cc-ufjf-2027-1". Vira o nome do arquivo.
- titulo, curso, instituicao e periodoLetivo (obrigatórios): textos (periodoLetivo ex.: "2027/1"). O site agrupa os arquivos por instituição e curso comparando esses textos (sem diferenciar maiúsculas e acentos), então escreva SEMPRE do mesmo jeito: a instituição pela sigla usual ("UFJF", "UFV", "USP") e o curso só com o nome ("Ciência da Computação"). Se você também for gerar a árvore de disciplinas do mesmo curso, use exatamente os mesmos textos de instituicao e curso nos dois arquivos.

### turmas (obrigatório)
Uma entrada por turma (cada turma de cada disciplina é um item separado):
- codigo (recomendado): código da disciplina como na fonte, sem espaços. Identifica a disciplina; turmas da mesma disciplina devem ter o mesmo código e o mesmo nome.
- disciplina (obrigatório): nome da disciplina.
- turma (obrigatório): identificação da turma, em texto ("A", "B", "01"). O par codigo + turma deve ser único.
- docente (opcional): nome completo como na fonte. Vários docentes: separe por vírgula no mesmo texto.
- vagas: inteiro >= 0, ou null se a fonte não informa. Se a fonte separa vagas por tipo (cotas, curso), use o total que se aplica ao curso do arquivo e avise na seção de dúvidas.
- horarios (obrigatório, pelo menos 1): lista de encontros semanais:
  - dia: exatamente um de "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado", "Domingo" (com acento e inicial maiúscula).
  - inicio e fim: "HH:MM" em 24 horas, com zero à esquerda ("08:00", "21:00"). O fim deve ser depois do início.
  - local (opcional): sala, laboratório ou "EAD"; omita ou use null se não houver.
  - Disciplina que ocorre em dois dias é UMA turma com DOIS itens em horarios.
  - Aula de 4 horas contínuas é um único horário (ex.: 08:00 a 12:00); só separe se houver intervalo real.

## Regras de qualidade
1. Inclua TODAS as turmas da fonte. Confira a contagem ao final e informe-a na seção de dúvidas ("N turmas de M disciplinas").
2. Converta horários como "2M12" ou "35T23" (códigos de horário da instituição) APENAS se a fonte trouxer a tabela de equivalência; caso contrário, peça a tabela em vez de adivinhar.
3. Texto em português com a acentuação original. Aspas duplas padrão, UTF-8.
4. Antes de responder, releia o JSON como se fosse validá-lo: campos obrigatórios presentes, dias escritos corretamente, horas no formato HH:MM, pares codigo + turma sem repetição.

Minha fonte de dados está anexada/colada abaixo ou nesta conversa. Comece a conversão.
