"use client";

import { SimResult } from "@/lib/engine/types";
import { fmt } from "@/lib/formatters";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine, CartesianGrid } from "recharts";

interface Props { result: SimResult; }

export function FluxoTab({ result }: Props) {
  const chartData = result.fluxos.map((f) => ({
    mes: `M${f.mes}`,
    positivo: f.acumulado >= 0 ? Math.round(f.acumulado) : 0,
    negativo: f.acumulado < 0 ? Math.round(f.acumulado) : 0,
  }));
  const resumo = result.fluxos.filter((f) => f.mes === 0 || f.mes % 3 === 0 || f.mes === result.fluxos.length - 1);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-4">Fluxo de Caixa Acumulado</h3>
        <div className="h-[350px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="mes" tick={{ fontSize: 11, fill: '#94a3b8' }} interval={Math.max(0, Math.floor(chartData.length / 12) - 1)} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={(v: number) => `${(v / 1000).toFixed(0)}K`} />
              <Tooltip formatter={(value) => [fmt(Number(value)), "Acumulado"]} labelFormatter={(label) => `Mes ${String(label).replace("M", "")}`}
                contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }} labelStyle={{ color: '#475569' }} itemStyle={{ color: '#2563eb' }} />
              <ReferenceLine y={0} stroke="#cbd5e1" strokeDasharray="3 3" />
              <Bar dataKey="positivo" fill="#3b82f6" radius={[2, 2, 0, 0]} />
              <Bar dataKey="negativo" fill="#e2e8f0" radius={[2, 2, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">Trimestral</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              {["Mes","Receita","Custos","Fluxo","Acumulado"].map(h => (
                <th key={h} className={`p-3 text-[11px] font-semibold text-gray-500 ${h === "Mes" ? "text-left" : "text-right"}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {resumo.map((f) => (
              <tr key={f.mes} className="hover:bg-gray-50 transition">
                <td className="p-3 font-medium text-gray-700">{f.mes === 0 ? "Inicio" : `Mes ${f.mes}`}</td>
                <td className="p-3 text-right font-mono text-gray-500">{fmt(f.receita)}</td>
                <td className="p-3 text-right font-mono text-gray-400">{fmt(f.custos)}</td>
                <td className="p-3 text-right font-mono text-gray-600">{fmt(f.fluxo)}</td>
                <td className={`p-3 text-right font-mono font-semibold ${f.acumulado >= 0 ? "text-blue-600" : "text-red-500"}`}>
                  {fmt(f.acumulado)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-center shadow-sm">
          <p className="text-[11px] text-gray-500 font-semibold tracking-wide">Payback (c/ Residual)</p>
          <p className="text-3xl font-bold text-blue-700 font-mono mt-1">{result.payback} meses</p>
          <p className="text-[10px] text-gray-500 mt-1">Considera venda do equipamento no final</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl p-4 text-center shadow-sm">
          <p className="text-[11px] text-gray-500 font-semibold tracking-wide">Payback Operacional</p>
          <p className="text-3xl font-bold text-gray-700 font-mono mt-1">{result.paybackOp} meses</p>
          <p className="text-[10px] text-gray-500 mt-1">Retorno puramente das mensalidades</p>
        </div>
      </div>
    </div>
  );
}
