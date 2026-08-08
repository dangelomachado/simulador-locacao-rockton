# Dados do ritual semanal de KPIs

Dois arquivos, com papéis bem separados.

## `kpis.json` — o catálogo

Define **empresas, KPIs, metas, tolerâncias e donos**. É aqui que se muda o que é
acompanhado. Campos de cada KPI:

| Campo | Significado |
|---|---|
| `id` | `<empresa>.<indicador>`, sem acento. Chave usada no CSV. |
| `empresa` | precisa existir em `empresas[]` |
| `categoria` | `comercial`, `financeiro`, `operacional`, `cliente` |
| `tipo` | `leading` (antecipa) ou `lagging` (resultado) |
| `unidade` | `BRL`, `%`, `x`, `un`, `dias`, `meses`, `semanas` |
| `direcao` | `maior_melhor` ou `menor_melhor` |
| `meta` | meta padrão semanal |
| `tolerancia_amarelo` | fração do atingimento abaixo da qual o farol vira 🔴 |
| `dono` | quem responde pelo número na reunião |

## `valores.csv` — a série histórica

Uma linha por KPI por semana. Só valores medidos — nada de cálculo.

```csv
semana,kpi_id,valor,meta
2026-W33,bluevix.faturamento,2140000,
```

- `semana` no padrão ISO (`2026-W33`).
- `valor` aceita ponto ou vírgula decimal. **Em branco = não coletado**, o que é
  diferente de zero e aparece no relatório como pendência.
- `meta` fica vazia quase sempre — o motor usa a meta do catálogo. Preencha só para
  sobrescrever a meta daquela semana específica (sazonalidade, campanha).

Para gerar as linhas em branco da próxima semana:

```bash
python3 .claude/skills/kpi-semanal/scripts/nova_semana.py --semana 2026-W33 --anexar
```

> **Os valores atualmente no CSV são de exemplo** — 8 semanas sintéticas (2026-W25 a
> W32) geradas para demonstrar o relatório e exercitar os alertas. Substitua pelos
> números reais na primeira coleta; basta apagar as linhas e lançar as suas.
