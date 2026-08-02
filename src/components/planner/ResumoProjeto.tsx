"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";
import { KPICard } from "@/components/KPICard";
import { calcFull } from "@/lib/engine/calcFull";
import { fmt, fInt, fK, pc } from "@/lib/formatters";
import { LINHA_LABEL, ZONA_COR, ZONA_LABEL } from "@/lib/planner/catalog";
import { SEGMENTOS } from "@/lib/planner/demand";
import { NIVEL_LABEL, PERFIL_LABEL } from "@/lib/planner/mix";
import { ProjetoResult } from "@/lib/planner/types";
import { useSimStore } from "@/lib/store";

interface ResumoProjetoProps {
  projeto: ProjetoResult;
}

export function ResumoProjeto({ projeto }: ResumoProjetoProps) {
  const router = useRouter();
  const params = useSimStore((s) => s.params);
  const setParams = useSimStore((s) => s.setParams);
  const setCliente = useSimStore((s) => s.setCliente);
  const { demanda, input, layout } = projeto;

  // previa financeira: mesma engine da proposta, com o custo deste projeto
  const previa = useMemo(
    () => calcFull({ ...params, custoTotal: projeto.totalCusto }),
    [params, projeto.totalCusto],
  );

  function abrirNoSimulador() {
    setParams({ custoTotal: Math.round(projeto.totalCusto) });
    if (input.cliente) setCliente(input.cliente);
    router.push("/");
  }

  const restricaoTexto =
    demanda.restricao === "area"
      ? "Area limita o projeto"
      : demanda.restricao === "demanda"
        ? "Demanda limita o projeto"
        : "Area e demanda equilibradas";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Postos de treino"
          value={fInt(projeto.postosEntregues)}
          sub={`demanda pede ${fInt(demanda.postosDemanda)}`}
          positive={projeto.postosEntregues >= demanda.postosDemanda}
        />
        <KPICard
          label="Equipamentos"
          value={fInt(projeto.totalPecas)}
          sub={`${projeto.porZona.length} zonas de treino`}
        />
        <KPICard
          label="Investimento (venda)"
          value={fK(projeto.totalVenda)}
          sub={`tabela ${fK(projeto.totalTabela)}`}
        />
        <KPICard
          label="Ocupacao da area util"
          value={pc(layout.ocupacaoPct)}
          sub={`${layout.areaEquipamentos.toFixed(0)} m2 de equipamento`}
          positive={layout.ocupacaoPct <= 85}
        />
      </div>

      {projeto.alertas.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide px-4 py-3 border-b border-gray-100">
            Analise tecnica
          </h3>
          <ul className="divide-y divide-gray-100">
            {projeto.alertas.map((a, i) => (
              <li key={i} className="px-4 py-2.5 text-[12px] text-gray-600 flex gap-2.5">
                <span className="text-amber-500 font-bold">!</span>
                <span>{a}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide px-4 py-3 border-b border-gray-100">
            Dimensionamento
          </h3>
          <dl className="divide-y divide-gray-100">
            <Linha rotulo="Segmento" valor={SEGMENTOS[input.segmento].label} />
            <Linha
              rotulo={demanda.rotuloUnidade}
              valor={fInt(input.unidades)}
            />
            <Linha rotulo="Usuarios ativos estimados" valor={fInt(demanda.usuariosAtivos)} />
            <Linha rotulo="Treinos por dia" valor={fInt(demanda.usuariosDia)} />
            <Linha rotulo="Pico simultaneo" valor={fInt(demanda.picoSimultaneo)} />
            <Linha rotulo="Postos pela demanda" valor={fInt(demanda.postosDemanda)} />
            <Linha rotulo="Postos que a area comporta" valor={fInt(demanda.postosArea)} />
            <Linha rotulo="Restricao" valor={restricaoTexto} destaque />
            <Linha rotulo="Perfil de treino" valor={PERFIL_LABEL[input.perfil]} />
            <Linha rotulo="Nivel" valor={NIVEL_LABEL[input.nivel]} />
            <Linha
              rotulo="Area bruta / treino / apoio"
              valor={`${demanda.areaBruta.toFixed(0)} / ${demanda.areaTreino.toFixed(0)} / ${demanda.areaApoio.toFixed(0)} m2`}
            />
            <Linha
              rotulo="Profundidade livre restante"
              valor={`${Math.max(0, layout.sobraComprimento).toFixed(1)} m`}
            />
          </dl>
        </div>

        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide px-4 py-3 border-b border-gray-100">
              Investimento por linha
            </h3>
            <dl className="divide-y divide-gray-100">
              {projeto.porLinha.map((l) => (
                <Linha
                  key={l.linha}
                  rotulo={`${LINHA_LABEL[l.linha]} (${l.qtd})`}
                  valor={fmt(l.venda)}
                />
              ))}
              <Linha rotulo="Total" valor={fmt(projeto.totalVenda)} destaque />
            </dl>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide px-4 py-3 border-b border-gray-100">
              Postos por zona
            </h3>
            <div className="p-4 space-y-2.5">
              {projeto.porZona.map((z) => {
                const pct = projeto.postosEntregues
                  ? (z.postos / projeto.postosEntregues) * 100
                  : 0;
                return (
                  <div key={z.zona}>
                    <div className="flex justify-between text-[11px] mb-1">
                      <span className="text-gray-600 font-medium">{ZONA_LABEL[z.zona]}</span>
                      <span className="font-mono text-gray-500">
                        {z.postos} postos · {z.qtd} pecas
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${pct}%`, backgroundColor: ZONA_COR[z.zona] }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#1e293b] rounded-xl p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-white font-bold text-sm">Previa da locacao</h3>
            <p className="text-[11px] text-slate-400 mt-1 max-w-md">
              Estimativa com o custo deste projeto ({fmt(projeto.totalCusto)}) e os parametros
              atuais do simulador: prazo de {params.prazo} meses, fator {params.fator}%,
              residual {params.residual}%.
            </p>
          </div>
          <button
            onClick={abrirNoSimulador}
            className="px-4 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition whitespace-nowrap"
          >
            Abrir no simulador financeiro
          </button>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          <MiniKPI rotulo="Mensalidade mes 1" valor={fmt(previa.mensTotalM1)} />
          <MiniKPI rotulo="Receita total" valor={fK(previa.recTotal)} />
          <MiniKPI rotulo="Margem liquida" valor={pc(previa.margemLiq)} />
          <MiniKPI rotulo="Payback" valor={`${previa.payback.toFixed(1)} meses`} />
        </div>
      </div>
    </div>
  );
}

function Linha({
  rotulo,
  valor,
  destaque,
}: {
  rotulo: string;
  valor: string;
  destaque?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 px-4 py-2">
      <dt className="text-[12px] text-gray-500">{rotulo}</dt>
      <dd
        className={`text-[12px] font-mono text-right ${
          destaque ? "font-bold text-blue-600" : "font-semibold text-slate-800"
        }`}
      >
        {valor}
      </dd>
    </div>
  );
}

function MiniKPI({ rotulo, valor }: { rotulo: string; valor: string }) {
  return (
    <div className="bg-slate-700/50 rounded-lg px-3 py-2.5">
      <p className="text-[10px] text-slate-400">{rotulo}</p>
      <p className="text-sm font-bold font-mono text-white mt-0.5">{valor}</p>
    </div>
  );
}
