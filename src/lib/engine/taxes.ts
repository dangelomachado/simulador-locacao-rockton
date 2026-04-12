import { SimParams } from './types';

export interface TaxResult {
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
}

/**
 * Calcula impostos no regime Lucro Real Não-Cumulativo.
 *
 * REGRAS CRÍTICAS:
 * - PIS/COFINS: crédito = custo × alíquota / 120 meses
 * - ISS default = 0% (Súmula Vinculante 31 STF)
 * - IRPJ Adicional: 10% SÓ sobre lucro > R$ 20.000/mês
 * - Depreciação já está no lucroPreTax — NÃO subtrair de novo
 */
export function calcTaxes(
  params: SimParams,
  custoLocado: number,
  mensMedia: number,
  lucroPreTax: number,
): TaxResult {
  // PIS/COFINS com créditos sobre ativo
  const creditoPISmes = custoLocado * (params.txPIS / 100) / 120;
  const creditoCOFINSmes = custoLocado * (params.txCOFINS / 100) / 120;
  const debitoPIS = mensMedia * (params.txPIS / 100);
  const debitoCOFINS = mensMedia * (params.txCOFINS / 100);
  const tPIS = Math.max(0, debitoPIS - creditoPISmes);
  const tCOFINS = Math.max(0, debitoCOFINS - creditoCOFINSmes);
  const tISS = mensMedia * (params.txISS / 100);
  const tribIndiretos = tPIS + tCOFINS + tISS;

  // IRPJ/CSLL - depreciação já está no lucroPreTax
  const lucroBaseIR = Math.max(0, lucroPreTax - tribIndiretos);
  const tIRPJ = lucroBaseIR * (params.txIRPJ / 100);
  const tIRPJAd = Math.max(0, lucroBaseIR - 20_000) * (params.txIRPJAd / 100);
  const tCSLL = lucroBaseIR * (params.txCSLL / 100);
  const tribDiretos = tIRPJ + tIRPJAd + tCSLL;
  const totalImpostos = tribIndiretos + tribDiretos;
  const cargaTribPctRec = mensMedia > 0 ? (totalImpostos / mensMedia) * 100 : 0;

  return {
    debitoPIS, creditoPISmes, tPIS,
    debitoCOFINS, creditoCOFINSmes, tCOFINS,
    tISS, tribIndiretos,
    lucroBaseIR, tIRPJ, tIRPJAd, tCSLL,
    tribDiretos, totalImpostos, cargaTribPctRec,
  };
}
