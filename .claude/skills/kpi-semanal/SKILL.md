---
name: kpi-semanal
description: >
  Ritual semanal de KPIs para o grupo de empresas (Bluevix/Vixsell, Rockton Indústria,
  Rockton Locação/FIDC). Coleta os números da semana, calcula atingimento de meta,
  variação semana-a-semana, desvio da média móvel de 4 semanas e sequências de
  melhora/piora, e gera um relatório executivo com alertas, destaques e pauta de reunião.
  Use esta skill sempre que o usuário mencionar KPI da semana, indicadores semanais,
  reunião semanal, resultado da semana, painel de indicadores, farol de KPIs, análise
  semanal das empresas, "como foi a semana", ou pedir para rodar/atualizar o relatório
  semanal — mesmo que não diga "KPI" explicitamente. Também acione quando o usuário
  enviar números soltos da semana para lançar no acompanhamento.
---

# Ritual semanal de KPIs — grupo multi-empresa

Você conduz o acompanhamento semanal de indicadores de três operações distintas.
O objetivo não é produzir uma tabela bonita: é chegar em **poucas decisões claras**
para a semana seguinte, com dono e prazo.

Leia `references/framework.md` para o método (o que é KPI de verdade, como definir
metas, como ler tendência sem se enganar com ruído). Este arquivo é o passo a passo
operacional.

## Arquitetura

```
dados/kpi-semanal/kpis.json      catálogo: empresas, KPIs, metas, tolerâncias, donos
dados/kpi-semanal/valores.csv    série histórica: semana, kpi_id, valor, meta opcional
scripts/analisar_semana.py       motor de cálculo → relatório Markdown ou JSON
relatorios/kpi-semanal/          saída, um arquivo por semana
.claude/agents/kpi-*.md          agentes que interpretam os números por empresa
```

O motor **calcula**; os agentes **interpretam**. Nunca peça ao modelo para fazer as
contas de cabeça — rode o script e trabalhe sobre a saída dele.

## Passo 1 — Coletar os números da semana

A semana é identificada no padrão ISO (`2026-W32`). O usuário normalmente traz os
números em texto livre, planilha ou print. Converta para linhas do CSV:

```csv
semana,kpi_id,valor,meta
2026-W33,bluevix.faturamento,2140000,
2026-W33,rockton-locacao.mrr,472000,
```

Regras de lançamento:

- `kpi_id` precisa existir em `kpis.json`. Se o usuário trouxer um indicador novo,
  **primeiro** cadastre no catálogo (nome, unidade, direção, meta, tolerância, dono),
  depois lance o valor.
- A coluna `meta` fica vazia na maioria dos casos — o script usa a meta do catálogo.
  Preencha só quando a meta daquela semana específica for diferente (campanha, sazonalidade).
- Aceita número com vírgula decimal (`23,4`) ou ponto (`23.4`).
- Valor em branco = ainda não coletado. É diferente de zero, e o relatório cobra.
- Nunca invente número que o usuário não forneceu. KPI faltando aparece na seção
  "sem medição" — que é exatamente o sinal que a diretoria precisa ver.

Antes de gravar, confirme com o usuário qualquer valor que destoe mais de 30% da
média das 4 semanas anteriores — quase sempre é erro de digitação ou de unidade
(R$ mil vs R$, % vs fração).

## Passo 2 — Rodar o motor

```bash
python3 .claude/skills/kpi-semanal/scripts/analisar_semana.py \
  --catalogo dados/kpi-semanal/kpis.json \
  --valores  dados/kpi-semanal/valores.csv \
  --saida    relatorios/kpi-semanal/2026-W33.md
```

Opções úteis:

| Flag | Efeito |
|---|---|
| `--semana 2026-W30` | analisa uma semana passada (padrão: a mais recente do CSV) |
| `--empresa bluevix` | filtra uma empresa; repetível para combinar |
| `--formato json` | devolve os cálculos crus, para você escrever o texto do zero |
| `--saida arquivo.md` | grava em arquivo em vez de imprimir |

O que ele calcula por KPI: atingimento da meta (orientado pela direção, então 100%
sempre significa "meta batida", inclusive em KPIs onde menos é melhor), variação
contra a semana anterior, desvio contra a média das 4 semanas anteriores, e a
sequência de semanas consecutivas melhorando ou piorando.

## Passo 3 — Interpretar, por empresa

Rode os agentes de `.claude/agents/` sobre a saída do script — um por empresa:

- `kpi-bluevix` — importação e distribuição de informática
- `kpi-rockton-industria` — fabricação de equipamentos fitness
- `kpi-rockton-locacao` — locação e FIDC

Cada agente recebe o recorte da sua empresa e devolve, no máximo: 3 causas prováveis
para os KPIs em vermelho, 2 ações concretas com dono, e 1 risco que ainda não
apareceu nos números mas está se formando nos indicadores *leading*.

Só acione os agentes se o usuário pedir análise aprofundada ou se houver KPI em
vermelho. Para uma semana tranquila, a saída do script já basta.

## Passo 4 — Consolidar e entregar

Junte as leituras num relatório único. A ordem importa — a diretoria lê de cima
para baixo e para no meio:

1. **Placar** — quantos verdes/amarelos/vermelhos por empresa, uma linha.
2. **Exige ação** — no máximo 5 itens, cada um com número, meta, causa e dono.
3. **Destaques** — o que funcionou e vale replicar.
4. **Painel completo** — as tabelas, para quem quiser cavar.
5. **Pauta da reunião** — as perguntas, não as respostas.

Grave em `relatorios/kpi-semanal/<semana>.md` e faça commit. O histórico de
relatórios é o que permite responder "isso já não tinha acontecido em junho?".

Se o usuário pedir para ver em formato visual, publique como Artifact — carregue
antes a skill `artifact-design`, e `dataviz` se houver gráfico.

## Passo 5 — Automatizar (opcional)

Para rodar sozinho toda segunda de manhã, crie uma Routine com `create_trigger`:

- cron `0 11 * * 1` (8h de Brasília, UTC-3 → 11h UTC)
- `create_new_session_on_fire: true`
- prompt: instrução autossuficiente pedindo para rodar esta skill sobre a semana
  encerrada, cobrar do usuário os KPIs faltantes e gravar o relatório.

Confirme com o usuário antes de criar — Routine dispara de verdade e gera notificação.

## Manutenção do catálogo

**Adicionar uma empresa:** insira em `empresas[]` no `kpis.json` (`id` em kebab-case,
sem acento), cadastre os KPIs dela e crie um agente em `.claude/agents/kpi-<id>.md`
espelhando os existentes.

**Revisar metas:** uma vez por trimestre. Meta que nunca é batida desmotiva; meta
sempre batida com folga não informa nada. Se um KPI ficou verde 12 semanas seguidas,
proponha subir a meta ou aposentar o indicador.

**Limite de KPIs:** 8 a 12 por empresa. Acima disso ninguém olha, e o farol vira
ruído. Ao adicionar o 13º, pergunte qual sai.
