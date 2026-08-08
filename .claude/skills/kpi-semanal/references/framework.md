# Framework de KPIs semanais

Método por trás do ritual. Leia antes de cadastrar KPI novo, revisar meta ou
interpretar uma variação.

---

## 1. O que entra no painel semanal

Um número só merece lugar no painel se passar nos quatro testes:

1. **Alguém é dono.** Existe uma pessoa que pode ser perguntada "por que caiu?" e
   tem como responder. Sem dono, o KPI vira decoração.
2. **Move na escala de uma semana.** Market share não muda em 7 dias; propostas
   enviadas mudam. Indicador lento pertence ao fechamento mensal, não ao semanal.
3. **Alguma decisão depende dele.** Se o número der 20% pior e nada mudar na
   operação, ele não é KPI — é curiosidade.
4. **É medível sem heroísmo.** Se coletar exige três pessoas e meio dia, ele não
   sobrevive à quarta semana. Prefira o dado que já existe no ERP.

Teto prático: **8 a 12 KPIs por empresa**. Um painel de 40 indicadores não é mais
informativo, é menos — ninguém consegue olhar para 40 números e formar uma opinião.

---

## 2. Leading vs lagging

O campo `tipo` no catálogo separa dois papéis diferentes:

| | Lagging (resultado) | Leading (direcionador) |
|---|---|---|
| Responde | o que aconteceu | o que vai acontecer |
| Exemplos | faturamento, margem, MRR, churn | propostas enviadas, pipeline, leads, lead time |
| Vantagem | confiável, auditável | acionável, dá tempo de reagir |
| Limite | quando piora, o mês já foi | ruidoso, correlação nem sempre se confirma |

Regra de composição: **cada lagging crítico precisa de pelo menos um leading que o
explique.** Faturamento da Rockton Indústria caindo é notícia velha; propostas
enviadas caindo três semanas antes era a notícia útil.

Ao analisar, sempre teste a cadeia: o lagging piorou porque o leading correspondente
já vinha piorando? Se sim, a ação é sobre o leading. Se o lagging piorou com o
leading saudável, o problema está na conversão no meio do funil — outro diagnóstico,
outra ação.

---

## 3. Metas, tolerância e o farol

O catálogo guarda `meta` e `tolerancia_amarelo` por KPI. O motor classifica assim:

- 🟢 **Verde** — atingimento ≥ 100%
- 🟡 **Amarelo** — atingimento entre a tolerância e 100%
- 🔴 **Vermelho** — atingimento abaixo da tolerância

`atingimento` é sempre orientado pela direção do KPI, então 100% significa "meta
batida" tanto em faturamento (`maior_melhor`) quanto em inadimplência
(`menor_melhor`). Não tente ler a razão bruta.

**Calibrando a tolerância.** Ela responde: "quanto abaixo da meta ainda é ruído
normal, e não problema?" Use a dispersão histórica do próprio indicador:

- KPI estável e crítico (OTIF, margem, ocupação) → tolerância alta, 0,93–0,95.
  Desvio pequeno já é sinal.
- KPI volátil por natureza (contratos assinados na semana, TCV, leads) → tolerância
  baixa, 0,75–0,85. Senão o farol fica vermelho toda semana e você para de olhar.

**Metas semanais não são a meta mensal dividida por 4.** Mês tem 4,33 semanas, e
quase toda operação tem sazonalidade intramensal — a Bluevix fatura mais na última
semana do mês, contratos de locação fecham em bloco. Se a distribuição for muito
desigual, use a coluna `meta` do CSV para ajustar a meta daquela semana específica
em vez de aceitar vermelho todo início de mês.

---

## 4. Lendo a variação sem se enganar

Três leituras, em ordem de confiabilidade crescente:

**Semana a semana (WoW).** A mais ruidosa. Um feriado, um pedido grande que
escorregou dois dias, e a variação de 15% não significa nada. Use para detectar
choque, não tendência. O motor trata variações abaixo de 0,5% como estabilidade.

**Contra a média das 4 semanas anteriores.** Filtra o ruído do calendário. É aqui
que "a semana foi ruim" vira "o mês está ruim". Desvio acima de 20% contra a média,
na direção errada, entra automaticamente nos alertas.

**Sequência (streak).** O sinal mais forte do painel. Três semanas consecutivas
piorando é tendência, não azar — mesmo que o KPI ainda esteja verde. O motor
levanta alerta nesse caso justamente porque o farol sozinho esconderia: um
indicador pode cair toda semana e continuar acima da meta até o dia em que não
está mais, e aí você perdeu um mês de reação.

**Armadilha comum:** comemorar recuperação de base deprimida. Se a semana anterior
foi anômala para baixo, o "+18% WoW" é aritmética, não melhora. Sempre confira o
valor absoluto contra a média de 4 semanas antes de chamar de recuperação.

---

## 5. Da leitura à decisão

O relatório só cumpriu sua função se a reunião terminar com ações. Estrutura de
cada item da seção "Exige ação":

> **KPI** está em *X* (meta *Y*), *Z*% da meta, *n* semanas piorando.
> Causa provável: … · Ação: … · Dono: … · Prazo: próxima segunda.

Restrições que mantêm o ritual vivo:

- **No máximo 5 itens em ação por semana** no grupo inteiro. Mais que isso, nada é
  prioridade e nada é feito.
- **Causa provável é hipótese, não fato.** Escreva como hipótese e defina como
  verificar. "Margem caiu por mix de produto" é testável; "o mercado está difícil"
  não é.
- **Toda ação da semana anterior é revisitada** na abertura da reunião seguinte.
  Ação sem cobrança ensina o time que o painel é teatro.
- **KPI sem medição é item de ação**, com o dono da coleta. Não deixe passar duas
  semanas seguidas.

---

## 6. Higiene do painel ao longo do tempo

Revisão trimestral do catálogo, com três perguntas por KPI:

1. **Ficou verde 12 semanas seguidas?** Ou a meta está frouxa, ou o problema foi
   resolvido de forma estrutural. Suba a meta ou aposente o indicador.
2. **Ficou vermelho 12 semanas seguidas?** Ou a meta é fantasia, ou existe um
   problema estrutural que nenhuma ação semanal resolve. Nos dois casos, o painel
   semanal é o fórum errado — leve para o planejamento.
3. **Alguém citou esse número numa decisão nos últimos 3 meses?** Se não, corte.

O painel que cresce sem nunca encolher morre por irrelevância. Cortar KPI é parte
da manutenção, não sinal de que o cadastro estava errado.
