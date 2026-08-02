"use client";

import { CATALOGO, LINHA_LABEL, ZONA_COR, ZONA_LABEL } from "@/lib/planner/catalog";
import { ZONAS } from "@/lib/planner/mix";
import { useProjetoStore } from "@/lib/planner/store";
import { ProjetoResult, Zona } from "@/lib/planner/types";
import { fmt, fK } from "@/lib/formatters";

interface ListaEquipamentosProps {
  projeto: ProjetoResult;
}

export function ListaEquipamentos({ projeto }: ListaEquipamentosProps) {
  const overrides = useProjetoStore((s) => s.overrides);
  const setOverride = useProjetoStore((s) => s.setOverride);
  const limparOverrides = useProjetoStore((s) => s.limparOverrides);
  const temAjustes = Object.keys(overrides).length > 0;

  const noProjeto = new Set(projeto.itens.map((i) => i.equipamento.id));
  // itens vetados para o segmento nao entram nem por inclusao manual
  const disponiveis = CATALOGO.filter(
    (e) =>
      !noProjeto.has(e.id) &&
      !(e.excluirEm ?? []).includes(projeto.input.segmento),
  );

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-100">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide">
            Lista de Equipamentos — {projeto.totalPecas} pecas · {projeto.postosEntregues}{" "}
            postos de treino
          </h3>
          {temAjustes && (
            <button
              onClick={limparOverrides}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-700"
            >
              Voltar a sugestao automatica
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-[10px] uppercase tracking-wide text-gray-400 bg-gray-50">
                <th className="text-left font-semibold px-4 py-2">Equipamento</th>
                <th className="text-left font-semibold px-3 py-2">Linha</th>
                <th className="text-right font-semibold px-3 py-2">Dimensoes (m)</th>
                <th className="text-center font-semibold px-3 py-2">Qtd</th>
                <th className="text-right font-semibold px-3 py-2">Unitario</th>
                <th className="text-right font-semibold px-4 py-2">Total</th>
              </tr>
            </thead>
            <tbody>
              {ZONAS.filter((z) =>
                projeto.itens.some((i) => i.equipamento.zona === z),
              ).map((zona) => (
                <GrupoZona
                  key={zona}
                  zona={zona}
                  projeto={projeto}
                  onQtd={(id, q) => setOverride(id, q)}
                  ajustados={overrides}
                />
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-800 text-white">
                <td className="px-4 py-3 text-xs font-bold" colSpan={3}>
                  Total do projeto
                </td>
                <td className="px-3 py-3 text-center font-mono font-bold text-sm">
                  {projeto.totalPecas}
                </td>
                <td className="px-3 py-3" />
                <td className="px-4 py-3 text-right font-mono font-bold text-sm">
                  {fmt(projeto.totalVenda)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {projeto.cortados.length > 0 && (
          <div className="px-4 py-3 bg-amber-50 border-t border-amber-100">
            <p className="text-[11px] font-semibold text-amber-800 mb-1">
              Removido por falta de espaco
            </p>
            <p className="text-[11px] text-amber-700">
              {projeto.cortados.map((c) => `${c.qtd}x ${c.nome}`).join(" · ")}
            </p>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide px-4 py-3 border-b border-gray-100">
          Adicionar ao projeto
        </h3>
        <div className="p-3 flex flex-wrap gap-2">
          {disponiveis.length === 0 && (
            <p className="text-xs text-gray-400 px-1 py-2">
              Todo o catalogo ja esta contemplado neste projeto.
            </p>
          )}
          {disponiveis.map((e) => (
            <button
              key={e.id}
              onClick={() => setOverride(e.id, 1)}
              className="px-3 py-1.5 rounded-lg border border-gray-200 text-[11px] font-medium text-gray-600 hover:border-blue-400 hover:text-blue-600 transition"
            >
              + {e.nome}
              <span className="text-gray-400 ml-1.5 font-mono">{fK(e.precoTabela * 0.6)}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

function GrupoZona({
  zona,
  projeto,
  onQtd,
  ajustados,
}: {
  zona: Zona;
  projeto: ProjetoResult;
  onQtd: (id: string, qtd: number) => void;
  ajustados: Record<string, number>;
}) {
  const itens = projeto.itens.filter((i) => i.equipamento.zona === zona);
  const subtotal = itens.reduce((acc, i) => acc + i.precoVenda, 0);

  return (
    <>
      <tr>
        <td colSpan={6} className="px-4 pt-4 pb-1.5">
          <span className="flex items-center gap-2 text-[11px] font-bold text-gray-700">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: ZONA_COR[zona] }} />
            {ZONA_LABEL[zona].toUpperCase()}
            <span className="font-mono font-medium text-gray-400">{fK(subtotal)}</span>
          </span>
        </td>
      </tr>
      {itens.map((item) => {
        const e = item.equipamento;
        const ajustado = ajustados[e.id] !== undefined;
        return (
          <tr key={e.id} className="border-t border-gray-100 hover:bg-gray-50">
            <td className="px-4 py-2">
              <span className="font-medium text-slate-800 text-[13px]">{e.nome}</span>
              {ajustado && (
                <span className="ml-2 text-[9px] uppercase tracking-wide text-blue-600 font-bold">
                  ajustado
                </span>
              )}
              <p className="text-[10px] text-gray-400">
                {item.postos} posto{item.postos === 1 ? "" : "s"} ·{" "}
                {item.areaOcupada.toFixed(1)} m2 com circulacao
              </p>
            </td>
            <td className="px-3 py-2 text-[11px] text-gray-500">{LINHA_LABEL[e.linha]}</td>
            <td className="px-3 py-2 text-right font-mono text-[11px] text-gray-500">
              {e.largura.toFixed(2)} x {e.profundidade.toFixed(2)} x {e.altura.toFixed(2)}
            </td>
            <td className="px-3 py-2">
              <div className="flex items-center justify-center gap-1">
                <StepBtn label="-" onClick={() => onQtd(e.id, item.qtd - 1)} />
                <span className="w-7 text-center font-mono font-bold text-slate-800 text-[13px]">
                  {item.qtd}
                </span>
                <StepBtn label="+" onClick={() => onQtd(e.id, item.qtd + 1)} />
              </div>
            </td>
            <td className="px-3 py-2 text-right font-mono text-[11px] text-gray-500">
              {fmt(item.precoVenda / item.qtd)}
            </td>
            <td className="px-4 py-2 text-right font-mono font-semibold text-[13px] text-slate-800">
              {fmt(item.precoVenda)}
            </td>
          </tr>
        );
      })}
    </>
  );
}

function StepBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-6 h-6 rounded-md border border-gray-200 text-gray-500 hover:border-blue-400 hover:text-blue-600 font-bold text-sm leading-none transition"
    >
      {label}
    </button>
  );
}
