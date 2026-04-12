"use client";

import { SimResult, SimParams } from "@/lib/engine/types";
import { fmt, pc, pc2 } from "@/lib/formatters";

interface Props { result: SimResult; params: SimParams; }

function DRERow({ label, mensal, receita, bold, indent, highlight }: {
  label: string; mensal: number; receita: number;
  bold?: boolean; indent?: boolean; highlight?: "positive" | "negative";
}) {
  const cls = highlight === "positive" ? "text-blue-700" : highlight === "negative" ? "text-red-500" : "text-gray-700";
  return (
    <tr className={`border-b border-gray-100 hover:bg-gray-50 transition ${bold ? "font-bold" : ""} ${cls}`}>
      <td className={`p-2.5 text-sm ${indent ? "pl-8" : ""}`}>{label}</td>
      <td className="p-2.5 text-sm text-right font-mono">{fmt(mensal)}</td>
      <td className="p-2.5 text-sm text-right font-mono text-gray-400">{receita > 0 ? pc(receita) : "—"}</td>
      <td className="p-2.5 text-sm text-right font-mono">{fmt(mensal * 12)}</td>
    </tr>
  );
}

export function DRETab({ result, params }: Props) {
  const r = result;
  const rec = r.mensMedia;
  const pctOf = (v: number) => (rec > 0 ? (v / rec) * 100 : 0);
  const ebitda = rec - r.custosOpMes;

  const lucroTotalContrato = r.lucroLiqMes * params.prazo;
  const residualVenda = r.valorResidualMercado;
  const impostoGanhoResidual = r.ganhoResidual > 0 ? r.ganhoResidual * 0.34 : 0;
  const residualLiquido = residualVenda - impostoGanhoResidual;
  const resultadoTotalComResidual = lucroTotalContrato + residualLiquido;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">DRE — Mensal Medio</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="text-left p-2.5 text-[11px] font-semibold text-gray-500">Item</th>
                <th className="text-right p-2.5 text-[11px] font-semibold text-gray-500">Mensal</th>
                <th className="text-right p-2.5 text-[11px] font-semibold text-gray-500">% Rec</th>
                <th className="text-right p-2.5 text-[11px] font-semibold text-gray-500">Anual</th>
              </tr>
            </thead>
            <tbody>
              <DRERow label="Receita Mensal" mensal={rec} receita={100} bold highlight="positive" />
              <DRERow label="(-) Manutencao" mensal={-r.cManut} receita={pctOf(r.cManut)} indent />
              <DRERow label="(-) Seguro" mensal={-r.cSeguro} receita={pctOf(r.cSeguro)} indent />
              <DRERow label="(-) Overhead" mensal={-r.cOverhead} receita={pctOf(r.cOverhead)} indent />
              <DRERow label="(-) Logistica" mensal={-r.cLog} receita={pctOf(r.cLog)} indent />
              <DRERow label="(-) Inadimplencia" mensal={-r.cInad} receita={pctOf(r.cInad)} indent />
              <DRERow label="= EBITDA" mensal={ebitda} receita={pctOf(ebitda)} bold />
              <DRERow label="(-) Custo Capital" mensal={-r.custoCapMes} receita={pctOf(r.custoCapMes)} indent />
              <DRERow label="(-) Depreciacao" mensal={-r.depreciacaoMes} receita={pctOf(r.depreciacaoMes)} indent />
              <DRERow label="= EBT" mensal={r.lucroPreTax} receita={pctOf(r.lucroPreTax)} bold />

              <tr className="bg-gray-50"><td colSpan={4} className="p-2 text-[11px] font-semibold text-gray-500">Impostos Indiretos</td></tr>
              <DRERow label="PIS (deb - cred)" mensal={-r.tPIS} receita={pctOf(r.tPIS)} indent />
              <DRERow label="COFINS (deb - cred)" mensal={-r.tCOFINS} receita={pctOf(r.tCOFINS)} indent />
              <DRERow label="ISS" mensal={-r.tISS} receita={pctOf(r.tISS)} indent />

              <tr className="bg-gray-50"><td colSpan={4} className="p-2 text-[11px] font-semibold text-gray-500">Impostos Diretos</td></tr>
              <DRERow label="IRPJ" mensal={-r.tIRPJ} receita={pctOf(r.tIRPJ)} indent />
              <DRERow label="IRPJ Adicional (> R$20k)" mensal={-r.tIRPJAd} receita={pctOf(r.tIRPJAd)} indent />
              <DRERow label="CSLL" mensal={-r.tCSLL} receita={pctOf(r.tCSLL)} indent />

              <DRERow label="= Total Impostos" mensal={-r.totalImpostos} receita={pctOf(r.totalImpostos)} bold highlight="negative" />
              <DRERow label="= LUCRO LIQUIDO" mensal={r.lucroLiqMes} receita={r.margemLiq} bold highlight={r.lucroLiqMes >= 0 ? "positive" : "negative"} />
            </tbody>
          </table>
        </div>
      </div>

      {/* Depreciacao & Residual */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3">Depreciacao & Residual</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div><span className="text-gray-400 text-xs block">Deprec. Acum.</span><span className="font-mono font-semibold text-gray-700">{fmt(r.deprecAcumFim)}</span></div>
          <div><span className="text-gray-400 text-xs block">Val. Contabil</span><span className="font-mono font-semibold text-gray-700">{fmt(r.valorContabilFim)}</span></div>
          <div><span className="text-gray-400 text-xs block">Residual Mercado</span><span className="font-mono font-semibold text-gray-700">{fmt(r.valorResidualMercado)}</span></div>
          <div><span className="text-gray-400 text-xs block">Ganho Residual</span><span className="font-mono font-bold text-blue-600">{fmt(r.ganhoResidual)}</span></div>
        </div>
      </div>

      {/* DRE do Residual */}
      {params.residual > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide p-4 border-b border-gray-100">
            DRE do Residual — Venda do Equipamento (Mes {params.prazo})
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-2.5 text-[11px] font-semibold text-gray-500">Item</th>
                  <th className="text-right p-2.5 text-[11px] font-semibold text-gray-500">Valor</th>
                  <th className="text-right p-2.5 text-[11px] font-semibold text-gray-500">Obs</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-gray-100 font-bold text-blue-700">
                  <td className="p-2.5 text-sm">Valor de Venda ({pc(params.residual)} do custo)</td>
                  <td className="p-2.5 text-sm text-right font-mono">{fmt(residualVenda)}</td>
                  <td className="p-2.5 text-sm text-right text-gray-400 text-xs">Preco de mercado</td>
                </tr>
                <tr className="border-b border-gray-100 text-gray-700">
                  <td className="p-2.5 text-sm">(-) Valor Contabil (custo - deprec. acum.)</td>
                  <td className="p-2.5 text-sm text-right font-mono">{fmt(-Math.max(0, r.valorContabilFim))}</td>
                  <td className="p-2.5 text-sm text-right text-gray-400 text-xs">{params.prazo}m de {fmt(r.depreciacaoMes)}/m</td>
                </tr>
                <tr className="border-b border-gray-100 font-bold text-gray-700">
                  <td className="p-2.5 text-sm">= Ganho de Capital</td>
                  <td className="p-2.5 text-sm text-right font-mono">{fmt(r.ganhoResidual)}</td>
                  <td className="p-2.5 text-sm text-right text-gray-400 text-xs">{r.ganhoResidual > 0 ? "Tributavel" : "Prejuizo"}</td>
                </tr>
                {r.ganhoResidual > 0 && (
                  <tr className="border-b border-gray-100 text-red-500">
                    <td className="p-2.5 text-sm pl-8">(-) IRPJ + CSLL (34%)</td>
                    <td className="p-2.5 text-sm text-right font-mono">{fmt(-impostoGanhoResidual)}</td>
                    <td className="p-2.5 text-sm text-right text-gray-400 text-xs">Sobre ganho de capital</td>
                  </tr>
                )}
                <tr className="border-b border-gray-100 font-bold text-blue-700 bg-blue-50">
                  <td className="p-2.5 text-sm">= Resultado Liquido do Residual</td>
                  <td className="p-2.5 text-sm text-right font-mono">{fmt(residualLiquido)}</td>
                  <td className="p-2.5 text-sm text-right text-gray-400 text-xs">Caixa real na venda</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-gray-100">
            <h4 className="text-[11px] font-semibold text-gray-500 tracking-wide mb-3">Resultado Total do Contrato</h4>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <span className="text-gray-500 block text-[10px] font-semibold">Lucro Operacional</span>
                <span className="font-bold font-mono text-gray-700">{fmt(lucroTotalContrato)}</span>
                <span className="text-[10px] text-gray-400 block mt-0.5">{params.prazo}m x {fmt(r.lucroLiqMes)}</span>
              </div>
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <span className="text-gray-500 block text-[10px] font-semibold">Residual Liquido</span>
                <span className="font-bold font-mono text-gray-700">{fmt(residualLiquido)}</span>
                <span className="text-[10px] text-gray-400 block mt-0.5">Venda no mes {params.prazo}</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <span className="text-gray-500 block text-[10px] font-semibold">Resultado Total</span>
                <span className="font-bold font-mono text-blue-700">{fmt(resultadoTotalComResidual)}</span>
                <span className="text-[10px] text-gray-400 block mt-0.5">Operacional + Residual</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <span className="text-gray-500 block text-[10px] font-semibold">ROI Total</span>
                <span className="font-bold font-mono text-blue-700">
                  {r.custoLocado > 0 ? pc2((resultadoTotalComResidual / r.custoLocado) * 100) : "—"}
                </span>
                <span className="text-[10px] text-gray-400 block mt-0.5">Sobre custo do equipamento</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {(r.debitoPIS > 0 || r.debitoCOFINS > 0) && (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm">
          <h4 className="font-semibold text-gray-600 text-xs mb-2">PIS/COFINS — Nao-Cumulativo</h4>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 font-mono text-xs text-gray-500">
            <div>PIS: Deb {fmt(r.debitoPIS)} | Cred {fmt(r.creditoPISmes)} | Liq {fmt(r.tPIS)}</div>
            <div>COFINS: Deb {fmt(r.debitoCOFINS)} | Cred {fmt(r.creditoCOFINSmes)} | Liq {fmt(r.tCOFINS)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
