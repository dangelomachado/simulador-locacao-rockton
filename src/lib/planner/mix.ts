import { catalogoDisponivel, FATOR_CUSTO, FATOR_PV } from './catalog';
import { Equipamento, ItemProjeto, Nivel, Perfil, Segmento, Zona } from './types';

export const ZONAS: Zona[] = [
  'cardio',
  'musculacao',
  'peso-livre',
  'funcional',
  'alongamento',
];

export const PERFIL_LABEL: Record<Perfil, string> = {
  equilibrado: 'Equilibrado',
  forca: 'Forca / Hipertrofia',
  cardio: 'Cardio / Emagrecimento',
  funcional: 'Funcional / Cross',
};

export const NIVEL_LABEL: Record<Nivel, string> = {
  essencial: 'Essencial',
  completo: 'Completo',
  premium: 'Premium',
};

/** distribuicao dos postos por zona conforme o perfil de treino */
const MIX_PERFIL: Record<Perfil, Record<Zona, number>> = {
  equilibrado: {
    cardio: 0.32,
    musculacao: 0.34,
    'peso-livre': 0.18,
    funcional: 0.11,
    alongamento: 0.05,
  },
  forca: {
    cardio: 0.18,
    musculacao: 0.4,
    'peso-livre': 0.28,
    funcional: 0.09,
    alongamento: 0.05,
  },
  cardio: {
    cardio: 0.52,
    musculacao: 0.24,
    'peso-livre': 0.1,
    funcional: 0.09,
    alongamento: 0.05,
  },
  funcional: {
    cardio: 0.24,
    musculacao: 0.2,
    'peso-livre': 0.18,
    funcional: 0.32,
    alongamento: 0.06,
  },
};

/**
 * Ajuste por segmento aplicado sobre o mix do perfil (multiplicador, depois
 * renormalizado). Espacos sem supervisao recebem menos peso livre.
 */
const AJUSTE_SEGMENTO: Record<Segmento, Partial<Record<Zona, number>>> = {
  academia: {},
  condominio: { cardio: 1.35, 'peso-livre': 0.55, musculacao: 0.9, alongamento: 1.3 },
  hotel: { cardio: 1.6, 'peso-livre': 0.4, musculacao: 0.75, alongamento: 1.4 },
  corporativo: { cardio: 1.25, 'peso-livre': 0.7, funcional: 1.15 },
  clube: { funcional: 1.2, alongamento: 1.2 },
  studio: { cardio: 0.7, funcional: 1.4, 'peso-livre': 1.2 },
};

export function distribuirPostos(
  postosAlvo: number,
  perfil: Perfil,
  segmento: Segmento,
): Record<Zona, number> {
  const base = MIX_PERFIL[perfil];
  const ajuste = AJUSTE_SEGMENTO[segmento];

  const bruto: Record<string, number> = {};
  let soma = 0;
  for (const zona of ZONAS) {
    const v = base[zona] * (ajuste[zona] ?? 1);
    bruto[zona] = v;
    soma += v;
  }

  return maiorResto(
    ZONAS.map((zona) => ({ chave: zona, valor: (bruto[zona] / soma) * postosAlvo })),
    postosAlvo,
  ) as Record<Zona, number>;
}

/**
 * Distribui um total inteiro respeitando proporcoes fracionarias
 * (metodo do maior resto), garantindo que a soma feche exatamente.
 */
function maiorResto(
  entradas: { chave: string; valor: number }[],
  total: number,
): Record<string, number> {
  const piso = entradas.map((e) => ({ ...e, base: Math.floor(e.valor) }));
  let alocado = piso.reduce((acc, e) => acc + e.base, 0);
  const restos = [...piso].sort((a, b) => b.valor - b.base - (a.valor - a.base));

  let i = 0;
  while (alocado < total && restos.length > 0) {
    restos[i % restos.length].base += 1;
    alocado += 1;
    i += 1;
  }

  const out: Record<string, number> = {};
  for (const e of piso) out[e.chave] = e.base;
  return out;
}

function precos(eq: Equipamento, qtd: number) {
  const precoTabela = eq.precoTabela * qtd;
  return {
    precoTabela,
    precoVenda: precoTabela * FATOR_PV,
    custo: precoTabela * FATOR_CUSTO,
    areaOcupada:
      qtd *
      (eq.largura + 2 * eq.folgaLateral) *
      (eq.profundidade + eq.folgaFrontal),
  };
}

export function montarItem(eq: Equipamento, qtd: number): ItemProjeto {
  return {
    equipamento: eq,
    qtd,
    postos: eq.postos * qtd,
    ...precos(eq, qtd),
  };
}

/**
 * Monta o mix ideal de equipamentos para o numero de postos alvo.
 * O ajuste fino a area disponivel acontece depois, no layout.
 */
export function montarMix(
  postosAlvo: number,
  perfil: Perfil,
  segmento: Segmento,
  nivel: Nivel,
): ItemProjeto[] {
  const catalogo = catalogoDisponivel(nivel, segmento);
  const postosPorZona = distribuirPostos(postosAlvo, perfil, segmento);
  const itens: ItemProjeto[] = [];

  for (const zona of ZONAS) {
    const alvo = postosPorZona[zona];
    const candidatos = catalogo
      .filter((e) => e.zona === zona)
      .sort((a, b) => a.prioridade - b.prioridade);
    if (candidatos.length === 0) continue;

    // Itens de apoio (postos = 0, ex.: rack de anilhas) entram pelo qtdMin.
    const geradores = candidatos.filter((e) => e.postos > 0);
    const apoio = candidatos.filter((e) => e.postos === 0);

    const somaPesos = geradores.reduce((acc, e) => acc + e.peso, 0) || 1;
    const qtds = new Map<string, number>();

    for (const eq of geradores) {
      const postosItem = (alvo * eq.peso) / somaPesos;
      qtds.set(eq.id, Math.min(eq.qtdMax, Math.round(postosItem / eq.postos)));
    }

    // uma zona com postos alocados nunca fica vazia por arredondamento
    const totalZona = () =>
      geradores.reduce((acc, e) => acc + (qtds.get(e.id) ?? 0) * e.postos, 0);
    if (alvo > 0 && totalZona() === 0) qtds.set(geradores[0].id, 1);

    ajustarParaAlvo(geradores, qtds, alvo);

    for (const eq of geradores) {
      const qtd = qtds.get(eq.id) ?? 0;
      if (qtd > 0) itens.push(montarItem(eq, qtd));
    }
    for (const eq of apoio) {
      // so acompanha a zona se ela existir de fato no projeto
      const zonaTemPecas = geradores.some((g) => (qtds.get(g.id) ?? 0) > 0);
      if (zonaTemPecas && eq.qtdMin > 0) itens.push(montarItem(eq, eq.qtdMin));
    }
  }

  return itens;
}

/** Corrige o arredondamento por item ate bater o total de postos da zona */
function ajustarParaAlvo(
  geradores: Equipamento[],
  qtds: Map<string, number>,
  alvo: number,
) {
  const total = () =>
    geradores.reduce((acc, e) => acc + (qtds.get(e.id) ?? 0) * e.postos, 0);

  // Falta capacidade: cresce em rodizio — variedade antes de repetir o mesmo
  // aparelho, respeitando a prioridade como criterio de desempate.
  let guarda = 0;
  while (total() < alvo && guarda < 500) {
    const alvoRestante = alvo - total();
    const eq = geradores
      .filter((e) => (qtds.get(e.id) ?? 0) < e.qtdMax && e.postos <= alvoRestante)
      .sort(
        (a, b) =>
          (qtds.get(a.id) ?? 0) - (qtds.get(b.id) ?? 0) ||
          a.prioridade - b.prioridade ||
          b.peso - a.peso,
      )[0];
    if (!eq) break;
    qtds.set(eq.id, (qtds.get(eq.id) ?? 0) + 1);
    guarda += 1;
  }

  // Excesso: corta do item menos prioritario.
  guarda = 0;
  const reverso = [...geradores].reverse();
  while (total() > alvo && guarda < 500) {
    const excesso = total() - alvo;
    const eq = reverso.find((e) => (qtds.get(e.id) ?? 0) > 0 && e.postos <= excesso);
    if (!eq) break;
    qtds.set(eq.id, (qtds.get(eq.id) ?? 0) - 1);
    guarda += 1;
  }
}
