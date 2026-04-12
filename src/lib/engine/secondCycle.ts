import { SimParams, Ciclo2Result } from './types';
import { pmt } from './pmt';
import { calcDepreciacao } from './depreciation';
import { calcTaxes } from './taxes';
import { calcFluxoCaixa, calcMensMedia, calcVPL, calcTIR } from './cashflow';

/**
 * 2º Ciclo — usa as MESMAS métricas do 1º ciclo:
 * custos operacionais, impostos, depreciação, custo capital, etc.
 * Custo base = custo de recondicionamento.
 * Manutenção = 1.3x do original (mais desgaste).
 */
export function calcSecondCycle(
  params: SimParams,
  custoLocado: number,
  fatorBase: number,
  cManutOriginal: number,
): Ciclo2Result {
  const custoRecond = custoLocado * (params.recond / 100);
  const fator2 = params.fator2 || fatorBase;
  const prazo2 = params.prazo2 || 12;

  // Mensalidade (sem sinal no 2º ciclo)
  const mens2 = pmt(custoRecond, fator2 / 100, prazo2);

  // Receita média com reajuste
  const mensMedia2 = calcMensMedia(prazo2, mens2, params.addon, params.reajuste);
  const recTotal2 = mensMedia2 * prazo2;

  // Custos operacionais (mesmas taxas, base = custo recond)
  const cManut2 = custoRecond * (params.manut / 100) * 1.3; // 1.3x por desgaste
  const cSeguro2 = params.segCliente ? 0 : custoRecond * (params.seguro / 100);
  const cOverhead2 = custoRecond * (params.overhead / 100);
  const cLog2 = prazo2 > 0 ? custoRecond * (params.logistica / 100) / prazo2 : 0;
  const cInad2 = mensMedia2 * (params.inad / 100);
  const custosOpMes2 = cManut2 + cSeguro2 + cOverhead2 + cLog2 + cInad2;

  // Custo capital
  const custoCapMes2 = custoRecond * (params.capital / 100 / 12);

  // Depreciação (sobre custo recond, residual do 2º ciclo = metade do 1º)
  const residual2 = params.residual * 0.5; // equipamento mais velho
  const deprec2 = calcDepreciacao(custoRecond, prazo2, residual2);

  // Lucro Pre-Tax
  const lucroPreTax2 = mensMedia2 - custosOpMes2 - custoCapMes2 - deprec2.depreciacaoMes;

  // Impostos (mesmas alíquotas)
  const taxes2 = calcTaxes(params, custoRecond, mensMedia2, lucroPreTax2);

  // Margens
  const margemBruta2 = mensMedia2 > 0 ? ((mensMedia2 - custosOpMes2) / mensMedia2) * 100 : 0;
  const lucroLiqMes2 = lucroPreTax2 - taxes2.totalImpostos;
  const margemLiq2 = mensMedia2 > 0 ? (lucroLiqMes2 / mensMedia2) * 100 : 0;

  // Fluxo de Caixa e Payback
  const { payback: payback2, paybackOp: paybackOp2 } = calcFluxoCaixa(
    custoRecond, 0, prazo2,
    mens2, params.addon, params.reajuste,
    custosOpMes2, custoCapMes2, taxes2.totalImpostos,
    residual2,
  );

  // VPL
  const vpl2 = calcVPL(
    custoRecond, 0, prazo2,
    mens2, params.addon, params.reajuste,
    custosOpMes2, custoCapMes2, taxes2.totalImpostos,
    residual2, params.capital,
  );

  // TIR
  const { tirAnual: tirAnual2 } = calcTIR(
    custoRecond, 0, prazo2,
    mens2, params.addon, params.reajuste,
    custosOpMes2, taxes2.totalImpostos,
    residual2,
  );

  return {
    custoRecond,
    taxa2: fator2,
    mens2,
    mensMedia2,
    recTotal2,
    custosOpMes2,
    custoCapMes2,
    deprecMes2: deprec2.depreciacaoMes,
    totalImpostos2: taxes2.totalImpostos,
    lucroPreTax2,
    lucroLiqMes2,
    margemBruta2,
    margemLiq2,
    vpl2,
    tirAnual2,
    payback2,
    paybackOp2,
    residual2,
    valorResidual2: custoRecond * (residual2 / 100),
  };
}
