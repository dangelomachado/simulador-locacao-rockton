"use client";

import { useState, useCallback } from "react";
import { SimParams, SimResult } from "@/lib/engine/types";
import { runGA, GAConstraints, GAObjective, GAProgress, DEFAULT_GA_CONFIG } from "@/lib/engine/geneticAlgorithm";
import { useSimStore } from "@/lib/store";
import { fmt, pc, pc2, fK } from "@/lib/formatters";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface Props { params: SimParams; result: SimResult; }

export function OtimizadorTab({ params, result }: Props) {
  const setParams = useSimStore((s) => s.setParams);
  const [constraints, setConstraints] = useState<GAConstraints>({ maxMens: 0, maxPayback: 0, maxUpfront: 0 });
  const [objective, setObjective] = useState<GAObjective>("balance");
  const [running, setRunning] = useState(false);
  const [gaResult, setGaResult] = useState<GAProgress | null>(null);
  const [evolution, setEvolution] = useState<{ gen: number; score: number }[]>([]);

  const handleRun = useCallback(() => {
    setRunning(true); setEvolution([]);
    setTimeout(() => {
      const hist: { gen: number; score: number }[] = [];
      const final = runGA(params, constraints, objective, DEFAULT_GA_CONFIG, (p) => hist.push({ gen: p.generation, score: p.bestScore }));
      setGaResult(final); setEvolution(hist); setRunning(false);
    }, 50);
  }, [params, constraints, objective]);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-4">Algoritmo Genetico</h3>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold text-gray-400 tracking-wide">Restricoes</h4>
            {[{ l: "Mensalidade max (R$)", k: "maxMens" as const }, { l: "Payback max (meses)", k: "maxPayback" as const }, { l: "Upfront max (R$)", k: "maxUpfront" as const }].map(({ l, k }) => (
              <label key={k} className="block text-sm">
                <span className="text-gray-600">{l}</span>
                <input type="number" value={constraints[k] || ""} onChange={(e) => setConstraints({ ...constraints, [k]: Number(e.target.value) || 0 })}
                  className="mt-1 block w-full bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 font-mono font-semibold focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition" placeholder="0 = sem limite" />
              </label>
            ))}
          </div>
          <div className="space-y-3">
            <h4 className="text-[11px] font-semibold text-gray-400 tracking-wide">Objetivo</h4>
            {([
              { value: "balance" as const, label: "Balanceado" },
              { value: "vpl" as const, label: "Maximizar VPL" },
              { value: "margem" as const, label: "Maximizar Margem" },
              { value: "tir" as const, label: "Maximizar TIR" },
            ]).map((o) => (
              <label key={o.value} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer hover:text-blue-600 transition font-medium">
                <input type="radio" name="obj" value={o.value} checked={objective === o.value} onChange={() => setObjective(o.value)} className="accent-blue-500" />
                {o.label}
              </label>
            ))}
            <button onClick={handleRun} disabled={running}
              className="mt-4 w-full bg-blue-600 text-white rounded-lg px-4 py-3 font-bold text-sm hover:bg-blue-700 transition disabled:opacity-30 shadow-sm">
              {running ? "Otimizando..." : "Otimizar"}
            </button>
          </div>
        </div>
      </div>

      {gaResult && (
        <>
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide">Resultado</h3>
              <button onClick={() => { if (gaResult) setParams(gaResult.bestGenes as Partial<SimParams>); }}
                className="bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-bold hover:bg-blue-700 transition shadow-sm">Aplicar</button>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
              {[{ l: "Mensalidade", v: fmt(gaResult.bestResult.mensTotalM1) }, { l: "Margem Liq.", v: pc(gaResult.bestResult.margemLiq) },
                { l: "VPL", v: fK(gaResult.bestResult.vpl) }, { l: "TIR Anual", v: pc2(gaResult.bestResult.tirAnual * 100) },
                { l: "Payback", v: `${gaResult.bestResult.payback}m` }, { l: "Score", v: gaResult.bestScore.toFixed(2) }
              ].map(({ l, v }) => (
                <div key={l} className="bg-gray-50 rounded-lg p-3">
                  <span className="text-gray-500 block text-[11px] font-semibold">{l}</span>
                  <span className="font-bold font-mono text-gray-800">{v}</span>
                </div>
              ))}
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left p-2 text-[11px] font-semibold text-gray-500">Param</th>
                    <th className="text-right p-2 text-[11px] font-semibold text-gray-500">Atual</th>
                    <th className="text-right p-2 text-[11px] font-semibold text-gray-500">Otimizado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {Object.entries(gaResult.bestGenes).map(([key, val]) => {
                    const cur = (params as unknown as Record<string, number>)[key] ?? 0;
                    const changed = Math.abs(cur - val) > 0.01;
                    return (
                      <tr key={key} className={changed ? "bg-blue-50" : ""}>
                        <td className="p-2 text-gray-600 font-medium">{key}</td>
                        <td className="p-2 text-right font-mono text-gray-400">{typeof cur === 'number' ? cur.toFixed(2) : cur}</td>
                        <td className={`p-2 text-right font-mono font-bold ${changed ? "text-blue-700" : "text-gray-400"}`}>{val.toFixed(2)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {evolution.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
              <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-4">Evolucao</h3>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={evolution} margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                    <XAxis dataKey="gen" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
                    <Tooltip formatter={(v) => [Number(v).toFixed(2), "Score"]}
                      contentStyle={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: 8 }} itemStyle={{ color: '#2563eb' }} />
                    <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
