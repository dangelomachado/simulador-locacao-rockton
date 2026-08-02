"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { gerarProjeto } from "@/lib/planner/generate";
import { useProjetoStore } from "@/lib/planner/store";
import { useSimStore } from "@/lib/store";
import { ListaEquipamentos } from "./ListaEquipamentos";
import { Plan2D } from "./Plan2D";
import { ProjetoForm } from "./ProjetoForm";
import { ResumoProjeto } from "./ResumoProjeto";

// three.js so roda no cliente: o app e exportado estaticamente
const Scene3D = dynamic(() => import("./Scene3D").then((m) => m.Scene3D), {
  ssr: false,
  loading: () => (
    <div className="h-[62vh] min-h-[420px] rounded-xl border border-gray-200 bg-white flex items-center justify-center">
      <p className="text-xs text-gray-400">Montando o projeto 3D...</p>
    </div>
  ),
});

const TABS = [
  { id: "3d", label: "Projeto 3D" },
  { id: "planta", label: "Planta 2D" },
  { id: "lista", label: "Equipamentos" },
  { id: "resumo", label: "Resumo" },
];

export function PlannerShell() {
  const input = useProjetoStore((s) => s.input);
  const overrides = useProjetoStore((s) => s.overrides);
  const carregarProjeto = useProjetoStore((s) => s.loadFromStorage);
  const carregarSim = useSimStore((s) => s.loadFromStorage);
  const [activeTab, setActiveTab] = useState("3d");

  useEffect(() => {
    carregarProjeto();
    carregarSim();
  }, [carregarProjeto, carregarSim]);

  const projeto = useMemo(() => gerarProjeto(input, overrides), [input, overrides]);

  return (
    <div className="flex flex-col lg:flex-row gap-0 min-h-[calc(100vh-48px)]">
      <aside className="w-full lg:w-[380px] lg:min-w-[380px] bg-[#1e293b] lg:sticky lg:top-0 lg:h-[calc(100vh-48px)] lg:overflow-y-auto p-5">
        <ProjetoForm projeto={projeto} />
      </aside>

      <section className="flex-1 p-4 lg:p-6 overflow-x-hidden bg-gray-50">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="text-xs text-gray-500">
            {input.cliente ? (
              <>
                Cliente: <span className="text-slate-800 font-semibold">{input.cliente}</span>
              </>
            ) : (
              "Projeto sem cliente definido"
            )}
          </div>
          <div className="text-[11px] text-gray-500 font-mono">
            {projeto.totalPecas} pecas · {projeto.postosEntregues} postos ·{" "}
            {projeto.demanda.areaBruta.toFixed(0)} m2
          </div>
        </div>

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

        {activeTab === "3d" && <Scene3D projeto={projeto} />}
        {activeTab === "planta" && <Plan2D projeto={projeto} />}
        {activeTab === "lista" && <ListaEquipamentos projeto={projeto} />}
        {activeTab === "resumo" && <ResumoProjeto projeto={projeto} />}
      </section>
    </div>
  );
}
