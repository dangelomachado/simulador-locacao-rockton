import { SimParams, CenarioResult, SensibilidadeItem } from './types';
import { calcFull } from './calcFull';

export function calcCenarios(params: SimParams): CenarioResult[] {
  const base = calcFull(params);

  const pessimista = calcFull({
    ...params,
    inad: params.inad * 2,
    manut: params.manut * 1.5,
  });

  const otimista = calcFull({
    ...params,
    inad: params.inad * 0.4,
    manut: params.manut * 0.7,
  });

  return [
    {
      nome: 'Pessimista',
      mensMedia: pessimista.mensMedia,
      margemBruta: pessimista.margemBruta,
      margemLiq: pessimista.margemLiq,
      payback: pessimista.payback,
      vpl: pessimista.vpl,
      tirAnual: pessimista.tirAnual,
    },
    {
      nome: 'Base',
      mensMedia: base.mensMedia,
      margemBruta: base.margemBruta,
      margemLiq: base.margemLiq,
      payback: base.payback,
      vpl: base.vpl,
      tirAnual: base.tirAnual,
    },
    {
      nome: 'Otimista',
      mensMedia: otimista.mensMedia,
      margemBruta: otimista.margemBruta,
      margemLiq: otimista.margemLiq,
      payback: otimista.payback,
      vpl: otimista.vpl,
      tirAnual: otimista.tirAnual,
    },
  ];
}

export function calcSensibilidade(params: SimParams): SensibilidadeItem[] {
  const base = calcFull(params);
  const variaveis: { key: keyof SimParams; label: string }[] = [
    { key: 'fator', label: 'Fator (%)' },
    { key: 'sinal', label: 'Sinal (%)' },
    { key: 'residual', label: 'Residual (%)' },
    { key: 'manut', label: 'Manutenção (%)' },
    { key: 'inad', label: 'Inadimplência (%)' },
    { key: 'capital', label: 'Custo Capital (%)' },
    { key: 'reajuste', label: 'Reajuste (%)' },
    { key: 'addon', label: 'Add-on (R$)' },
  ];

  return variaveis.map(({ key, label }) => {
    const val = params[key] as number;
    if (val === 0) {
      return {
        variavel: label,
        paybackMenos: base.payback,
        paybackBase: base.payback,
        paybackMais: base.payback,
        impacto: 0,
      };
    }

    const menos = calcFull({ ...params, [key]: val * 0.8 });
    const mais = calcFull({ ...params, [key]: val * 1.2 });

    return {
      variavel: label,
      paybackMenos: menos.payback,
      paybackBase: base.payback,
      paybackMais: mais.payback,
      impacto: Math.abs(mais.payback - menos.payback),
    };
  }).sort((a, b) => b.impacto - a.impacto);
}
