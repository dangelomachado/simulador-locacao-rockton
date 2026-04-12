"use client";

import { useMemo, useState } from "react";
import { useSimStore } from "@/lib/store";
import { calcFull } from "@/lib/engine/calcFull";
import { fmt } from "@/lib/formatters";
import { ControlPanel } from "./ControlPanel";
import { ResumoTab } from "./tabs/ResumoTab";
import { DRETab } from "./tabs/DRETab";
import { ComparativoTab } from "./tabs/ComparativoTab";
import { FluxoTab } from "./tabs/FluxoTab";
import { PrazosTab } from "./tabs/PrazosTab";
import { CenariosTab } from "./tabs/CenariosTab";
import { OtimizadorTab } from "./tabs/OtimizadorTab";
import { FIDCTab } from "./tabs/FIDCTab";
import { ValuationTab } from "./tabs/ValuationTab";

const TABS = [
  { id: "resumo", label: "Resumo" },
  { id: "dre", label: "DRE" },
  { id: "comparativo", label: "Comparativo" },
  { id: "fluxo", label: "Fluxo" },
  { id: "prazos", label: "Prazos" },
  { id: "cenarios", label: "Cenarios" },
  { id: "otimizador", label: "Otimizador" },
  { id: "fidc", label: "FIDC" },
  { id: "valuation", label: "Valuation" },
];

export function SimulatorShell() {
  const params = useSimStore((s) => s.params);
  const cliente = useSimStore((s) => s.cliente);
  const result = useMemo(() => calcFull(params), [params]);
  const [activeTab, setActiveTab] = useState("resumo");

  const mensalidadesPorAno = useMemo(() => {
    const anos = Math.ceil(params.prazo / 12);
    const lista: { ano: number; mesesDe: number; mesesAte: number; mensalidade: number }[] = [];
    let mens = result.mensTotalM1;
    for (let i = 0; i < anos; i++) {
      const mesesDe = i * 12 + 1;
      const mesesAte = Math.min((i + 1) * 12, params.prazo);
      lista.push({ ano: i + 1, mesesDe, mesesAte, mensalidade: mens });
      if (params.reajuste > 0) {
        mens = mens * (1 + params.reajuste / 100);
      }
    }
    return lista;
  }, [result.mensTotalM1, params.prazo, params.reajuste]);

  return (
    <div className="flex flex-col lg:flex-row gap-0 min-h-[calc(100vh-48px)]">
      {/* Painel Esquerdo — sidebar escura */}
      <aside className="w-full lg:w-[380px] lg:min-w-[380px] bg-[#1e293b] lg:sticky lg:top-0 lg:h-[calc(100vh-48px)] lg:overflow-y-auto p-5">
        <ControlPanel result={result} />
      </aside>

      {/* Painel Direito — fundo claro */}
      <section className="flex-1 p-4 lg:p-6 overflow-x-hidden bg-gray-50">
        {/* Cliente badge */}
        {cliente && (
          <div className="mb-4 text-xs text-gray-500">
            Cliente: <span className="text-slate-800 font-semibold">{cliente}</span>
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-1 mb-6 bg-white rounded-xl p-1 border border-gray-200 shadow-sm">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-blue-600 text-white shadow-sm"
                  : "text-gray-500 hover:text-gray-800 hover:bg-gray-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "resumo" && <ResumoTab result={result} params={params} />}
        {activeTab === "dre" && <DRETab result={result} params={params} />}
        {activeTab === "comparativo" && <ComparativoTab result={result} params={params} />}
        {activeTab === "fluxo" && <FluxoTab result={result} />}
        {activeTab === "prazos" && <PrazosTab params={params} />}
        {activeTab === "cenarios" && <CenariosTab params={params} result={result} />}
        {activeTab === "otimizador" && <OtimizadorTab params={params} result={result} />}
        {activeTab === "fidc" && <FIDCTab params={params} result={result} />}
        {activeTab === "valuation" && <ValuationTab params={params} result={result} />}

        {/* Rodape — Mensalidade por Ano */}
        <div className="mt-8 bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">
            Mensalidade por Ano (Reajuste {params.reajuste}% a.a.)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-0">
            {mensalidadesPorAno.map((item) => (
              <div key={item.ano} className={`p-4 border-r border-b border-gray-100 ${item.ano === 1 ? "bg-blue-50" : ""}`}>
                <p className="text-[10px] text-gray-500 font-medium">
                  Ano {item.ano}
                  <span className="text-gray-400 ml-1">(M{item.mesesDe}-{item.mesesAte})</span>
                </p>
                <p className="text-lg font-bold font-mono text-slate-800 mt-1">{fmt(item.mensalidade)}</p>
                {item.ano > 1 && (
                  <p className="text-[10px] text-gray-400 font-mono mt-0.5">
                    +{fmt(item.mensalidade - mensalidadesPorAno[0].mensalidade)} vs Ano 1
                  </p>
                )}
              </div>
            ))}
          </div>
          <div className="p-3 bg-gray-50 border-t border-gray-100 flex flex-wrap gap-4 text-xs text-gray-500 font-medium">
            <span>Ano 1: <span className="text-slate-700 font-mono font-semibold">{fmt(mensalidadesPorAno[0]?.mensalidade ?? 0)}</span></span>
            <span>Ultimo Ano: <span className="text-slate-700 font-mono font-semibold">{fmt(mensalidadesPorAno[mensalidadesPorAno.length - 1]?.mensalidade ?? 0)}</span></span>
            <span>Variacao: <span className="text-blue-600 font-mono font-semibold">
              +{((mensalidadesPorAno[mensalidadesPorAno.length - 1]?.mensalidade / mensalidadesPorAno[0]?.mensalidade - 1) * 100).toFixed(1)}%
            </span></span>
          </div>
        </div>
      </section>
    </div>
  );
}
