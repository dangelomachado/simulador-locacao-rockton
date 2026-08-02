import { Demanda, Nivel, ProjetoInput, Segmento } from './types';

interface SegmentoConfig {
  label: string;
  rotuloUnidade: string;
  descricao: string;
  /** pessoas por unidade (moradores/apto, hospedes/UH, 1 para pessoa fisica) */
  pessoasPorUnidade: number;
  /** fracao das pessoas que efetivamente usam a academia */
  adesao: number;
  /** fracao dos usuarios ativos que treinam em um mesmo dia */
  frequenciaDia: number;
  /** concentracao do fluxo diario na hora de pico */
  concentracaoPico: number;
  /** piso de postos: nenhuma sala entregue abaixo disso */
  postosMin: number;
  unidadePadrao: number;
}

export const SEGMENTOS: Record<Segmento, SegmentoConfig> = {
  academia: {
    label: 'Academia comercial',
    rotuloUnidade: 'Alunos matriculados',
    descricao: 'Operacao aberta ao publico, com horarios de pico definidos.',
    pessoasPorUnidade: 1,
    adesao: 1.0,
    frequenciaDia: 0.3,
    concentracaoPico: 0.28,
    postosMin: 12,
    unidadePadrao: 800,
  },
  condominio: {
    label: 'Condominio residencial',
    rotuloUnidade: 'Apartamentos',
    descricao: 'Espaco de lazer do predio, uso pulverizado ao longo do dia.',
    pessoasPorUnidade: 2.9,
    adesao: 0.22,
    frequenciaDia: 0.35,
    concentracaoPico: 0.32,
    postosMin: 5,
    unidadePadrao: 120,
  },
  hotel: {
    label: 'Hotel / Resort',
    rotuloUnidade: 'Quartos (UHs)',
    descricao: 'Uso concentrado no inicio da manha, hospede em transito.',
    pessoasPorUnidade: 1.5,
    adesao: 0.16,
    frequenciaDia: 0.7,
    concentracaoPico: 0.38,
    postosMin: 4,
    unidadePadrao: 150,
  },
  corporativo: {
    label: 'Corporativo / Industria',
    rotuloUnidade: 'Colaboradores',
    descricao: 'Uso em janelas fixas: antes do expediente e apos o turno.',
    pessoasPorUnidade: 1,
    adesao: 0.2,
    frequenciaDia: 0.45,
    concentracaoPico: 0.35,
    postosMin: 6,
    unidadePadrao: 400,
  },
  clube: {
    label: 'Clube / Associacao',
    rotuloUnidade: 'Associados',
    descricao: 'Base ampla com adesao parcial a musculacao.',
    pessoasPorUnidade: 1,
    adesao: 0.32,
    frequenciaDia: 0.22,
    concentracaoPico: 0.26,
    postosMin: 10,
    unidadePadrao: 1500,
  },
  studio: {
    label: 'Studio / Personal',
    rotuloUnidade: 'Alunos em carteira',
    descricao: 'Atendimento por hora marcada, densidade alta por posto.',
    pessoasPorUnidade: 1,
    adesao: 1.0,
    frequenciaDia: 0.32,
    concentracaoPico: 0.42,
    postosMin: 4,
    unidadePadrao: 90,
  },
};

/** m2 de area de treino consumidos por posto, conforme padrao do projeto */
export const M2_POR_POSTO: Record<Nivel, number> = {
  essencial: 4.6,
  completo: 5.5,
  premium: 6.8,
};

/** folga de conforto sobre o pico simultaneo (evita fila no horario cheio) */
const FOLGA_CONFORTO = 1.12;

export function calcDemanda(input: ProjetoInput): Demanda {
  const cfg = SEGMENTOS[input.segmento];

  const areaBruta = input.largura * input.comprimento;
  const areaApoio = areaBruta * (input.apoioPct / 100);
  const areaTreino = Math.max(0, areaBruta - areaApoio);

  const usuariosAtivos = input.unidades * cfg.pessoasPorUnidade * cfg.adesao;
  const usuariosDia = usuariosAtivos * cfg.frequenciaDia;
  const picoSimultaneo = usuariosDia * cfg.concentracaoPico;

  const postosDemanda = Math.max(
    cfg.postosMin,
    Math.ceil(picoSimultaneo * FOLGA_CONFORTO),
  );

  const m2PorPosto = M2_POR_POSTO[input.nivel];
  const postosArea = Math.floor(areaTreino / m2PorPosto);

  const postosAlvo = Math.max(1, Math.min(postosDemanda, postosArea));

  const razao = postosArea === 0 ? 0 : postosDemanda / postosArea;
  const restricao: Demanda['restricao'] =
    razao > 1.1 ? 'area' : razao < 0.9 ? 'demanda' : 'equilibrado';

  return {
    rotuloUnidade: cfg.rotuloUnidade,
    usuariosAtivos,
    usuariosDia,
    picoSimultaneo,
    postosDemanda,
    postosArea,
    postosAlvo,
    restricao,
    areaBruta,
    areaApoio,
    areaTreino,
    m2PorPosto,
  };
}
