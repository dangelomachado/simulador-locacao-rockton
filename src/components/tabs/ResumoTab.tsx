"use client";

import { SimResult, SimParams } from "@/lib/engine/types";
import { KPICard } from "../KPICard";
import { fmt, fK, pc, pc2 } from "@/lib/formatters";

interface Props { result: SimResult; params: SimParams; }

export function ResumoTab({ result, params }: Props) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Mensalidade (M1)" value={fmt(result.mensTotalM1)} sub={`Media: ${fmt(result.mensMedia)}`} />
        <KPICard label="Receita Total" value={fK(result.recTotal)} sub={`${params.prazo} meses`} />
        <KPICard label="Equiv. s/ PV" value={pc(result.equivPV)} positive={result.equivPV >= 100} />
        <KPICard label="Margem Bruta" value={pc(result.margemBruta)} positive={result.margemBruta >= 30} />
        <KPICard label="Margem Liquida" value={pc(result.margemLiq)} positive={result.margemLiq >= 10} />
        <KPICard label="Payback" value={`${result.payback}m`} sub={`Op: ${result.paybackOp}m (s/ residual)`} positive={result.payback <= params.prazo} />
        <KPICard label="VPL" value={fK(result.vpl)} positive={result.vpl >= 0} />
        <KPICard label="TIR Anual" value={pc2(result.tirAnual * 100)} />
      </div>

      {result.margemBruta >= 40 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-sm text-emerald-700 font-medium flex items-center gap-2">
          <span>+</span> Margem bruta acima de 40%
        </div>
      )}
      {result.vpl < 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-sm text-amber-700 font-medium flex items-center gap-2">
          <span>!</span> VPL negativo — ajustar fator, prazo ou custo capital.
        </div>
      )}
      {result.payback > params.prazo && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-700 font-medium flex items-center gap-2">
          <span>!</span> Payback excede o prazo do contrato.
        </div>
      )}

      {/* Tabela */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">Detalhamento por Linha</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-3 text-[11px] font-semibold text-gray-500">Linha</th>
                <th className="text-center p-3 text-[11px] font-semibold text-gray-500">Qtd</th>
                <th className="text-right p-3 text-[11px] font-semibold text-gray-500">Custo</th>
                <th className="text-right p-3 text-[11px] font-semibold text-gray-500">PV</th>
                <th className="text-center p-3 text-[11px] font-semibold text-gray-500">Fator</th>
                <th className="text-right p-3 text-[11px] font-semibold text-gray-500">Mensalidade</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {result.linhaCalc.map((l) => (
                <tr key={l.nome} className="hover:bg-gray-50 transition">
                  <td className="p-3 font-medium text-gray-800">{l.nome}</td>
                  <td className="p-3 text-center text-gray-500 font-mono">{l.qtd}</td>
                  <td className="p-3 text-right font-mono text-gray-500">{fmt(l.custo)}</td>
                  <td className="p-3 text-right font-mono text-gray-500">{fmt(l.pv)}</td>
                  <td className="p-3 text-center text-gray-500 font-mono">{pc(l.fatorUsado)}</td>
                  <td className="p-3 text-right font-mono font-semibold text-slate-800">{fmt(l.mensalidade)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-blue-50">
              <tr className="font-bold">
                <td className="p-3 text-blue-700">TOTAL</td>
                <td className="p-3 text-center text-gray-700 font-mono">{result.linhaCalc.reduce((s, l) => s + l.qtd, 0)}</td>
                <td className="p-3 text-right font-mono text-gray-700">{fmt(result.linhaCalc.reduce((s, l) => s + l.custo, 0))}</td>
                <td className="p-3 text-right font-mono text-gray-700">{fmt(result.linhaCalc.reduce((s, l) => s + l.pv, 0))}</td>
                <td className="p-3 text-center">—</td>
                <td className="p-3 text-right font-mono text-blue-700">{fmt(result.mensTotalM1)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* Upfront */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3">Entradas Upfront</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
          <div><span className="text-gray-400 text-xs block">Sinal</span><span className="font-mono font-semibold text-gray-700">{fmt(result.sinalCliente)}</span></div>
          <div><span className="text-gray-400 text-xs block">Adesao</span><span className="font-mono font-semibold text-gray-700">{fmt(result.taxaAdesao)}</span></div>
          {result.recVendaAcess > 0 && <div><span className="text-gray-400 text-xs block">Venda Acess.</span><span className="font-mono font-semibold text-gray-700">{fmt(result.recVendaAcess)}</span></div>}
          <div><span className="text-gray-400 text-xs block">Caixa Dia 0</span><span className="font-mono font-bold text-blue-600">{fmt(result.caixaDia0)}</span></div>
        </div>
      </div>
    </div>
  );
}
