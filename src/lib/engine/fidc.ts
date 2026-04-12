/**
 * FIDC — Compara manter lucro NA EMPRESA (34%) vs NO FIDC (17.5%).
 *
 * Empresa: Receita - CustosOp - CustoCapital - Deprec = EBT → impostos Lucro Real
 * FIDC:    Receita - CustosOp - CustosFundo - Senior - Mez - Deprec = EBT → 17.5%
 *
 * O custo de capital da empresa é SUBSTITUÍDO pelos custos do fundo + senior + mez.
 * Quando custo de capital sobe → empresa piora → ganho do FIDC aumenta.
 */

export interface FIDCParams {
  cdi: number;
  txGestao: number;
  txAdmin: number;
  txConsultoria: number;
  pctSenior: number;
  pctMezanino: number;
  spreadSenior: number;
  spreadMezanino: number;
  txFIDC: number;
  qtdAcademias: number; // mantido por compatibilidade mas não usado aqui
}

export interface FIDCCompResult {
  qtd: number;
  capitalTotal: number;

  // Empresa
  empReceita: number;
  empCustosOp: number;
  empCustoCapital: number;
  empDeprec: number;
  empEBT: number;
  empImpostos: number;
  empLiqAnual: number;

  // FIDC
  fidcReceita: number;
  fidcCustosOp: number;
  fidcCustosFundo: number;
  fidcSenior: number;
  fidcMezanino: number;
  fidcDeprec: number;
  fidcEBT: number;
  fidcImpostos: number;
  fidcLiqAnual: number;

  // Taxas
  taxaSenior: number;
  taxaMezanino: number;
  vlSenior: number;
  vlMezanino: number;
  vlSubordinada: number;
  pctSubordinada: number;

  // Ganho
  ganhoAnual: number;
  ganhoMensal: number;
  ganhoRelativo: number; // %

  // Yields sobre cota sub
  yieldEmpresa: number;  // % a.a.
  yieldFIDC: number;     // % a.a.
}

export const DEFAULT_FIDC_PARAMS: FIDCParams = {
  cdi: 14.25,
  txGestao: 0.75,
  txAdmin: 0.50,
  txConsultoria: 4.0,
  pctSenior: 70,
  pctMezanino: 10,
  spreadSenior: 5.0,
  spreadMezanino: 6.5,
  txFIDC: 17.5,
  qtdAcademias: 0,
};

export function calcFIDCComp(
  // Da simulação principal (por academia)
  mensMedia: number,
  custosOpMes: number,
  custoCapMes: number,
  deprecMes: number,
  totalImpostos: number,
  lucroLiqMes: number,
  custoLocado: number,
  // FIDC params
  fp: FIDCParams,
  // Escala
  qtd: number,
): FIDCCompResult {
  const capitalTotal = custoLocado * qtd;

  // === EMPRESA (anual) ===
  const empReceita = mensMedia * 12 * qtd;
  const empCustosOp = custosOpMes * 12 * qtd;
  const empCustoCapital = custoCapMes * 12 * qtd;
  const empDeprec = deprecMes * 12 * qtd;
  const empEBT = empReceita - empCustosOp - empCustoCapital - empDeprec;
  const empImpostos = totalImpostos * 12 * qtd;
  const empLiqAnual = lucroLiqMes * 12 * qtd;

  // === FIDC (anual) ===
  const fidcReceita = empReceita; // mesma receita
  const fidcCustosOp = empCustosOp; // mesmos custos operacionais
  const fidcDeprec = empDeprec; // mesma depreciação

  // Custos do fundo substituem o custo de capital
  const fidcCustosFundo = capitalTotal * ((fp.txGestao + fp.txAdmin + fp.txConsultoria) / 100);

  // Remuneração das cotas prioritárias
  const taxaSenior = fp.cdi + fp.spreadSenior;
  const taxaMezanino = fp.cdi + fp.spreadMezanino;
  const vlSenior = capitalTotal * (fp.pctSenior / 100);
  const vlMezanino = capitalTotal * (fp.pctMezanino / 100);
  const pctSub = 100 - fp.pctSenior - fp.pctMezanino;
  const vlSubordinada = capitalTotal * (pctSub / 100);

  const fidcSenior = vlSenior * (taxaSenior / 100);
  const fidcMezanino = vlMezanino * (taxaMezanino / 100);

  const fidcEBT = fidcReceita - fidcCustosOp - fidcCustosFundo - fidcSenior - fidcMezanino - fidcDeprec;
  const fidcImpostos = Math.max(0, fidcEBT * (fp.txFIDC / 100));
  const fidcLiqAnual = fidcEBT - fidcImpostos;

  // Ganho
  const ganhoAnual = fidcLiqAnual - empLiqAnual;
  const ganhoMensal = ganhoAnual / 12;
  const ganhoRelativo = empLiqAnual !== 0 ? ((fidcLiqAnual - empLiqAnual) / Math.abs(empLiqAnual)) * 100 : 0;

  // Yields sobre cota subordinada
  const yieldEmpresa = vlSubordinada > 0 ? (empLiqAnual / vlSubordinada) * 100 : 0;
  const yieldFIDC = vlSubordinada > 0 ? (fidcLiqAnual / vlSubordinada) * 100 : 0;

  return {
    qtd, capitalTotal,
    empReceita, empCustosOp, empCustoCapital, empDeprec, empEBT, empImpostos, empLiqAnual,
    fidcReceita, fidcCustosOp, fidcCustosFundo, fidcSenior, fidcMezanino, fidcDeprec, fidcEBT, fidcImpostos, fidcLiqAnual,
    taxaSenior, taxaMezanino, vlSenior, vlMezanino, vlSubordinada, pctSubordinada: pctSub,
    ganhoAnual, ganhoMensal, ganhoRelativo,
    yieldEmpresa, yieldFIDC,
  };
}
