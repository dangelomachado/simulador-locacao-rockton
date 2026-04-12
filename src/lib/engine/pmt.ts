/**
 * PMT - Cálculo da mensalidade (fórmula clássica de financiamento)
 * REGRA CRÍTICA: O sinal do cliente REDUZ o principal ANTES de calcular.
 */
export function pmt(pv: number, rateMes: number, n: number): number {
  if (n <= 0) return 0;
  if (rateMes <= 0) return pv / n;
  const x = Math.pow(1 + rateMes, n);
  return pv * rateMes * x / (x - 1);
}
