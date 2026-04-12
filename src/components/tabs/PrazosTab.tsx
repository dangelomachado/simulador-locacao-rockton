"use client";

import { useMemo } from "react";
import { SimParams } from "@/lib/engine/types";
import { calcFull } from "@/lib/engine/calcFull";
import { FIN, PRAZOS_DISPONIVEIS } from "@/lib/engine/constants";
import { fmt, pc } from "@/lib/formatters";

interface Props { params: SimParams; }

export function PrazosTab({ params }: Props) {
  const comp = useMemo(() => PRAZOS_DISPONIVEIS.map((prazo) => {
    const r = calcFull({ ...params, prazo });
    const fin = FIN.op[prazo as keyof typeof FIN.op];
    return { prazo, mens: r.mensTotalM1, fin: fin?.parcela || 0, diff: fin ? ((r.mensTotalM1 - fin.parcela) / fin.parcela) * 100 : 0,
      payback: r.payback, ml: r.margemLiq, vpl: r.vpl, sel: prazo === params.prazo };
  }), [params]);

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
      <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">Comparativo por Prazo</h3>
      <table className="w-full text-sm">
        <thead className="bg-gray-50">
          <tr>
            {["Prazo","Locacao","Financ.","Dif.","Payback","Margem Liq.","VPL"].map(h => (
              <th key={h} className={`p-3 text-[11px] font-semibold text-gray-500 ${h === "Prazo" || h === "Payback" ? "text-center" : "text-right"}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {comp.map((r) => (
            <tr key={r.prazo} className={`hover:bg-gray-50 transition ${r.sel ? "bg-blue-50" : ""}`}>
              <td className="p-3 text-center font-medium text-gray-700">
                {r.prazo}m{r.sel && <span className="ml-1.5 text-[10px] bg-blue-600 text-white px-1.5 py-0.5 rounded font-bold">ATUAL</span>}
              </td>
              <td className="p-3 text-right font-mono font-semibold text-gray-800">{fmt(r.mens)}</td>
              <td className="p-3 text-right font-mono text-gray-400">{r.fin > 0 ? fmt(r.fin) : "—"}</td>
              <td className={`p-3 text-right font-mono font-semibold ${r.diff < 0 ? "text-emerald-600" : "text-gray-400"}`}>
                {r.fin > 0 ? `${r.diff > 0 ? "+" : ""}${r.diff.toFixed(1)}%` : "—"}
              </td>
              <td className="p-3 text-center font-mono text-gray-600">{r.payback}m</td>
              <td className={`p-3 text-right font-mono font-semibold ${r.ml >= 10 ? "text-blue-600" : "text-gray-400"}`}>{pc(r.ml)}</td>
              <td className={`p-3 text-right font-mono font-semibold ${r.vpl >= 0 ? "text-emerald-600" : "text-red-500"}`}>{fmt(r.vpl)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
