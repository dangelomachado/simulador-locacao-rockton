"use client";

import { useMemo } from "react";
import { SimParams, SimResult } from "@/lib/engine/types";
import { calcCenarios, calcSensibilidade } from "@/lib/engine/scenarios";
import { fmt, pc, pc2 } from "@/lib/formatters";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface Props { params: SimParams; result: SimResult; }

export function CenariosTab({ params, result }: Props) {
  const cenarios = useMemo(() => calcCenarios(params), [params]);
  const sensibilidade = useMemo(() => calcSensibilidade(params), [params]);
  const tornado = sensibilidade.filter((s) => s.impacto > 0).map((s) => ({
    variavel: s.variavel, menos20: s.paybackMenos - s.paybackBase, mais20: s.paybackMais - s.paybackBase,
  }));

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">Cenarios</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["Cenario","Mens. Media","M. Bruta","M. Liq.","Payback","VPL","TIR"].map(h => (
                <th key={h} className={`p-3 text-[11px] font-semibold text-gray-500 ${h === "Cenario" ? "text-left" : h === "Payback" ? "text-center" : "text-right"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {cenarios.map((c) => (
              <tr key={c.nome} className={`hover:bg-gray-50 transition ${c.nome === "Base" ? "bg-blue-50" : ""}`}>
                <td className="p-3 font-medium text-gray-700">{c.nome}</td>
                <td className="p-3 text-right font-mono text-gray-600">{fmt(c.mensMedia)}</td>
                <td className="p-3 text-right font-mono text-gray-600">{pc(c.margemBruta)}</td>
                <td className="p-3 text-right font-mono text-gray-600">{pc(c.margemLiq)}</td>
                <td className="p-3 text-center font-mono text-gray-600">{c.payback}m</td>
                <td className={`p-3 text-right font-mono font-semibold ${c.vpl >= 0 ? "text-emerald-600" : "text-red-500"}`}>{fmt(c.vpl)}</td>
                <td className="p-3 text-right font-mono text-gray-600">{pc2(c.tirAnual * 100)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {tornado.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-4">Sensibilidade — Payback (+-20%)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={tornado} layout="vertical" margin={{ top: 5, right: 30, left: 100, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis type="category" dataKey="variavel" tick={{ fontSize: 11, fill: '#64748b' }} width={90} />
                <Tooltip formatter={(value) => [`${Number(value).toFixed(1)}m`, "Variacao"]}
                  contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 8 }} itemStyle={{ color: '#2563eb' }} />
                <Bar dataKey="menos20" name="-20%" fill="#3b82f6" />
                <Bar dataKey="mais20" name="+20%" fill="#e2e8f0" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="flex gap-4 mt-2 text-xs text-gray-500 justify-center font-semibold">
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-blue-500 rounded-sm" /> -20%</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 bg-gray-200 rounded-sm" /> +20%</span>
          </div>
        </div>
      )}

      {result.ciclo2 && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4 shadow-sm">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide">2o Ciclo (Recondicionamento)</h3>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { l: "Custo Recond.", v: fmt(result.ciclo2.custoRecond) },
              { l: "Mensalidade", v: fmt(result.ciclo2.mens2) },
              { l: "Mens. Media", v: fmt(result.ciclo2.mensMedia2) },
              { l: "Receita Total", v: fmt(result.ciclo2.recTotal2) },
            ].map(({ l, v }) => (
              <div key={l} className="bg-gray-50 rounded-lg p-3">
                <span className="text-gray-500 block text-[10px] font-semibold">{l}</span>
                <span className="font-bold font-mono text-gray-800">{v}</span>
              </div>
            ))}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-2 text-[11px] font-semibold text-gray-500">Item</th>
                  <th className="text-right p-2 text-[11px] font-semibold text-gray-500">Mensal</th>
                  <th className="text-right p-2 text-[11px] font-semibold text-gray-500">% Receita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {[
                  { l: "Receita (Mens. Media)", v: result.ciclo2.mensMedia2, bold: true },
                  { l: "(-) Custos Operacionais", v: -result.ciclo2.custosOpMes2 },
                  { l: "(-) Custo Capital", v: -result.ciclo2.custoCapMes2 },
                  { l: "(-) Depreciacao", v: -result.ciclo2.deprecMes2 },
                  { l: "= Lucro Pre-Imposto", v: result.ciclo2.lucroPreTax2, bold: true, highlight: true },
                  { l: "(-) Impostos", v: -result.ciclo2.totalImpostos2 },
                  { l: "= Lucro Liquido", v: result.ciclo2.lucroLiqMes2, bold: true, blue: true },
                ].map(({ l, v, bold, highlight, blue }) => (
                  <tr key={l} className={highlight ? "bg-gray-50" : ""}>
                    <td className={`p-2 ${bold ? "font-bold" : ""} ${blue ? "text-blue-700" : "text-gray-600"}`}>{l}</td>
                    <td className={`p-2 text-right font-mono ${bold ? "font-bold" : ""} ${blue ? "text-blue-700" : v < 0 ? "text-red-400" : "text-gray-700"}`}>
                      {fmt(v)}
                    </td>
                    <td className="p-2 text-right font-mono text-gray-400 text-xs">
                      {result.ciclo2!.mensMedia2 > 0 ? pc2((v / result.ciclo2!.mensMedia2) * 100) : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { l: "Margem Bruta", v: pc(result.ciclo2.margemBruta2), ok: result.ciclo2.margemBruta2 >= 30 },
              { l: "Margem Liquida", v: pc(result.ciclo2.margemLiq2), ok: result.ciclo2.margemLiq2 >= 10 },
              { l: "VPL", v: fmt(result.ciclo2.vpl2), ok: result.ciclo2.vpl2 >= 0 },
              { l: "TIR Anual", v: pc2(result.ciclo2.tirAnual2 * 100), ok: true },
              { l: "Payback (c/ Res.)", v: `${result.ciclo2.payback2}m`, ok: true },
              { l: "Payback Op.", v: `${result.ciclo2.paybackOp2}m`, ok: true },
              { l: "Residual (2o)", v: pc(result.ciclo2.residual2), ok: true },
              { l: "Valor Residual", v: fmt(result.ciclo2.valorResidual2), ok: true },
            ].map(({ l, v, ok }) => (
              <div key={l} className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <span className="text-gray-500 block text-[10px] font-semibold">{l}</span>
                <span className={`font-bold font-mono ${ok ? "text-gray-800" : "text-gray-400"}`}>{v}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
