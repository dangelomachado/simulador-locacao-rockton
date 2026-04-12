import { FluxoMes } from './types';

/**
 * Calcula fluxo de caixa, payback, VPL e TIR.
 *
 * REGRA CRÍTICA: Depreciação NÃO aparece no fluxo de caixa (não é saída real).
 * Só os impostos (reduzidos pela depreciação) saem.
 */
export function calcFluxoCaixa(
  custoLocado: number,
  caixaDia0: number,
  prazo: number,
  mensTotalM1: number,
  addon: number,
  reajustePct: number,
  custosOpMes: number,
  custoCapMes: number,
  totalImpostos: number,
  residualPct: number,
): { fluxos: FluxoMes[]; payback: number; paybackOp: number } {
  const fluxos: FluxoMes[] = [];
  let acum = -custoLocado + caixaDia0;
  let acumOp = -custoLocado + caixaDia0; // sem residual

  fluxos.push({ mes: 0, receita: caixaDia0, custos: custoLocado, fluxo: acum, acumulado: acum });

  for (let m = 1; m <= prazo; m++) {
    const recMes = mensComReajuste(m, mensTotalM1, addon, reajustePct);
    const custosMes = custosOpMes + custoCapMes + totalImpostos;
    const fl = recMes - custosMes;
    acum += fl;
    acumOp += fl;
    if (m === prazo) acum += custoLocado * (residualPct / 100);
    fluxos.push({ mes: m, receita: recMes, custos: custosMes, fluxo: fl, acumulado: acum });
  }

  // Payback COM residual - interpolação linear
  let payback = prazo;
  for (let i = 1; i < fluxos.length; i++) {
    if (fluxos[i].acumulado >= 0) {
      if (fluxos[i - 1].acumulado < 0) {
        const frac = -fluxos[i - 1].acumulado / (fluxos[i].acumulado - fluxos[i - 1].acumulado);
        payback = Math.ceil(i - 1 + frac);
      } else {
        payback = i;
      }
      break;
    }
  }
  if (fluxos[0].acumulado >= 0) payback = 0;

  // Payback OPERACIONAL (sem residual) - interpolação linear
  let paybackOp = prazo;
  let acumOpCheck = -custoLocado + caixaDia0;
  if (acumOpCheck >= 0) {
    paybackOp = 0;
  } else {
    for (let m = 1; m <= prazo; m++) {
      const recMes = mensComReajuste(m, mensTotalM1, addon, reajustePct);
      const custosMes = custosOpMes + custoCapMes + totalImpostos;
      const fl = recMes - custosMes;
      const prevAcum = acumOpCheck;
      acumOpCheck += fl;
      if (acumOpCheck >= 0) {
        if (prevAcum < 0) {
          const frac = -prevAcum / (acumOpCheck - prevAcum);
          paybackOp = Math.ceil(m - 1 + frac);
        } else {
          paybackOp = m;
        }
        break;
      }
    }
  }

  return { fluxos, payback, paybackOp };
}

export function mensComReajuste(
  mes: number,
  mensTotalM1: number,
  addon: number,
  reajustePct: number,
): number {
  const anos = Math.floor((mes - 1) / 12);
  return (mensTotalM1 + addon) * Math.pow(1 + reajustePct / 100, anos);
}

export function calcMensMedia(
  prazo: number,
  mensTotalM1: number,
  addon: number,
  reajustePct: number,
): number {
  if (prazo <= 0) return 0;
  let soma = 0;
  for (let m = 1; m <= prazo; m++) {
    soma += mensComReajuste(m, mensTotalM1, addon, reajustePct);
  }
  return soma / prazo;
}

export function calcVPL(
  custoLocado: number,
  caixaDia0: number,
  prazo: number,
  mensTotalM1: number,
  addon: number,
  reajustePct: number,
  custosOpMes: number,
  custoCapMes: number,
  totalImpostos: number,
  residualPct: number,
  capitalPctAa: number,
): number {
  if (capitalPctAa <= 0) {
    // Sem taxa de desconto, VPL = soma dos fluxos
    let soma = -custoLocado + caixaDia0;
    for (let m = 1; m <= prazo; m++) {
      const rec = mensComReajuste(m, mensTotalM1, addon, reajustePct);
      const custos = custosOpMes + custoCapMes + totalImpostos;
      soma += rec - custos;
      if (m === prazo) soma += custoLocado * (residualPct / 100);
    }
    return soma;
  }

  const td = capitalPctAa / 100 / 12;
  let vpl = -custoLocado + caixaDia0;
  for (let m = 1; m <= prazo; m++) {
    const rec = mensComReajuste(m, mensTotalM1, addon, reajustePct);
    const custos = custosOpMes + custoCapMes + totalImpostos;
    let fl = rec - custos;
    if (m === prazo) fl += custoLocado * (residualPct / 100);
    vpl += fl / Math.pow(1 + td, m);
  }
  return vpl;
}

export function calcTIR(
  custoLocado: number,
  caixaDia0: number,
  prazo: number,
  mensTotalM1: number,
  addon: number,
  reajustePct: number,
  custosOpMes: number,
  totalImpostos: number,
  residualPct: number,
): { tirMes: number; tirAnual: number } {
  // Fluxo para TIR: sem custo capital (já é a taxa que buscamos)
  const fluxosTIR: number[] = [];
  fluxosTIR[0] = -custoLocado + caixaDia0;

  for (let m = 1; m <= prazo; m++) {
    const rec = mensComReajuste(m, mensTotalM1, addon, reajustePct);
    let fl = rec - custosOpMes - totalImpostos;
    if (m === prazo) fl += custoLocado * (residualPct / 100);
    fluxosTIR.push(fl);
  }

  // Busca binária
  let lo = -0.02;
  let hi = 0.50;
  let tirMes = 0;

  for (let iter = 0; iter < 100; iter++) {
    const mid = (lo + hi) / 2;
    let npv = 0;
    for (let i = 0; i < fluxosTIR.length; i++) {
      npv += fluxosTIR[i] / Math.pow(1 + mid, i);
    }
    if (npv > 0) {
      lo = mid;
    } else {
      hi = mid;
    }
    tirMes = mid;
  }

  const tirAnual = Math.pow(1 + tirMes, 12) - 1;
  return { tirMes, tirAnual };
}
