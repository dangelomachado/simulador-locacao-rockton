/** Formata como moeda brasileira */
export function fmt(value: number): string {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Formata em milhares: R$ 884K */
export function fK(value: number): string {
  if (Math.abs(value) >= 1_000_000) {
    return `R$ ${(value / 1_000_000).toFixed(1)}M`;
  }
  if (Math.abs(value) >= 1_000) {
    return `R$ ${(value / 1_000).toFixed(0)}K`;
  }
  return fmt(value);
}

/** Formata percentual com 1 casa: 35.2% */
export function pc(value: number): string {
  return `${value.toFixed(1)}%`;
}

/** Formata percentual com 2 casas: 35.25% */
export function pc2(value: number): string {
  return `${value.toFixed(2)}%`;
}

/** Formata número inteiro */
export function fInt(value: number): string {
  return Math.round(value).toLocaleString('pt-BR');
}
