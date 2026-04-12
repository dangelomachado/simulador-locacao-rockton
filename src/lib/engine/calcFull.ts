import { SimParams, SimResult, LinhaCalc } from './types';
import { LINHAS, CUSTO_BASE, PV } from './constants';
import { pmt } from './pmt';
import { calcDepreciacao } from './depreciation';
import { calcTaxes } from './taxes';
import { calcFluxoCaixa, calcMensMedia, calcVPL, calcTIR } from './cashflow';
import { calcSecondCycle } from './secondCycle';

/**
 * Cálculo financeiro completo - função PURA.
 * Todas as regras de negócio consolidadas aqui.
 */
export function calcFull(params: SimParams): SimResult {
  const {
    custoTotal, prazo, fator, sinal, adesao, residual,
    reajuste, addon, manut, seguro, overhead, logistica,
    inad, capital, fatorDif, fCardio, fMusc, fAcess,
    segCliente, hibrido,
  } = params;

  // --- Modelo Híbrido ---
  const custoAcessorios = (LINHAS[2].proporcao / CUSTO_BASE) * custoTotal; // ACESSÓRIOS
  const pvAcessorios = (LINHAS[2].pv / PV) * (custoTotal / CUSTO_BASE) * PV;
  let custoLocado: number;
  let recVendaAcess = 0;

  if (hibrido) {
    custoLocado = custoTotal - custoAcessorios;
    recVendaAcess = pvAcessorios * 0.60;
  } else {
    custoLocado = custoTotal;
  }

  // --- PV Locado (proporcional) ---
  const pvLocado = hibrido
    ? (PV * (custoTotal / CUSTO_BASE)) - pvAcessorios
    : PV * (custoTotal / CUSTO_BASE);

  // --- Receitas Upfront ---
  const sinalCliente = pvLocado * (sinal / 100);
  const taxaAdesao = custoLocado * (adesao / 100);
  const caixaDia0 = sinalCliente + taxaAdesao + recVendaAcess;
  const exposicaoLiquida = Math.max(0, custoLocado - caixaDia0);

  // --- Cálculo por linha ---
  // O sinal reduz o principal ANTES do PMT
  const custoAFinanciar = Math.max(0, custoLocado - sinalCliente);
  const linhaCalc: LinhaCalc[] = [];
  let mensTotalM1 = 0;

  for (const linha of LINHAS) {
    if (hibrido && linha.categoria === 'Acessórios') continue;

    const custoLinha = (linha.proporcao / CUSTO_BASE) * custoTotal;
    const pvLinha = (linha.pv / PV) * (custoTotal / CUSTO_BASE) * PV;

    // Fator por linha
    let fatorUsado = fator;
    if (fatorDif) {
      if (linha.categoria === 'Cardio') fatorUsado = fCardio || fator;
      else if (linha.categoria === 'Musculação') fatorUsado = fMusc || fator;
      else if (linha.categoria === 'Acessórios') fatorUsado = fAcess || fator;
    }

    // Custo a financiar proporcional (sinal já deduzido)
    const custoLinhaFin = custoLocado > 0
      ? custoLinha * (custoAFinanciar / custoLocado)
      : 0;

    const mensalidade = pmt(custoLinhaFin, fatorUsado / 100, prazo);

    linhaCalc.push({
      nome: linha.nome,
      qtd: linha.qtd,
      custo: custoLinha,
      pv: pvLinha,
      categoria: linha.categoria,
      fatorUsado,
      mensalidade,
    });

    mensTotalM1 += mensalidade;
  }

  // --- Receita média com reajuste ---
  const mensMedia = calcMensMedia(prazo, mensTotalM1, addon, reajuste);
  const recTotal = mensMedia * prazo + caixaDia0;

  // --- Equivalência sobre PV ---
  const equivPV = pvLocado > 0 ? (recTotal / pvLocado) * 100 : 0;

  // --- Custos Operacionais Mensais ---
  const cManut = custoLocado * (manut / 100);
  const cSeguro = segCliente ? 0 : custoLocado * (seguro / 100);
  const cOverhead = custoLocado * (overhead / 100);
  const cLog = prazo > 0 ? custoLocado * (logistica / 100) / prazo : 0;
  const cInad = mensMedia * (inad / 100);
  const custosOpMes = cManut + cSeguro + cOverhead + cLog + cInad;

  // CUSTO CAPITAL incide sobre EXPOSIÇÃO LÍQUIDA
  const custoCapMes = exposicaoLiquida * (capital / 100 / 12);

  // --- Depreciação ---
  const deprec = calcDepreciacao(custoLocado, prazo, residual);

  // --- Lucro Pre-Tax (depreciação já incluída) ---
  const lucroPreTax = mensMedia - custosOpMes - custoCapMes - deprec.depreciacaoMes;

  // --- Impostos ---
  const taxes = calcTaxes(params, custoLocado, mensMedia, lucroPreTax);

  // --- Margens ---
  const margemBruta = mensMedia > 0 ? ((mensMedia - custosOpMes) / mensMedia) * 100 : 0;
  const lucroLiqMes = lucroPreTax - taxes.totalImpostos;
  const margemLiq = mensMedia > 0 ? (lucroLiqMes / mensMedia) * 100 : 0;

  // --- Fluxo de Caixa e Payback ---
  const { fluxos, payback, paybackOp } = calcFluxoCaixa(
    custoLocado, caixaDia0, prazo,
    mensTotalM1, addon, reajuste,
    custosOpMes, custoCapMes, taxes.totalImpostos,
    residual,
  );

  // --- VPL ---
  const vpl = calcVPL(
    custoLocado, caixaDia0, prazo,
    mensTotalM1, addon, reajuste,
    custosOpMes, custoCapMes, taxes.totalImpostos,
    residual, capital,
  );

  // --- TIR ---
  const { tirMes, tirAnual } = calcTIR(
    custoLocado, caixaDia0, prazo,
    mensTotalM1, addon, reajuste,
    custosOpMes, taxes.totalImpostos,
    residual,
  );

  // --- 2º Ciclo ---
  const ciclo2 = params.ciclo2
    ? calcSecondCycle(params, custoLocado, fator, cManut)
    : undefined;

  return {
    custoLocado,
    exposicaoLiquida,
    caixaDia0,
    mensTotalM1,
    mensMedia,
    recTotal,
    sinalCliente,
    taxaAdesao,
    recVendaAcess,
    cManut,
    cSeguro,
    cOverhead,
    cLog,
    cInad,
    custosOpMes,
    custoCapMes,
    ...deprec,
    ...taxes,
    lucroPreTax,
    lucroLiqMes,
    margemBruta,
    margemLiq,
    payback,
    paybackOp,
    vpl,
    tirMes,
    tirAnual,
    linhaCalc,
    fluxos,
    ciclo2,
    equivPV,
  };
}
