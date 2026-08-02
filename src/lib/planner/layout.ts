import { ZONAS } from './mix';
import {
  ItemProjeto,
  Layout,
  Nivel,
  PecaPosicionada,
  ProjetoInput,
  Zona,
  ZonaLayout,
} from './types';

/** afastamento minimo das paredes (m) */
const MARGEM_PAREDE = 0.5;
/** corredor entre fileiras (m) */
const CORREDOR_FILEIRA = 0.75;
/** separacao lateral quando duas zonas dividem a mesma fileira (m) */
const SEPARACAO_ZONA = 0.6;
/** largura livre minima para a proxima zona comecar na fileira atual (m) */
const SOBRA_MINIMA_COMPARTILHAR = 1.8;

/**
 * Multiplicador das folgas operacionais por nivel de projeto: o mesmo
 * equipamento respira mais numa sala premium do que numa sala essencial.
 */
export const FOLGA_POR_NIVEL: Record<Nivel, number> = {
  essencial: 0.8,
  completo: 1.0,
  premium: 1.3,
};

interface Peca {
  item: ItemProjeto;
  indice: number;
  /** dimensoes da celula = equipamento + folga operacional */
  celulaL: number;
  celulaP: number;
  girado: boolean;
}

/**
 * Distribui as pecas na planta por fileiras (shelf packing), varrendo as
 * zonas na ordem cardio -> musculacao -> peso livre -> funcional ->
 * alongamento. As fileiras sao um fluxo continuo: uma zona pequena aproveita
 * a sobra de largura da zona anterior em vez de desperdicar uma fileira
 * inteira — que e como um salao real e montado.
 *
 * A area de apoio (recepcao/vestiario) ocupa a faixa frontal do salao;
 * o treino comeca logo apos ela.
 */
export function montarLayout(itens: ItemProjeto[], input: ProjetoInput): Layout {
  const apoioProf = input.comprimento * (input.apoioPct / 100);

  const x0 = MARGEM_PAREDE;
  const x1 = input.largura - MARGEM_PAREDE;
  const z0 = apoioProf + MARGEM_PAREDE;
  const z1 = input.comprimento - MARGEM_PAREDE;
  const larguraUtil = Math.max(0.5, x1 - x0);

  const pecas: PecaPosicionada[] = [];
  const extentos = new Map<Zona, { z0: number; z1: number; pecas: number }>();

  let cursorX = x0;
  let cursorZ = z0;
  let profFileira = 0;
  let areaEquipamentos = 0;
  let areaOcupada = 0;
  let primeiraZona = true;

  const quebrarFileira = () => {
    cursorZ += profFileira + CORREDOR_FILEIRA;
    cursorX = x0;
    profFileira = 0;
  };

  for (const zona of ZONAS) {
    const daZona = itens.filter((i) => i.equipamento.zona === zona && i.qtd > 0);
    if (daZona.length === 0) continue;

    const fila = expandirPecas(daZona, larguraUtil, input.nivel);

    if (!primeiraZona) {
      // continua na fileira atual se ainda houver largura util; senao quebra
      if (x1 - cursorX >= SOBRA_MINIMA_COMPARTILHAR) cursorX += SEPARACAO_ZONA;
      else quebrarFileira();
    }
    primeiraZona = false;

    while (fila.length > 0) {
      // dentro da fileira, escolhe a peca mais funda que ainda cabe na sobra
      // de largura: as fileiras ficam alinhadas e sem vao morto no fim
      const sobra = x1 - cursorX;
      let idx = fila.findIndex((c) => c.celulaL <= sobra + 1e-6);
      if (idx === -1) {
        if (cursorX > x0) {
          quebrarFileira();
          continue;
        }
        idx = 0; // peca maior que o salao: entra assim mesmo e sera sinalizada
      }

      const p = fila.splice(idx, 1)[0];
      const eq = p.item.equipamento;
      const larguraReal = p.girado ? eq.profundidade : eq.largura;
      const profReal = p.girado ? eq.largura : eq.profundidade;

      pecas.push({
        key: `${eq.id}-${p.indice}`,
        equipamentoId: eq.id,
        nome: eq.nome,
        zona,
        forma: eq.forma,
        // centralizada na celula em x, encostada na frente da celula em z
        x: cursorX + p.celulaL / 2,
        z: cursorZ + profReal / 2,
        largura: larguraReal,
        profundidade: profReal,
        altura: eq.altura,
        girado: p.girado,
      });

      const extento = extentos.get(zona) ?? { z0: cursorZ, z1: cursorZ, pecas: 0 };
      extento.z0 = Math.min(extento.z0, cursorZ);
      extento.z1 = Math.max(extento.z1, cursorZ + p.celulaP);
      extento.pecas += 1;
      extentos.set(zona, extento);

      areaEquipamentos += larguraReal * profReal;
      areaOcupada += p.celulaL * p.celulaP;

      cursorX += p.celulaL;
      profFileira = Math.max(profFileira, p.celulaP);
    }
  }

  const fim = pecas.length > 0 ? cursorZ + profFileira : z0;
  const comprimentoUtil = Math.max(0, z1 - z0);
  const areaUtil = larguraUtil * comprimentoUtil;

  const zonas: ZonaLayout[] = ZONAS.filter((z) => extentos.has(z)).map((zona) => {
    const e = extentos.get(zona)!;
    return {
      zona,
      z0: e.z0,
      z1: Math.min(e.z1, z1),
      pecas: e.pecas,
      postos: itens
        .filter((i) => i.equipamento.zona === zona)
        .reduce((acc, i) => acc + i.postos, 0),
    };
  });

  return {
    sala: {
      largura: input.largura,
      comprimento: input.comprimento,
      peDireito: input.peDireito,
    },
    util: { x0, x1, z0, z1 },
    pecas,
    zonas,
    areaEquipamentos,
    areaOcupada,
    ocupacaoPct: areaUtil > 0 ? (areaOcupada / areaUtil) * 100 : 0,
    sobraComprimento: z1 - fim,
  };
}

/**
 * Explode os itens em pecas individuais, ordenadas da mais funda para a mais
 * rasa (fileiras ficam alinhadas). Pecas mais largas que o salao sao giradas
 * 90 graus.
 */
function expandirPecas(
  itens: ItemProjeto[],
  larguraUtil: number,
  nivel: Nivel,
): Peca[] {
  const pecas: Peca[] = [];
  const mult = FOLGA_POR_NIVEL[nivel];

  for (const item of itens) {
    const eq = item.equipamento;
    const larguraCelula = eq.largura + 2 * eq.folgaLateral * mult;
    const profCelula = eq.profundidade + eq.folgaFrontal * mult;
    const girado = larguraCelula > larguraUtil && profCelula <= larguraUtil;

    for (let n = 0; n < item.qtd; n++) {
      pecas.push({
        item,
        indice: n,
        celulaL: girado ? profCelula : larguraCelula,
        celulaP: girado ? larguraCelula : profCelula,
        girado,
      });
    }
  }

  return pecas.sort(
    (a, b) =>
      b.celulaP - a.celulaP ||
      a.item.equipamento.prioridade - b.item.equipamento.prioridade ||
      a.item.equipamento.id.localeCompare(b.item.equipamento.id),
  );
}
