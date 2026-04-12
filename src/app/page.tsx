"use client";

import { SimulatorShell } from "@/components/SimulatorShell";

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-50">
      <header className="bg-[#1e293b] text-white px-6 py-3 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold tracking-tight">Rockton</h1>
          <span className="text-[10px] bg-white/10 border border-white/20 rounded-full px-2.5 py-0.5 text-blue-200 font-medium">
            Leasing Simulator
          </span>
        </div>
        <span className="text-xs text-slate-400 font-mono">
          {new Date().toLocaleDateString('pt-BR')}
        </span>
      </header>
      <SimulatorShell />
    </main>
  );
}
