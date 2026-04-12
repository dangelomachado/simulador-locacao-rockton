"use client";

import { useMemo } from "react";
import { SimParams, SimResult } from "@/lib/engine/types";
import { FIDCParams, calcFIDCComp } from "@/lib/engine/fidc";
import { useSimStore } from "@/lib/store";
import { fmt, pc2 } from "@/lib/formatters";

interface Props { params: SimParams; result: SimResult; }

function fM(v: number): string {
  if (Math.abs(v) >= 1_000_000) return `R$ ${(v / 1_000_000).toFixed(2)}M`;
  if (Math.abs(v) >= 1_000) return `R$ ${(v / 1_000).toFixed(0)}K`;
  return fmt(v);
}

function InputField({ label, value, onChange, suffix, step }: {
  label: string; value: number; onChange: (v: number) => void; suffix?: string; step?: number;
}) {
  return (
    <label className="block text-sm">
      <span className="text-gray-600 font-medium">{label}</span>
      <div className="flex items-center gap-1 mt-1">
        <input type="number" value={value || ""} step={step || 0.1}
          onChange={(e) => onChange(Number(e.target.value) || 0)}
          className="block w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 font-mono font-semibold focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
        />
        {suffix && <span className="text-gray-400 text-xs font-semibold">{suffix}</span>}
      </div>
    </label>
  );
}

export function FIDCTab({ params, result }: Props) {
  const fidcParams = useSimStore((s) => s.fidcParams);
  const setFidcParam = useSimStore((s) => s.setFidcParam);
  const qtdAcademias = useSimStore((s) => s.qtdAcademias);

  const comp = useMemo(() => calcFIDCComp(
    result.mensMedia, result.custosOpMes, result.custoCapMes,
    result.depreciacaoMes, result.totalImpostos, result.lucroLiqMes,
    result.custoLocado, fidcParams, qtdAcademias,
  ), [result, fidcParams, qtdAcademias]);

  const upd = <K extends keyof FIDCParams>(k: K, v: FIDCParams[K]) => setFidcParam(k, v);

  const dreRows = [
    { l: "Receita", emp: comp.empReceita, fidc: comp.fidcReceita, bold: true },
    { l: "(-) Custos Operacionais", emp: -comp.empCustosOp, fidc: -comp.fidcCustosOp },
    { l: "(-) Custo de Capital", emp: -comp.empCustoCapital, fidc: null, empOnly: true },
    { l: "(-) Custos do Fundo", emp: null, fidc: -comp.fidcCustosFundo, fidcOnly: true },
    { l: "(-) Remuneracao Senior", emp: null, fidc: -comp.fidcSenior, fidcOnly: true },
    { l: "(-) Remuneracao Mezanino", emp: null, fidc: -comp.fidcMezanino, fidcOnly: true },
    { l: "(-) Depreciacao", emp: -comp.empDeprec, fidc: -comp.fidcDeprec },
    { l: "= Lucro Antes Impostos", emp: comp.empEBT, fidc: comp.fidcEBT, bold: true, highlight: true },
    { l: "(-) Impostos", emp: -comp.empImpostos, fidc: -comp.fidcImpostos },
    { l: "= LUCRO LIQUIDO", emp: comp.empLiqAnual, fidc: comp.fidcLiqAnual, bold: true, blue: true },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 text-center shadow-sm">
        <p className="text-[11px] text-gray-500 font-semibold tracking-wide">
          Ganho Anual com FIDC ({qtdAcademias} academia{qtdAcademias > 1 ? "s" : ""})
        </p>
        <p className={`text-4xl font-bold font-mono mt-2 ${comp.ganhoAnual >= 0 ? "text-blue-700" : "text-red-500"}`}>
          {fM(comp.ganhoAnual)}
        </p>
        <p className="text-sm text-gray-500 mt-1 font-medium">
          {comp.ganhoRelativo >= 0 ? "+" : ""}{pc2(comp.ganhoRelativo)} retorno relativo · Mensal: {fM(comp.ganhoMensal)}
        </p>
        <div className="flex justify-center gap-6 mt-2 text-xs text-gray-400 font-mono">
          <span>Capital: {fM(comp.capitalTotal)}</span>
          <span>Custo Cap.: {pc2(params.capital)}% a.a.</span>
        </div>
      </div>

      {/* Parametros do Fundo */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-4">Estrutura do FIDC</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <InputField label="CDI (% a.a.)" value={fidcParams.cdi} onChange={(v) => upd("cdi", v)} suffix="%" />
          <InputField label="Gestao (% a.a.)" value={fidcParams.txGestao} onChange={(v) => upd("txGestao", v)} suffix="%" />
          <InputField label="Admin (% a.a.)" value={fidcParams.txAdmin} onChange={(v) => upd("txAdmin", v)} suffix="%" />
          <InputField label="Consultoria (% a.a.)" value={fidcParams.txConsultoria} onChange={(v) => upd("txConsultoria", v)} suffix="%" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <InputField label="Senior (%PL)" value={fidcParams.pctSenior} onChange={(v) => upd("pctSenior", v)} suffix="%" />
          <InputField label="Spread Senior (CDI+)" value={fidcParams.spreadSenior} onChange={(v) => upd("spreadSenior", v)} suffix="%" />
          <InputField label="Mezanino (%PL)" value={fidcParams.pctMezanino} onChange={(v) => upd("pctMezanino", v)} suffix="%" />
          <InputField label="Spread Mez. (CDI+)" value={fidcParams.spreadMezanino} onChange={(v) => upd("spreadMezanino", v)} suffix="%" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <InputField label="Imposto FIDC (%)" value={fidcParams.txFIDC} onChange={(v) => upd("txFIDC", v)} suffix="%" />
        </div>
      </div>

      {/* Cotas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h4 className="text-[10px] font-semibold text-gray-500 tracking-wide mb-2">Senior ({fidcParams.pctSenior}%)</h4>
          <p className="text-xl font-bold font-mono text-gray-700">{fM(comp.vlSenior)}</p>
          <p className="text-xs text-gray-400 mt-1">CDI+{fidcParams.spreadSenior}% = {pc2(comp.taxaSenior)}% → {fM(comp.fidcSenior)}/ano</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h4 className="text-[10px] font-semibold text-gray-500 tracking-wide mb-2">Mezanino ({fidcParams.pctMezanino}%)</h4>
          <p className="text-xl font-bold font-mono text-gray-700">{fM(comp.vlMezanino)}</p>
          <p className="text-xs text-gray-400 mt-1">CDI+{fidcParams.spreadMezanino}% = {pc2(comp.taxaMezanino)}% → {fM(comp.fidcMezanino)}/ano</p>
        </div>
        <div className="bg-white rounded-xl border-2 border-blue-400 p-4 shadow-md">
          <h4 className="text-[10px] font-semibold text-blue-600 tracking-wide mb-2">Subordinada ({comp.pctSubordinada}%)</h4>
          <p className="text-xl font-bold font-mono text-blue-700">{fM(comp.vlSubordinada)}</p>
          <p className="text-xs text-gray-400 mt-1">Yield FIDC: {pc2(comp.yieldFIDC)}% · Empresa: {pc2(comp.yieldEmpresa)}%</p>
        </div>
      </div>

      {/* DRE Comparativo */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">
          DRE Anual — Empresa vs FIDC ({qtdAcademias} academia{qtdAcademias > 1 ? "s" : ""})
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="p-3 text-left text-[11px] font-semibold text-gray-500">Item</th>
                <th className="p-3 text-right text-[11px] font-semibold text-gray-500">Na Empresa</th>
                <th className="p-3 text-right text-[11px] font-semibold text-blue-600">No FIDC</th>
                <th className="p-3 text-right text-[11px] font-semibold text-gray-500">Diferenca</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {dreRows.map(({ l, emp, fidc, bold, highlight, blue, empOnly, fidcOnly }) => {
                const empVal = emp ?? 0;
                const fidcVal = fidc ?? 0;
                const diff = fidcVal - empVal;
                return (
                  <tr key={l} className={highlight ? "bg-gray-50" : ""}>
                    <td className={`p-3 ${bold ? "font-bold" : ""} ${blue ? "text-blue-700" : "text-gray-600"}`}>{l}</td>
                    <td className={`p-3 text-right font-mono ${bold ? "font-bold" : ""} ${emp === null ? "text-gray-300" : empVal < 0 ? "text-red-400" : blue ? "text-gray-700" : "text-gray-700"}`}>
                      {emp === null ? "—" : fM(empVal)}
                    </td>
                    <td className={`p-3 text-right font-mono ${bold ? "font-bold" : ""} ${fidc === null ? "text-gray-300" : blue ? "text-blue-700" : fidcVal < 0 ? "text-red-400" : "text-gray-700"}`}>
                      {fidc === null ? "—" : fM(fidcVal)}
                    </td>
                    <td className={`p-3 text-right font-mono text-xs ${diff > 0 ? "text-emerald-600 font-bold" : diff < 0 ? "text-gray-400" : "text-gray-300"}`}>
                      {(emp === null || fidc === null) ? "—" : (diff > 0 ? "+" : "") + fM(diff)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-center">
            <div>
              <p className="text-[10px] text-gray-500 font-semibold">Custo Capital (Emp.)</p>
              <p className="text-lg font-bold font-mono text-gray-600">{fM(comp.empCustoCapital)}/ano</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-semibold">Custo FIDC (Fundo+Sen+Mez)</p>
              <p className="text-lg font-bold font-mono text-gray-600">{fM(comp.fidcCustosFundo + comp.fidcSenior + comp.fidcMezanino)}/ano</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-semibold">Imp. Empresa ({pc2((comp.empImpostos / Math.max(1, comp.empEBT)) * 100)}%)</p>
              <p className="text-lg font-bold font-mono text-gray-600">{fM(comp.empImpostos)}/ano</p>
            </div>
            <div>
              <p className="text-[10px] text-gray-500 font-semibold">Imp. FIDC ({pc2(fidcParams.txFIDC)}%)</p>
              <p className="text-lg font-bold font-mono text-blue-700">{fM(comp.fidcImpostos)}/ano</p>
            </div>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { l: "Ganho Anual", v: fM(comp.ganhoAnual), sub: "FIDC vs Empresa" },
          { l: "Ganho Mensal", v: fM(comp.ganhoMensal), sub: "FIDC vs Empresa" },
          { l: "Yield Empresa", v: pc2(comp.yieldEmpresa) + "% a.a.", sub: "sobre cota sub" },
          { l: "Yield FIDC", v: pc2(comp.yieldFIDC) + "% a.a.", sub: "sobre cota sub" },
        ].map(({ l, v, sub }) => (
          <div key={l} className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center shadow-sm">
            <p className="text-[10px] text-gray-500 font-semibold tracking-wide">{l}</p>
            <p className="text-xl font-bold text-blue-700 font-mono mt-1">{v}</p>
            <p className="text-[10px] text-gray-400 mt-1">{sub}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
