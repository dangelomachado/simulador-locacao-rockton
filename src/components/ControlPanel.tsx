"use client";

import { useEffect, useState } from "react";
import { useSimStore } from "@/lib/store";
import { PRAZOS_DISPONIVEIS } from "@/lib/engine/constants";
import { SliderField } from "./SliderField";
import { fmt } from "@/lib/formatters";
import { SimResult } from "@/lib/engine/types";

interface ControlPanelProps {
  result: SimResult;
}

export function ControlPanel({ result }: ControlPanelProps) {
  const params = useSimStore((s) => s.params);
  const cliente = useSimStore((s) => s.cliente);
  const qtdAcademias = useSimStore((s) => s.qtdAcademias);
  const propostas = useSimStore((s) => s.propostas);
  const setParam = useSimStore((s) => s.setParam);
  const setCliente = useSimStore((s) => s.setCliente);
  const setQtdAcademias = useSimStore((s) => s.setQtdAcademias);
  const reset = useSimStore((s) => s.reset);
  const salvarProposta = useSimStore((s) => s.salvarProposta);
  const carregarProposta = useSimStore((s) => s.carregarProposta);
  const excluirProposta = useSimStore((s) => s.excluirProposta);
  const loadFromStorage = useSimStore((s) => s.loadFromStorage);

  const [openAdvanced, setOpenAdvanced] = useState(false);
  const [openPropostas, setOpenPropostas] = useState(false);
  const [nomeProposta, setNomeProposta] = useState("");

  useEffect(() => { loadFromStorage(); }, [loadFromStorage]);

  const handleSalvar = () => {
    const nome = nomeProposta.trim() || `Proposta ${cliente || 'S/N'} - ${new Date().toLocaleDateString('pt-BR')}`;
    salvarProposta(nome);
    setNomeProposta("");
  };

  return (
    <div className="space-y-5">
      {/* CLIENTE */}
      <div className="space-y-2">
        <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Cliente</h3>
        <input
          type="text"
          value={cliente}
          onChange={(e) => setCliente(e.target.value)}
          placeholder="Nome do cliente..."
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2.5 text-white font-semibold placeholder-slate-500 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 text-sm transition"
        />
      </div>

      {/* ESSENCIAIS */}
      <div className="space-y-3">
        <h3 className="text-[11px] font-semibold text-blue-300 uppercase tracking-wide">Parametros</h3>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-300">Qtd Academias</span>
          <input
            type="number"
            value={qtdAcademias}
            min={1}
            step={1}
            onChange={(e) => setQtdAcademias(Math.max(1, Number(e.target.value) || 1))}
            className="w-36 text-right font-mono font-semibold text-sm bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-white focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-300">Custo Total (R$)</span>
          <input
            type="number"
            value={params.custoTotal}
            onChange={(e) => setParam("custoTotal", Number(e.target.value) || 0)}
            className="w-36 text-right font-mono font-semibold text-sm bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-white focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-slate-300">Prazo (meses)</span>
          <select
            value={params.prazo}
            onChange={(e) => setParam("prazo", Number(e.target.value))}
            className="w-24 text-right font-mono font-semibold text-sm bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-white focus:border-blue-400 focus:outline-none transition"
          >
            {PRAZOS_DISPONIVEIS.map((p) => (
              <option key={p} value={p}>{p}m</option>
            ))}
          </select>
        </div>

        <SliderField label="Fator Mensal" value={params.fator} min={0.5} max={8} step={0.1} onChange={(v) => setParam("fator", v)} />
        <SliderField label="Sinal" value={params.sinal} min={0} max={50} step={1} onChange={(v) => setParam("sinal", v)} />
        <SliderField label="Adesao" value={params.adesao} min={0} max={10} step={0.5} onChange={(v) => setParam("adesao", v)} />
        <SliderField label="Residual" value={params.residual} min={0} max={50} step={1} onChange={(v) => setParam("residual", v)} />
      </div>

      {/* Resumo */}
      <div className="bg-blue-500/10 border border-blue-400/20 rounded-xl p-3.5 space-y-2 text-sm">
        {qtdAcademias > 1 && (
          <div className="flex justify-between font-semibold">
            <span className="text-slate-300">Total {qtdAcademias} acad.</span>
            <span className="text-blue-300 font-mono">{fmt(result.mensTotalM1 * qtdAcademias)}/mes</span>
          </div>
        )}
        <div className="flex justify-between">
          <span className="text-slate-300">Lucro Liq./mes</span>
          <span className="text-blue-300 font-mono font-semibold">{fmt(result.lucroLiqMes * qtdAcademias)}</span>
        </div>
        {result.totalImpostos > 0 && (
          <div className="flex justify-between">
            <span className="text-slate-400">Impostos ({result.cargaTribPctRec.toFixed(1)}%)</span>
            <span className="text-slate-400 font-mono">{fmt(result.totalImpostos * qtdAcademias)}/mes</span>
          </div>
        )}
      </div>

      {/* Botoes */}
      <div className="flex gap-2">
        <button
          onClick={reset}
          className="flex-1 text-sm px-3 py-2 border border-slate-600 rounded-lg text-slate-400 hover:bg-slate-700 hover:text-white transition font-semibold"
        >
          Resetar
        </button>
      </div>

      {/* SALVAR PROPOSTA */}
      <div className="space-y-2 border-t border-slate-700 pt-4">
        <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Salvar Proposta</h3>
        <input
          type="text"
          value={nomeProposta}
          onChange={(e) => setNomeProposta(e.target.value)}
          placeholder="Nome da proposta..."
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-2 text-white placeholder-slate-500 focus:border-blue-400 focus:outline-none text-sm transition"
        />
        <button
          onClick={handleSalvar}
          className="w-full bg-blue-500 text-white rounded-lg px-4 py-2.5 font-bold text-sm hover:bg-blue-600 transition shadow-sm"
        >
          Salvar
        </button>
      </div>

      {/* PROPOSTAS SALVAS */}
      {propostas.length > 0 && (
        <div className="space-y-2 border-t border-slate-700 pt-4">
          <button
            onClick={() => setOpenPropostas(!openPropostas)}
            className="flex items-center gap-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wide w-full hover:text-slate-200 transition"
          >
            <span className="text-[10px]">{openPropostas ? '\u25BC' : '\u25B6'}</span>
            Propostas Salvas ({propostas.length})
          </button>
          {openPropostas && (
            <div className="space-y-1.5 mt-2">
              {propostas.map((p) => (
                <div key={p.id} className="bg-slate-700/50 border border-slate-600 rounded-lg p-3 flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{p.nome}</p>
                    <p className="text-[11px] text-slate-400">{p.cliente || 'Sem cliente'} — {p.data}</p>
                  </div>
                  <div className="flex gap-1.5 ml-2">
                    <button
                      onClick={() => carregarProposta(p.id)}
                      className="text-[10px] bg-blue-500/20 text-blue-300 px-2 py-1 rounded font-semibold hover:bg-blue-500/30 transition"
                    >
                      Carregar
                    </button>
                    <button
                      onClick={() => excluirProposta(p.id)}
                      className="text-[10px] bg-slate-600/50 text-slate-400 px-2 py-1 rounded font-semibold hover:bg-slate-600 hover:text-white transition"
                    >
                      x
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* AVANCADO */}
      <div className="border-t border-slate-700 pt-4">
        <button
          onClick={() => setOpenAdvanced(!openAdvanced)}
          className="flex items-center gap-2 text-[11px] font-semibold text-slate-400 uppercase tracking-wide w-full hover:text-slate-200 transition"
        >
          <span className="text-[10px]">{openAdvanced ? '\u25BC' : '\u25B6'}</span>
          Parametros Avancados
        </button>
        {openAdvanced && (
          <div className="mt-4 space-y-5">
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">Receitas</h4>
              <SliderField label="Reajuste Anual" value={params.reajuste} min={0} max={15} step={0.5} onChange={(v) => setParam("reajuste", v)} />
              <SliderField label="Add-on Mensal" value={params.addon} min={0} max={10000} step={500} suffix="R$" onChange={(v) => setParam("addon", v)} />
            </div>
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">Custos Operacionais</h4>
              <SliderField label="Manutencao" value={params.manut} min={0} max={5} step={0.1} onChange={(v) => setParam("manut", v)} />
              <SliderField label="Seguro" value={params.seguro} min={0} max={3} step={0.1} onChange={(v) => setParam("seguro", v)} />
              <SliderField label="Overhead" value={params.overhead} min={0} max={5} step={0.1} onChange={(v) => setParam("overhead", v)} />
              <SliderField label="Logistica" value={params.logistica} min={0} max={10} step={0.5} onChange={(v) => setParam("logistica", v)} />
              <SliderField label="Inadimplencia" value={params.inad} min={0} max={10} step={0.5} onChange={(v) => setParam("inad", v)} />
              <SliderField label="Multa Rescisao" value={params.multa} min={0} max={30} step={1} onChange={(v) => setParam("multa", v)} />
            </div>
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">Financeiro</h4>
              <SliderField label="Custo Capital (a.a.)" value={params.capital} min={0} max={30} step={0.5} onChange={(v) => setParam("capital", v)} />
            </div>
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">Impostos Lucro Real</h4>
              <SliderField label="PIS" value={params.txPIS} min={0} max={3} step={0.01} onChange={(v) => setParam("txPIS", v)} />
              <SliderField label="COFINS" value={params.txCOFINS} min={0} max={10} step={0.01} onChange={(v) => setParam("txCOFINS", v)} />
              <SliderField label="ISS" value={params.txISS} min={0} max={5} step={0.5} onChange={(v) => setParam("txISS", v)} />
              <SliderField label="IRPJ" value={params.txIRPJ} min={0} max={25} step={0.5} onChange={(v) => setParam("txIRPJ", v)} />
              <SliderField label="IRPJ Adicional" value={params.txIRPJAd} min={0} max={15} step={0.5} onChange={(v) => setParam("txIRPJAd", v)} />
              <SliderField label="CSLL" value={params.txCSLL} min={0} max={15} step={0.5} onChange={(v) => setParam("txCSLL", v)} />
            </div>
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">Fator por Linha</h4>
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input type="checkbox" checked={params.fatorDif} onChange={(e) => setParam("fatorDif", e.target.checked)} className="rounded accent-blue-500" />
                Fator diferenciado por linha
              </label>
              {params.fatorDif && (
                <>
                  <SliderField label="Cardio" value={params.fCardio} min={0.5} max={8} step={0.1} onChange={(v) => setParam("fCardio", v)} />
                  <SliderField label="Musculacao" value={params.fMusc} min={0.5} max={8} step={0.1} onChange={(v) => setParam("fMusc", v)} />
                  <SliderField label="Acessorios" value={params.fAcess} min={0.5} max={8} step={0.1} onChange={(v) => setParam("fAcess", v)} />
                </>
              )}
            </div>
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">Opcoes</h4>
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input type="checkbox" checked={params.segCliente} onChange={(e) => setParam("segCliente", e.target.checked)} className="rounded accent-blue-500" />
                Seguro repassado ao cliente
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input type="checkbox" checked={params.hibrido} onChange={(e) => setParam("hibrido", e.target.checked)} className="rounded accent-blue-500" />
                Modelo hibrido (venda acessorios)
              </label>
            </div>
            <div className="space-y-2">
              <h4 className="text-[11px] font-semibold text-slate-500 tracking-wide">2o Ciclo</h4>
              <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer">
                <input type="checkbox" checked={params.ciclo2} onChange={(e) => setParam("ciclo2", e.target.checked)} className="rounded accent-blue-500" />
                Simular 2o Ciclo
              </label>
              {params.ciclo2 && (
                <>
                  <SliderField label="Recondicionamento" value={params.recond} min={0} max={50} step={1} onChange={(v) => setParam("recond", v)} />
                  <SliderField label="% Fator Original" value={params.fator2} min={10} max={100} step={5} onChange={(v) => setParam("fator2", v)} />
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm text-slate-300">Prazo 2o Ciclo</span>
                    <select value={params.prazo2} onChange={(e) => setParam("prazo2", Number(e.target.value))}
                      className="w-24 text-right font-mono font-semibold text-sm bg-slate-700 border border-slate-600 rounded-lg px-2 py-1.5 text-white focus:border-blue-400 focus:outline-none transition">
                      {PRAZOS_DISPONIVEIS.map((p) => (<option key={p} value={p}>{p}m</option>))}
                    </select>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
