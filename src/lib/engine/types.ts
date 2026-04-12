export interface SimParams {
  custoTotal: number;
  prazo: number; // 12|24|36|48|60|72|80
  fator: number;
  sinal: number;
  adesao: number;
  residual: number;
  reajuste: number;
  addon: number;
  manut: number;
  seguro: number;
  overhead: number;
  logistica: number;
  inad: number;
  multa: number;
  capital: number;
  // Impostos Lucro Real
  txPIS: number;
  txCOFINS: number;
  txISS: number;
  txIRPJ: number;
  txIRPJAd: number;
  txCSLL: number;
  // Flags
  fatorDif: boolean;
  fCardio: number;
  fMusc: number;
  fAcess: number;
  segCliente: boolean;
  hibrido: boolean;
  ciclo2: boolean;
  recond: number;
  fator2: number;
  prazo2: number;
}

export interface LinhaCalc {
  nome: string;
  qtd: number;
  custo: number;
  pv: number;
  categoria: 'Cardio' | 'Musculação' | 'Acessórios';
  fatorUsado: number;
  mensalidade: number;
}

export interface FluxoMes {
  mes: number;
  receita: number;
  custos: number;
  fluxo: number;
  acumulado: number;
}

export interface Ciclo2Result {
  custoRecond: number;
  taxa2: number;
  mens2: number;
  mensMedia2: number;
  recTotal2: number;
  custosOpMes2: number;
  custoCapMes2: number;
  deprecMes2: number;
  totalImpostos2: number;
  lucroPreTax2: number;
  lucroLiqMes2: number;
  margemBruta2: number;
  margemLiq2: number;
  vpl2: number;
  tirAnual2: number;
  payback2: number;
  paybackOp2: number;
  residual2: number;
  valorResidual2: number;
}

export interface CenarioResult {
  nome: string;
  mensMedia: number;
  margemBruta: number;
  margemLiq: number;
  payback: number;
  vpl: number;
  tirAnual: number;
}

export interface SensibilidadeItem {
  variavel: string;
  paybackMenos: number;
  paybackBase: number;
  paybackMais: number;
  impacto: number;
}

export interface SimResult {
  // Custos
  custoLocado: number;
  exposicaoLiquida: number;
  caixaDia0: number;
  // Receitas
  mensTotalM1: number;
  mensMedia: number;
  recTotal: number;
  sinalCliente: number;
  taxaAdesao: number;
  recVendaAcess: number;
  // Custos operacionais
  cManut: number;
  cSeguro: number;
  cOverhead: number;
  cLog: number;
  cInad: number;
  custosOpMes: number;
  custoCapMes: number;
  // Depreciação
  depreciacaoMes: number;
  deprecAcumFim: number;
  valorContabilFim: number;
  valorResidualMercado: number;
  ganhoResidual: number;
  // Impostos
  debitoPIS: number;
  creditoPISmes: number;
  tPIS: number;
  debitoCOFINS: number;
  creditoCOFINSmes: number;
  tCOFINS: number;
  tISS: number;
  tribIndiretos: number;
  lucroBaseIR: number;
  tIRPJ: number;
  tIRPJAd: number;
  tCSLL: number;
  tribDiretos: number;
  totalImpostos: number;
  cargaTribPctRec: number;
  // Margens
  lucroPreTax: number;
  lucroLiqMes: number;
  margemBruta: number;
  margemLiq: number;
  // Métricas
  payback: number;
  paybackOp: number; // payback operacional (sem residual)
  vpl: number;
  tirMes: number;
  tirAnual: number;
  // Detalhamento
  linhaCalc: LinhaCalc[];
  fluxos: FluxoMes[];
  ciclo2?: Ciclo2Result;
  // Equivalência
  equivPV: number;
}
