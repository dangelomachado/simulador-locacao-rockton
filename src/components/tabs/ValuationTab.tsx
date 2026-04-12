"use client";

import { useState, useMemo } from "react";
import { SimParams, SimResult } from "@/lib/engine/types";
import { useSimStore } from "@/lib/store";
import { fmt, pc2 } from "@/lib/formatters";

interface Props { params: SimParams; result: SimResult; }

function fM(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000) return `R$ ${(v / 1_000).toFixed(0)}K`;
  return fmt(v);
}

function Badge({ status }: { status: "green" | "yellow" | "red" }) {
  const colors = {
    green: "bg-emerald-100 text-emerald-700 border-emerald-200",
    yellow: "bg-amber-100 text-amber-700 border-amber-200",
    red: "bg-red-100 text-red-700 border-red-200",
  };
  const labels = { green: "Saudavel", yellow: "Atencao", red: "Critico" };
  return (
    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${colors[status]}`}>
      {labels[status]}
    </span>
  );
}

function MetricCard({ label, value, benchmark, status, tag }: {
  label: string; value: string; benchmark: string; status: "green" | "yellow" | "red"; tag: string;
}) {
  const tagColors: Record<string, string> = {
    "Primario": "bg-blue-100 text-blue-700 border-blue-200",
    "Ativos": "bg-emerald-100 text-emerald-700 border-emerald-200",
    "Carteira": "bg-amber-100 text-amber-700 border-amber-200",
    "Credito": "bg-red-100 text-red-700 border-red-200",
  };
  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm hover:shadow-md transition">
      <div className="flex items-start justify-between mb-2">
        <p className="text-[12px] font-bold text-gray-800 leading-tight">{label}</p>
        <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border shrink-0 ml-2 ${tagColors[tag] || "bg-gray-100 text-gray-500 border-gray-200"}`}>
          {tag}
        </span>
      </div>
      <p className="text-2xl font-bold font-mono text-slate-800 mt-1">{value}</p>
      <div className="flex items-center gap-2 mt-2">
        <Badge status={status} />
        <p className="text-[10px] text-gray-400 leading-tight">{benchmark}</p>
      </div>
    </div>
  );
}

interface AnoProjection {
  ano: number;
  academias: number;
  receitaAnual: number;
  custosOpAnual: number;
  ebitda: number;
  deprecAnual: number;
  custoCapAnual: number;
  ebt: number;
  impostosAnual: number;
  lucroLiqAnual: number;
  fcLivre: number;
  capex: number;
  fcDescontado: number;
}

export function ValuationTab({ params, result }: Props) {
  const qtdAcademias = useSimStore((s) => s.qtdAcademias);
  const fidcParams = useSimStore((s) => s.fidcParams);

  const [wacc, setWacc] = useState(15);
  const [crescimento, setCrescimento] = useState(6);
  const [acadPorAno, setAcadPorAno] = useState<number[]>([
    qtdAcademias,
    Math.round(qtdAcademias * 1.5),
    Math.round(qtdAcademias * 2),
    Math.round(qtdAcademias * 2.5),
    Math.round(qtdAcademias * 3),
  ]);

  const [txUtilizacao, setTxUtilizacao] = useState(95);
  const [churnMensal, setChurnMensal] = useState(1.5);
  const [npl, setNpl] = useState(params.inad > 0 ? params.inad : 2);
  const [clr, setClr] = useState(1.0);
  const [dividaExterna, setDividaExterna] = useState(0);

  const updateAcad = (idx: number, val: number) => {
    const copy = [...acadPorAno];
    copy[idx] = val;
    setAcadPorAno(copy);
  };

  // custoEquipBruto = valor total do ativo (para NAV/portfolio contabil)
  // custoEquipLiquido = investimento real (desconta sinal + venda acessorios) → para CAPEX
  const perAcad = useMemo(() => ({
    receitaMes: result.mensMedia,
    custosOpMes: result.custosOpMes,
    custoCapMes: result.custoCapMes,
    deprecMes: result.depreciacaoMes,
    impostosMes: result.totalImpostos,
    lucroLiqMes: result.lucroLiqMes,
    custoEquipBruto: result.custoLocado,
    custoEquipLiquido: result.exposicaoLiquida, // custoLocado - sinal - adesao - venda acessorios
    sinalCliente: result.sinalCliente,
    recVendaAcess: result.recVendaAcess,
  }), [result]);

  const projection = useMemo(() => {
    const anos: AnoProjection[] = [];
    let acadAnterior = 0;
    for (let i = 0; i < 5; i++) {
      const academias = acadPorAno[i] || 0;
      const novas = Math.max(0, academias - acadAnterior);
      const capex = novas * perAcad.custoEquipLiquido;
      const fatorReajuste = Math.pow(1 + params.reajuste / 100, i);
      const receitaAnual = perAcad.receitaMes * fatorReajuste * 12 * academias;
      const custosOpAnual = perAcad.custosOpMes * 12 * academias;
      const custoCapAnual = perAcad.custoCapMes * 12 * academias;
      const deprecAnual = perAcad.deprecMes * 12 * academias;
      const ebitda = receitaAnual - custosOpAnual;
      const ebt = ebitda - custoCapAnual - deprecAnual;
      const impostosAnual = perAcad.impostosMes * fatorReajuste * 12 * academias;
      const lucroLiqAnual = ebt - impostosAnual;
      const fcLivre = lucroLiqAnual + deprecAnual - capex;
      const fatorDesconto = Math.pow(1 + wacc / 100, i + 1);
      const fcDescontado = fcLivre / fatorDesconto;
      anos.push({ ano: i + 1, academias, receitaAnual, custosOpAnual, ebitda, deprecAnual, custoCapAnual, ebt, impostosAnual, lucroLiqAnual, fcLivre, capex, fcDescontado });
      acadAnterior = academias;
    }
    return anos;
  }, [acadPorAno, perAcad, params.reajuste, wacc]);

  const valuation = useMemo(() => {
    const somaFCDescontado = projection.reduce((s, p) => s + p.fcDescontado, 0);
    const ultimoFC = projection[4]?.fcLivre || 0;
    const fcTerminal = ultimoFC * (1 + crescimento / 100);
    const valorTerminal = (wacc - crescimento) > 0 ? fcTerminal / ((wacc - crescimento) / 100) : 0;
    const valorTerminalDescontado = valorTerminal / Math.pow(1 + wacc / 100, 5);
    const enterpriseValue = somaFCDescontado + valorTerminalDescontado;
    const ultimaReceita = projection[4]?.receitaAnual || 0;
    const ultimoEbitda = projection[4]?.ebitda || 0;
    const ultimoLucroLiq = projection[4]?.lucroLiqAnual || 0;
    const multiploReceita = ultimaReceita > 0 ? enterpriseValue / ultimaReceita : 0;
    const multiploEbitda = ultimoEbitda > 0 ? enterpriseValue / ultimoEbitda : 0;
    const pe = ultimoLucroLiq > 0 ? enterpriseValue / ultimoLucroLiq : 0;
    return { somaFCDescontado, valorTerminal, valorTerminalDescontado, enterpriseValue, multiploReceita, multiploEbitda, pe, ultimoFC, fcTerminal };
  }, [projection, wacc, crescimento]);

  const metricas = useMemo(() => {
    const acadAtual = acadPorAno[0] || qtdAcademias;
    const portfolioContabil = perAcad.custoEquipBruto * acadAtual;
    const portfolioEconomico = portfolioContabil * 0.80;
    const dividaFIDC = portfolioContabil * ((fidcParams.pctSenior + fidcParams.pctMezanino) / 100);
    const dividaTotal = dividaExterna > 0 ? dividaExterna : dividaFIDC;
    const nav = portfolioContabil - dividaTotal;
    const navAjustado = portfolioEconomico - dividaTotal;
    const pNav = nav > 0 ? valuation.enterpriseValue / nav : 0;
    const ltv = portfolioEconomico > 0 ? (dividaTotal / portfolioEconomico) * 100 : 0;
    const receitaAnual = perAcad.receitaMes * 12 * acadAtual;
    const yieldCarteira = portfolioContabil > 0 ? (receitaAnual / portfolioContabil) * 100 : 0;
    const spreadLiquido = yieldCarteira - params.capital;
    const cacPayback = perAcad.lucroLiqMes > 0 ? perAcad.custoEquipLiquido / perAcad.lucroLiqMes : 999;
    const renovacao = 100 - (churnMensal * 12);
    const ebitdaAnual = (perAcad.receitaMes - perAcad.custosOpMes) * 12 * acadAtual;
    const servicoDivida = perAcad.custoCapMes * 12 * acadAtual;
    const dscr = servicoDivida > 0 ? ebitdaAnual / servicoDivida : 99;
    return { nav, navAjustado, pNav, ltv, portfolioContabil, portfolioEconomico, dividaTotal, yieldCarteira, spreadLiquido, cacPayback, renovacao, dscr };
  }, [perAcad, acadPorAno, qtdAcademias, valuation, params, fidcParams, churnMensal, dividaExterna]);

  const NumInput = ({ label, value, onChange, suffix, step }: {
    label: string; value: number; onChange: (v: number) => void; suffix?: string; step?: number;
  }) => (
    <label className="block text-sm">
      <span className="text-gray-600 font-medium">{label}</span>
      <div className="flex items-center gap-1 mt-1">
        <input type="number" value={value} step={step || 0.5}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className="block w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 font-mono font-semibold focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
        />
        {suffix && <span className="text-gray-400 text-xs font-semibold">{suffix}</span>}
      </div>
    </label>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-5 text-center shadow-md">
        <p className="text-[11px] text-blue-200 font-semibold tracking-wide">Enterprise Value (DCF)</p>
        <p className="text-4xl font-bold text-white font-mono mt-2">{fM(valuation.enterpriseValue)}</p>
        <div className="flex justify-center gap-6 mt-2 text-xs text-blue-200 font-mono">
          <span>{pc2(valuation.multiploEbitda)}x EBITDA</span>
          <span>{pc2(valuation.multiploReceita)}x Receita</span>
          <span>{pc2(valuation.pe)}x P/E</span>
          <span>WACC: {pc2(wacc)}%</span>
        </div>
      </div>

      {/* Multiplos Primarios */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3 uppercase">Multiplos Primarios</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <MetricCard label="EV / EBITDA" value={`${valuation.multiploEbitda.toFixed(1)}x`}
            benchmark="7-12x equipment rental; 10-15x carteira recorrente"
            status={valuation.multiploEbitda >= 7 && valuation.multiploEbitda <= 15 ? "green" : valuation.multiploEbitda < 7 ? "red" : "yellow"} tag="Primario" />
          <MetricCard label="EV / Receita" value={`${valuation.multiploReceita.toFixed(2)}x`}
            benchmark="1.5-3x locadoras maduras; 3-5x alta margem"
            status={valuation.multiploReceita >= 1.5 && valuation.multiploReceita <= 5 ? "green" : valuation.multiploReceita < 1.5 ? "red" : "yellow"} tag="Primario" />
          <MetricCard label="P/E (Preco / Lucro)" value={valuation.pe > 0 ? `${valuation.pe.toFixed(1)}x` : "N/A"}
            benchmark="12-20x locadoras listadas"
            status={valuation.pe >= 12 && valuation.pe <= 20 ? "green" : valuation.pe < 12 && valuation.pe > 0 ? "yellow" : "red"} tag="Primario" />
        </div>
      </div>

      {/* Baseados em Ativos */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3 uppercase">Baseados em Ativos</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <MetricCard label="NAV (Net Asset Value)" value={fM(metricas.nav)}
            benchmark={`P/NAV: ${metricas.pNav.toFixed(2)}x — 1.0-1.8x saudavel`}
            status={metricas.pNav >= 1.0 && metricas.pNav <= 1.8 ? "green" : metricas.pNav < 1.0 ? "red" : "yellow"} tag="Ativos" />
          <MetricCard label="NAV Ajustado (Depreciacao)" value={fM(metricas.navAjustado)}
            benchmark="Desconto 15-30% do contabil para valor economico"
            status={metricas.navAjustado > 0 ? "green" : "red"} tag="Ativos" />
          <MetricCard label="LTV do Portfolio" value={`${metricas.ltv.toFixed(1)}%`}
            benchmark="Saudavel <= 70%; FIDCs aceitam ate 80%"
            status={metricas.ltv <= 70 ? "green" : metricas.ltv <= 80 ? "yellow" : "red"} tag="Ativos" />
        </div>
        <div className="mt-2 grid grid-cols-3 gap-3 text-xs">
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
            <span className="text-gray-500 block text-[10px] font-semibold">Portfolio Contabil</span>
            <span className="font-bold font-mono text-gray-700">{fM(metricas.portfolioContabil)}</span>
          </div>
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
            <span className="text-gray-500 block text-[10px] font-semibold">Portfolio Economico (-20%)</span>
            <span className="font-bold font-mono text-gray-700">{fM(metricas.portfolioEconomico)}</span>
          </div>
          <div className="bg-gray-50 rounded-lg border border-gray-200 p-3">
            <span className="text-gray-500 block text-[10px] font-semibold">Divida Total</span>
            <span className="font-bold font-mono text-gray-700">{fM(metricas.dividaTotal)}</span>
          </div>
        </div>
      </div>

      {/* Carteira */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3 uppercase">Carteira / Portfolio</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <MetricCard label="Yield da Carteira" value={`${metricas.yieldCarteira.toFixed(1)}%`}
            benchmark="20-35% para locadoras de equipamentos"
            status={metricas.yieldCarteira >= 20 && metricas.yieldCarteira <= 35 ? "green" : metricas.yieldCarteira < 20 ? "red" : "yellow"} tag="Carteira" />
          <MetricCard label="Spread Liquido (NIM)" value={`${metricas.spreadLiquido.toFixed(1)} p.p.`}
            benchmark={`Yield ${metricas.yieldCarteira.toFixed(1)}% - Funding ${params.capital.toFixed(1)}%; min 10-15 p.p.`}
            status={metricas.spreadLiquido >= 15 ? "green" : metricas.spreadLiquido >= 10 ? "yellow" : "red"} tag="Carteira" />
          <MetricCard label="Taxa de Utilizacao" value={`${txUtilizacao.toFixed(0)}%`}
            benchmark="Saudavel > 85%; < 70% sinaliza churn"
            status={txUtilizacao >= 85 ? "green" : txUtilizacao >= 70 ? "yellow" : "red"} tag="Carteira" />
          <MetricCard label="CAC e Payback" value={`${metricas.cacPayback.toFixed(0)} meses`}
            benchmark="Ideal < 12 meses; > 18 meses ineficiencia"
            status={metricas.cacPayback <= 12 ? "green" : metricas.cacPayback <= 18 ? "yellow" : "red"} tag="Carteira" />
          <MetricCard label="Churn Mensal" value={`${churnMensal.toFixed(1)}%`}
            benchmark="< 2% mensal; renovacao > 60% e diferencial"
            status={churnMensal <= 2 ? "green" : churnMensal <= 4 ? "yellow" : "red"} tag="Carteira" />
          <MetricCard label="Renovacao Estimada" value={`${metricas.renovacao.toFixed(0)}%`}
            benchmark="Renovacao > 60% e diferencial de valuation"
            status={metricas.renovacao >= 60 ? "green" : metricas.renovacao >= 40 ? "yellow" : "red"} tag="Carteira" />
        </div>
      </div>

      {/* Credito */}
      <div>
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3 uppercase">Credito e Risco</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <MetricCard label="Inadimplencia (NPL)" value={`${npl.toFixed(1)}%`}
            benchmark="NPL saudavel < 3%; > 5% requer provisao"
            status={npl < 3 ? "green" : npl <= 5 ? "yellow" : "red"} tag="Credito" />
          <MetricCard label="Taxa de Perda (CLR)" value={`${clr.toFixed(1)}% a.a.`}
            benchmark="CLR < 2% aceitavel; > 4% corroi spread"
            status={clr < 2 ? "green" : clr <= 4 ? "yellow" : "red"} tag="Credito" />
          <MetricCard label="Cobertura da Divida (DSCR)" value={`${metricas.dscr.toFixed(2)}x`}
            benchmark="DSCR > 1.3x covenant tipico; < 1.0 insolvencia"
            status={metricas.dscr >= 1.3 ? "green" : metricas.dscr >= 1.0 ? "yellow" : "red"} tag="Credito" />
        </div>
      </div>

      {/* Premissas */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-4">Premissas do Valuation</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <NumInput label="WACC (% a.a.)" value={wacc} onChange={setWacc} suffix="%" />
          <NumInput label="Cresc. Terminal (% a.a.)" value={crescimento} onChange={setCrescimento} suffix="%" />
          <div className="text-sm">
            <span className="text-gray-600 font-medium">Investimento/Academia</span>
            <p className="mt-1 font-mono font-semibold text-gray-800">{fmt(perAcad.custoEquipLiquido)}</p>
            {(perAcad.sinalCliente > 0 || perAcad.recVendaAcess > 0) && (
              <div className="text-[10px] text-gray-400 mt-0.5 space-y-0">
                <p>Bruto: {fmt(perAcad.custoEquipBruto)}</p>
                {perAcad.sinalCliente > 0 && <p>(-) Sinal: {fmt(perAcad.sinalCliente)}</p>}
                {perAcad.recVendaAcess > 0 && <p>(-) Acess. avista: {fmt(perAcad.recVendaAcess)}</p>}
              </div>
            )}
            <p className="text-[10px] text-gray-400">Reajuste: {pc2(params.reajuste)}% a.a.</p>
          </div>
          <NumInput label="Divida Externa (R$)" value={dividaExterna} onChange={setDividaExterna} suffix="R$" step={10000} />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <NumInput label="Utilizacao Ativos (%)" value={txUtilizacao} onChange={setTxUtilizacao} suffix="%" step={1} />
          <NumInput label="Churn Mensal (%)" value={churnMensal} onChange={setChurnMensal} suffix="%" step={0.1} />
          <NumInput label="NPL - Inadimp. > 60d (%)" value={npl} onChange={setNpl} suffix="%" step={0.5} />
          <NumInput label="CLR - Perda Credito (% a.a.)" value={clr} onChange={setClr} suffix="%" step={0.1} />
        </div>
        <h4 className="text-[10px] font-semibold text-gray-500 tracking-wide mb-2">Academias acumuladas por ano</h4>
        <div className="grid grid-cols-5 gap-3">
          {acadPorAno.map((val, idx) => (
            <label key={idx} className="block text-sm">
              <span className="text-gray-500 font-medium text-xs">Ano {idx + 1}</span>
              <input type="number" value={val || ""} step={1}
                onChange={(e) => updateAcad(idx, Number(e.target.value) || 0)}
                className="mt-1 block w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 font-mono font-semibold focus:border-blue-400 focus:outline-none transition"
              />
            </label>
          ))}
        </div>
      </div>

      {/* Projecao 5 anos */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">Projecao 5 Anos</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-[11px] font-semibold text-gray-500">Item</th>
                {projection.map((p) => (
                  <th key={p.ano} className="p-3 text-right text-[11px] font-semibold text-gray-500">Ano {p.ano}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {[
                { l: "Academias", key: "academias", bold: true, isNum: true },
                { l: "Receita", key: "receitaAnual", bold: true },
                { l: "(-) Custos Op.", key: "custosOpAnual", neg: true },
                { l: "= EBITDA", key: "ebitda", bold: true, highlight: true },
                { l: "(-) Custo Capital", key: "custoCapAnual", neg: true },
                { l: "(-) Depreciacao", key: "deprecAnual", neg: true },
                { l: "(-) Impostos", key: "impostosAnual", neg: true },
                { l: "= Lucro Liquido", key: "lucroLiqAnual", bold: true },
                { l: "(-) CAPEX", key: "capex", neg: true },
                { l: "(+) Depreciacao", key: "deprecAnual" },
                { l: "= FCF", key: "fcLivre", bold: true, blue: true },
                { l: "FCF Descontado", key: "fcDescontado", bold: true },
              ].map(({ l, key, bold, highlight, blue, neg, isNum }) => (
                <tr key={l} className={highlight ? "bg-gray-50" : ""}>
                  <td className={`p-3 ${bold ? "font-bold" : ""} ${blue ? "text-blue-700" : "text-gray-600"}`}>{l}</td>
                  {projection.map((p) => {
                    const val = (p as unknown as Record<string, number>)[key] || 0;
                    const display = neg ? -val : val;
                    return (
                      <td key={p.ano} className={`p-3 text-right font-mono ${bold ? "font-bold" : ""} ${blue ? "text-blue-700" : display < 0 ? "text-red-400" : "text-gray-700"}`}>
                        {isNum ? val.toLocaleString('pt-BR') : fM(display)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* DCF Detalhado */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">Valuation — Fluxo de Caixa Descontado</h3>
        <table className="w-full text-sm">
          <tbody className="divide-y divide-gray-100">
            <tr><td className="p-3 text-gray-600 font-semibold">Soma FCF Descontado (5 anos)</td><td className="p-3 text-right font-mono font-semibold text-gray-700">{fM(valuation.somaFCDescontado)}</td></tr>
            <tr><td className="p-3 text-gray-500">FCF Ano 5</td><td className="p-3 text-right font-mono text-gray-500">{fM(valuation.ultimoFC)}</td></tr>
            <tr><td className="p-3 text-gray-500">FCF Terminal (Ano 5 x {pc2(1 + crescimento / 100)})</td><td className="p-3 text-right font-mono text-gray-500">{fM(valuation.fcTerminal)}</td></tr>
            <tr><td className="p-3 text-gray-500">Valor Terminal (Gordon: FCt / (WACC - g))</td><td className="p-3 text-right font-mono text-gray-700">{fM(valuation.valorTerminal)}</td></tr>
            <tr><td className="p-3 text-gray-500">Valor Terminal Descontado</td><td className="p-3 text-right font-mono font-semibold text-gray-700">{fM(valuation.valorTerminalDescontado)}</td></tr>
            <tr className="bg-blue-50"><td className="p-3 text-blue-700 font-bold text-lg">Enterprise Value</td><td className="p-3 text-right font-mono font-bold text-blue-700 text-lg">{fM(valuation.enterpriseValue)}</td></tr>
          </tbody>
        </table>
      </div>

      {/* Multiplos finais */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        {[
          { l: "EV / EBITDA", v: `${valuation.multiploEbitda.toFixed(1)}x`, sub: "Benchmark: 7-12x" },
          { l: "EV / Receita", v: `${valuation.multiploReceita.toFixed(2)}x`, sub: "Benchmark: 1.5-3x" },
          { l: "P/E", v: valuation.pe > 0 ? `${valuation.pe.toFixed(1)}x` : "N/A", sub: "Benchmark: 12-20x" },
          { l: "FCF Yield", v: pc2(valuation.ultimoFC > 0 ? (valuation.ultimoFC / valuation.enterpriseValue) * 100 : 0) + "%", sub: "FCF Ano 5 / EV" },
          { l: "CAPEX Total", v: fM(projection.reduce((s, p) => s + p.capex, 0)), sub: "5 anos" },
        ].map(({ l, v, sub }) => (
          <div key={l} className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center shadow-sm">
            <p className="text-[10px] text-gray-500 font-semibold tracking-wide">{l}</p>
            <p className="text-xl font-bold text-blue-700 font-mono mt-1">{v}</p>
            <p className="text-[10px] text-gray-400 mt-1">{sub}</p>
          </div>
        ))}
      </div>

      {/* Nota */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
        <p className="text-sm text-gray-600 leading-relaxed">
          Para empresas de locacao de equipamentos como a Rockton, as metricas mais relevantes sao: <strong className="text-gray-800">EV/EBITDA</strong> (multiplo primario), <strong className="text-gray-800">Yield da carteira</strong> (receita / valor portfolio), <strong className="text-gray-800">NAV ajustado</strong> (valor economico menos funding), e <strong className="text-gray-800">Taxa de churn</strong>. O mercado negocia tipicamente entre <strong className="text-blue-700">7-12x EBITDA</strong>, com premio para carteiras com churn baixo e funding estruturado (FIDC).
        </p>
      </div>
    </div>
  );
}
