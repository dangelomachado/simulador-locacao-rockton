"use client";

import { SimResult, SimParams } from "@/lib/engine/types";
import { fmt, fK } from "@/lib/formatters";
import { FIN, PV, CUSTO_BASE } from "@/lib/engine/constants";

interface Props { result: SimResult; params: SimParams; }

export function ComparativoTab({ result, params }: Props) {
  const manutAnual = 0.08, seguroAnual = 0.02, selic = 0.1375;
  const revenda = params.residual > 0 ? params.custoTotal * (params.residual / 100) : params.custoTotal * 0.15;
  const custoManutTotal = params.custoTotal * manutAnual * (params.prazo / 12);
  const custoSeguroTotal = params.custoTotal * seguroAnual * (params.prazo / 12);
  const custoOportunidade = params.custoTotal * selic * (params.prazo / 12);
  const tcoCompra = params.custoTotal + custoManutTotal + custoSeguroTotal + custoOportunidade - revenda;
  const finData = FIN.op[params.prazo as keyof typeof FIN.op];
  const tcoFin = finData ? finData.total + FIN.entrada + custoManutTotal + custoSeguroTotal - revenda : 0;
  const tcoLoc = result.recTotal;

  const Item = ({ label, value, dim }: { label: string; value: string; dim?: boolean }) => (
    <div className="flex justify-between text-sm">
      <span className="text-gray-500">{label}</span>
      <span className={`font-mono font-semibold ${dim ? "text-gray-400" : "text-gray-700"}`}>{value}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2 shadow-sm">
          <h3 className="font-semibold text-gray-600 text-sm mb-3">Compra a Vista</h3>
          <Item label="Equipamento" value={fmt(params.custoTotal)} />
          <Item label="Manutencao (8%)" value={fmt(custoManutTotal)} dim />
          <Item label="Seguro (2%)" value={fmt(custoSeguroTotal)} dim />
          <Item label="Custo Oport." value={fmt(custoOportunidade)} dim />
          <Item label="(-) Revenda" value={fmt(-revenda)} dim />
          <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between font-bold text-lg">
            <span className="text-gray-500">TCO:</span><span className="text-gray-800 font-mono">{fK(tcoCompra)}</span>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-2 shadow-sm">
          <h3 className="font-semibold text-gray-600 text-sm mb-3">Financiamento</h3>
          {finData ? (<>
            <Item label="Entrada" value={fmt(FIN.entrada)} />
            <Item label="Parcela" value={`${fmt(finData.parcela)}/m`} dim />
            <Item label="Total Fin." value={fmt(finData.total)} dim />
            <Item label="Manut.+Seg." value={fmt(custoManutTotal + custoSeguroTotal)} dim />
            <Item label="(-) Revenda" value={fmt(-revenda)} dim />
            <div className="border-t border-gray-200 pt-3 mt-3 flex justify-between font-bold text-lg">
              <span className="text-gray-500">TCO:</span><span className="text-gray-800 font-mono">{fK(tcoFin)}</span>
            </div>
          </>) : <p className="text-gray-400 text-sm">N/D para {params.prazo}m</p>}
        </div>

        <div className="bg-white rounded-xl border-2 border-blue-400 p-5 space-y-2 shadow-md">
          <h3 className="font-semibold text-blue-700 text-sm mb-3">Locacao Rockton</h3>
          <Item label="Mensalidade (M1)" value={fmt(result.mensTotalM1)} />
          <Item label="Receita Total" value={fmt(result.recTotal)} dim />
          {result.sinalCliente > 0 && <Item label="Sinal" value={fmt(result.sinalCliente)} dim />}
          {result.taxaAdesao > 0 && <Item label="Adesao" value={fmt(result.taxaAdesao)} dim />}
          <div className="border-t border-blue-200 pt-3 mt-3 flex justify-between font-bold text-lg">
            <span className="text-blue-400">TCO:</span><span className="text-blue-700 font-mono">{fK(tcoLoc)}</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {tcoCompra - tcoLoc > 0 && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center shadow-sm">
            <p className="text-[11px] text-gray-500 font-semibold tracking-wide">Economia vs Compra</p>
            <p className="text-2xl font-bold text-emerald-600 font-mono mt-1">{fK(tcoCompra - tcoLoc)}</p>
          </div>
        )}
        {finData && tcoFin - tcoLoc > 0 && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center shadow-sm">
            <p className="text-[11px] text-gray-500 font-semibold tracking-wide">Economia vs Financiamento</p>
            <p className="text-2xl font-bold text-emerald-600 font-mono mt-1">{fK(tcoFin - tcoLoc)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
