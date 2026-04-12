import { SimParams } from './types';

export const PV = 1_449_586.07;
export const PB = 2_415_976.78;
export const CUSTO_BASE = 884_783;
export const VIDA_UTIL_MESES = 120;

export interface LinhaRef {
  nome: string;
  qtd: number;
  proporcao: number; // custo base da linha
  pv: number;
  categoria: 'Cardio' | 'Musculação' | 'Acessórios';
}

export const LINHAS: LinhaRef[] = [
  { nome: 'CARDIO',     qtd: 30,  proporcao: 338_885, pv: 925_390,  categoria: 'Cardio' },
  { nome: 'FLOW',       qtd: 28,  proporcao: 268_374, pv: 732_817,  categoria: 'Musculação' },
  { nome: 'ACESSÓRIOS', qtd: 274, proporcao: 112_385, pv: 306_866,  categoria: 'Acessórios' },
  { nome: 'STAGE',      qtd: 24,  proporcao: 104_108, pv: 284_270,  categoria: 'Musculação' },
  { nome: 'FORGE',      qtd: 9,   proporcao: 61_031,  pv: 166_634,  categoria: 'Musculação' },
];

export const FIN = {
  entrada: 115_966.89,
  saldo: 1_333_619.18,
  op: {
    12: { parcela: 123_794.60, total: 1_485_535.20 },
    24: { parcela: 68_136.50,  total: 1_635_276.00 },
    36: { parcela: 49_834.29,  total: 1_794_034.44 },
    48: { parcela: 40_867.28,  total: 1_961_629.44 },
    60: { parcela: 35_630.22,  total: 2_137_813.20 },
  } as Record<number, { parcela: number; total: number }>,
};

export const PRAZOS_DISPONIVEIS = [12, 24, 36, 48, 60, 72, 80] as const;

export const DEFAULT_PARAMS: SimParams = {
  custoTotal: 470_000,
  prazo: 72,
  fator: 4.8,
  sinal: 5,
  adesao: 0,
  residual: 40,
  manut: 0.25,
  seguro: 0,
  overhead: 0.5,
  logistica: 5,
  inad: 2,
  multa: 0,
  capital: 0,
  reajuste: 6,
  addon: 0,
  txPIS: 1.65,
  txCOFINS: 7.60,
  txISS: 0,       // Locação pura — Súmula Vinculante 31 STF
  txIRPJ: 15,
  txIRPJAd: 10,
  txCSLL: 9,
  fatorDif: false,
  fCardio: 0,
  fMusc: 0,
  fAcess: 0,
  segCliente: false,
  hibrido: false,
  ciclo2: false,
  recond: 0,
  fator2: 0,
  prazo2: 12,
};
