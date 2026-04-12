import { VIDA_UTIL_MESES } from './constants';

export function calcDepreciacao(custoLocado: number, prazo: number, residualPct: number) {
  const depreciacaoMes = custoLocado / VIDA_UTIL_MESES;
  const deprecAcumFim = depreciacaoMes * prazo;
  const valorContabilFim = custoLocado - deprecAcumFim;
  const valorResidualMercado = custoLocado * (residualPct / 100);
  const ganhoResidual = valorResidualMercado - Math.max(0, valorContabilFim);

  return {
    depreciacaoMes,
    deprecAcumFim,
    valorContabilFim,
    valorResidualMercado,
    ganhoResidual,
  };
}
