import { CATALOGO_POR_ID, LINHA_LABEL } from './catalog';
import { calcDemanda, SEGMENTOS } from './demand';
import { montarLayout } from './layout';
import { montarItem, montarMix, ZONAS } from './mix';
import { ItemProjeto, Linha, ProjetoInput, ProjetoResult, Zona } from './types';

/** altura livre minima recomendada para as estacoes altas */
const PE_DIREITO_MIN = 2.9;

/**
 * Pipeline completo: demanda -> mix de equipamentos -> layout fisico.
 *
 * A capacidade real do salao vem do proprio empacotamento: buscamos o maior
 * numero de postos cujo mix ainda fecha na planta. Quando o cliente ajusta as
 * quantidades a mao, nada e cortado — apenas sinalizamos se estourou a area.
 */
export function gerarProjeto(
  input: ProjetoInput,
  overrides: Record<string, number> = {},
): ProjetoResult {
  const base = calcDemanda(input);
  const alertas: string[] = [];

  const capacidade = maiorMixQueCabe(input, base.postosDemanda);
  const postosAlvo = Math.max(1, Math.min(base.postosDemanda, capacidade));

  const sugerido = montarMix(postosAlvo, input.perfil, input.segmento, input.nivel);
  const temAjustes = Object.keys(overrides).length > 0;
  let itens = aplicarOverrides(sugerido, overrides);

  const ideal = new Map(
    sugerido.map((i) => [i.equipamento.id, { nome: i.equipamento.nome, qtd: i.qtd }]),
  );

  let layout = montarLayout(itens, input);

  // sem ajustes manuais o mix ja nasce cabendo; a poda so age em casos de
  // borda (salao muito estreito, peca maior que a sala)
  let guarda = 0;
  while (!temAjustes && layout.sobraComprimento < 0 && guarda < 400) {
    const reduzido = cortarMenosPrioritario(itens);
    if (!reduzido) break;
    itens = reduzido;
    layout = montarLayout(itens, input);
    guarda += 1;
  }

  // aproveita a sobra de planta ate o limite da demanda
  if (!temAjustes) {
    const cheio = preencherSobra(itens, input, base.postosDemanda);
    itens = cheio.itens;
    layout = cheio.layout;
  }

  const cortados = temAjustes
    ? []
    : [...ideal.entries()]
        .map(([id, ref]) => {
          const atual = itens.find((i) => i.equipamento.id === id);
          return { nome: ref.nome, qtd: ref.qtd - (atual?.qtd ?? 0) };
        })
        .filter((c) => c.qtd > 0);

  itens = itens.filter((i) => i.qtd > 0).sort(ordenarItens);

  const totalTabela = soma(itens, (i) => i.precoTabela);
  const totalVenda = soma(itens, (i) => i.precoVenda);
  const totalCusto = soma(itens, (i) => i.custo);
  const postosEntregues = soma(itens, (i) => i.postos);
  const totalPecas = soma(itens, (i) => i.qtd);

  // a capacidade reportada e a que o salao de fato entregou
  const postosArea = Math.max(capacidade, temAjustes ? 0 : postosEntregues);
  const razao = postosArea === 0 ? 99 : base.postosDemanda / postosArea;
  const demanda = {
    ...base,
    postosArea,
    postosAlvo,
    restricao: (razao > 1.08 ? 'area' : razao < 0.92 ? 'demanda' : 'equilibrado') as
      | 'area'
      | 'demanda'
      | 'equilibrado',
  };

  // ---- alertas -----------------------------------------------------------
  if (demanda.restricao === 'area') {
    const falta = demanda.postosDemanda - demanda.postosArea;
    alertas.push(
      `A area e o gargalo: a demanda pede ${demanda.postosDemanda} postos e o salao comporta ${demanda.postosArea} (${falta} a menos). Seriam necessarios cerca de ${Math.ceil(falta * demanda.m2PorPosto)} m2 adicionais, ou escalonamento de horarios.`,
    );
  }
  if (temAjustes && layout.sobraComprimento < 0) {
    alertas.push(
      `A lista ajustada manualmente excede o salao em ${Math.abs(layout.sobraComprimento).toFixed(1)} m de profundidade. Reduza quantidades ou aumente a area.`,
    );
  }
  if (demanda.restricao === 'demanda' && layout.sobraComprimento > 3) {
    alertas.push(
      `Sobram ${layout.sobraComprimento.toFixed(1)} m de profundidade livre (${(layout.sobraComprimento * input.largura).toFixed(0)} m2). Espaco para expansao futura ou area de convivencia.`,
    );
  }
  if (cortados.length > 0) {
    alertas.push(
      'O mix ideal nao coube integralmente no salao; itens de menor prioridade foram removidos (ver lista de cortes).',
    );
  }
  if (input.peDireito < PE_DIREITO_MIN) {
    alertas.push(
      `Pe-direito de ${input.peDireito.toFixed(2)} m: abaixo dos ${PE_DIREITO_MIN.toFixed(2)} m recomendados para estacoes altas (cross over, rig, smith).`,
    );
  }
  if (input.largura < 4) {
    alertas.push(
      'Salao com menos de 4 m de largura limita fileiras duplas e prejudica a circulacao.',
    );
  }
  if (layout.ocupacaoPct > 88) {
    alertas.push(
      `Ocupacao de ${layout.ocupacaoPct.toFixed(0)}% da area util. Acima de 85% a sensacao e de sala cheia no horario de pico.`,
    );
  }

  return {
    input,
    demanda,
    itens,
    layout,
    postosEntregues,
    totalPecas,
    totalTabela,
    totalVenda,
    totalCusto,
    porLinha: agruparPorLinha(itens),
    porZona: agruparPorZona(itens),
    alertas,
    cortados,
  };
}

export function rotuloUnidade(input: ProjetoInput) {
  return SEGMENTOS[input.segmento].rotuloUnidade;
}

/**
 * Capacidade real do salao: maior numero de postos cujo mix correspondente
 * ainda fecha na planta. Busca binaria — o empacotamento e monotonico o
 * bastante e a alternativa (m2/posto fixo) mente para salas fora do padrao.
 */
function maiorMixQueCabe(input: ProjetoInput, tetoDemanda: number): number {
  const cabe = (postos: number) =>
    montarLayout(
      montarMix(postos, input.perfil, input.segmento, input.nivel),
      input,
    ).sobraComprimento >= 0;

  if (tetoDemanda <= 1) return tetoDemanda;
  if (cabe(tetoDemanda)) return tetoDemanda;

  let baixo = 0;
  let alto = tetoDemanda;
  while (alto - baixo > 1) {
    const meio = Math.floor((baixo + alto) / 2);
    if (cabe(meio)) baixo = meio;
    else alto = meio;
  }
  return baixo;
}

function aplicarOverrides(
  itens: ItemProjeto[],
  overrides: Record<string, number>,
): ItemProjeto[] {
  if (Object.keys(overrides).length === 0) return itens;

  const porId = new Map(itens.map((i) => [i.equipamento.id, i]));
  const out: ItemProjeto[] = [];

  for (const item of itens) {
    const qtd = overrides[item.equipamento.id];
    out.push(qtd === undefined ? item : montarItem(item.equipamento, Math.max(0, qtd)));
  }

  // overrides podem introduzir itens que o mix automatico nao trouxe
  for (const [id, qtd] of Object.entries(overrides)) {
    if (porId.has(id) || qtd <= 0) continue;
    const eq = CATALOGO_POR_ID.get(id);
    if (eq) out.push(montarItem(eq, qtd));
  }

  return out;
}

/**
 * Acrescenta unidades enquanto a planta aceitar e a demanda justificar,
 * priorizando os aparelhos mais essenciais e menos repetidos. Sem isso, a
 * sobra deixada pelo arredondamento do mix viraria area morta.
 */
function preencherSobra(
  itens: ItemProjeto[],
  input: ProjetoInput,
  postosMax: number,
): { itens: ItemProjeto[]; layout: ReturnType<typeof montarLayout> } {
  let atual = itens;
  let layout = montarLayout(atual, input);

  for (let guarda = 0; guarda < 120; guarda++) {
    const postosAtuais = soma(atual, (i) => i.postos);
    const candidatos = [...atual]
      .filter(
        (i) =>
          i.equipamento.postos > 0 &&
          i.qtd < i.equipamento.qtdMax &&
          postosAtuais + i.equipamento.postos <= postosMax,
      )
      .sort(
        (a, b) =>
          a.qtd - b.qtd ||
          a.equipamento.prioridade - b.equipamento.prioridade ||
          b.equipamento.peso - a.equipamento.peso,
      );

    const aceito = candidatos.find((item) => {
      const teste = atual.map((i) =>
        i === item ? montarItem(i.equipamento, i.qtd + 1) : i,
      );
      const l = montarLayout(teste, input);
      if (l.sobraComprimento < 0) return false;
      atual = teste;
      layout = l;
      return true;
    });

    if (!aceito) break;
  }

  return { itens: atual, layout };
}

/** remove uma unidade do item menos prioritario que ainda tenha o que cortar */
function cortarMenosPrioritario(itens: ItemProjeto[]): ItemProjeto[] | null {
  const candidatos = [...itens]
    .filter((i) => i.qtd > 0)
    .sort(
      (a, b) =>
        b.equipamento.prioridade - a.equipamento.prioridade ||
        b.equipamento.largura * b.equipamento.profundidade -
          a.equipamento.largura * a.equipamento.profundidade,
    );

  const alvo = candidatos[0] ?? null;
  if (!alvo) return null;

  return itens.map((i) =>
    i === alvo ? montarItem(i.equipamento, i.qtd - 1) : i,
  );
}

function ordenarItens(a: ItemProjeto, b: ItemProjeto) {
  const za = ZONAS.indexOf(a.equipamento.zona);
  const zb = ZONAS.indexOf(b.equipamento.zona);
  return (
    za - zb ||
    a.equipamento.prioridade - b.equipamento.prioridade ||
    b.precoVenda - a.precoVenda
  );
}

function soma(itens: ItemProjeto[], f: (i: ItemProjeto) => number) {
  return itens.reduce((acc, i) => acc + f(i), 0);
}

function agruparPorLinha(itens: ItemProjeto[]) {
  const linhas = Object.keys(LINHA_LABEL) as Linha[];
  return linhas
    .map((linha) => {
      const doGrupo = itens.filter((i) => i.equipamento.linha === linha);
      return {
        linha,
        qtd: soma(doGrupo, (i) => i.qtd),
        venda: soma(doGrupo, (i) => i.precoVenda),
        custo: soma(doGrupo, (i) => i.custo),
      };
    })
    .filter((l) => l.qtd > 0);
}

function agruparPorZona(itens: ItemProjeto[]) {
  return ZONAS.map((zona: Zona) => {
    const doGrupo = itens.filter((i) => i.equipamento.zona === zona);
    return {
      zona,
      qtd: soma(doGrupo, (i) => i.qtd),
      postos: soma(doGrupo, (i) => i.postos),
      venda: soma(doGrupo, (i) => i.precoVenda),
    };
  }).filter((z) => z.qtd > 0);
}
