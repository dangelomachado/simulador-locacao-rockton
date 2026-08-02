# Rockton — Simulador de Locação + Projetista 3D

Aplicação Next.js (App Router, export estático) com dois módulos que se conversam:

| Rota | Módulo | O que faz |
| --- | --- | --- |
| `/` | **Simulador Financeiro** | Modelo de locação de equipamentos: mensalidade, DRE, fluxo de caixa, cenários, FIDC e valuation. |
| `/projeto` | **Projetista 3D** | O cliente informa as medidas do salão e o público atendido; a plataforma dimensiona o mix de equipamentos, monta a planta baixa e gera o projeto 3D. |

## Projetista 3D

O pipeline vive em `src/lib/planner/`:

1. **`demand.ts`** — converte o público informado (alunos, apartamentos, quartos,
   colaboradores, associados) em usuários ativos, treinos/dia e pico simultâneo,
   com parâmetros próprios por segmento. O pico define quantos *postos de treino*
   a operação precisa.
2. **`mix.ts`** — distribui os postos entre as zonas (cardio, musculação, peso
   livre, funcional, alongamento) conforme o perfil de treino e ajustes por
   segmento, e escolhe os aparelhos do catálogo em rodízio (variedade antes de
   repetição).
3. **`layout.ts`** — empacota as peças em fileiras contínuas dentro do salão,
   respeitando a folga operacional de cada aparelho, corredores e afastamento de
   parede. Zonas pequenas aproveitam a sobra de largura da zona anterior.
4. **`generate.ts`** — orquestra tudo: busca binária pelo maior mix que cabe na
   planta, poda de borda, recomposição da sobra e emissão dos alertas técnicos.

O catálogo (`catalog.ts`) traz dimensões, folgas, postos atendidos e preço de
tabela por aparelho. Custo e preço negociado derivam dos mesmos fatores usados na
engine financeira (`PB`, `PV`, `CUSTO_BASE`), então o botão **Abrir no simulador
financeiro** leva o custo do projeto direto para a proposta de locação.

A cena 3D (`src/components/planner/Scene3D.tsx`) usa react-three-fiber com malhas
procedurais por tipo de aparelho — carregada via `next/dynamic` com `ssr: false`,
já que o app é exportado estaticamente.

## Desenvolvimento

```bash
npm install
npm run dev     # http://localhost:3000
npm run build   # export estático em out/
npm run lint
```

Deploy via Firebase Hosting (`firebase.json`, pasta `out`).
