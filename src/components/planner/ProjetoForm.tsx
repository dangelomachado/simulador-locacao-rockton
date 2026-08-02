"use client";

import { SEGMENTOS } from "@/lib/planner/demand";
import { NIVEL_LABEL, PERFIL_LABEL } from "@/lib/planner/mix";
import { useProjetoStore } from "@/lib/planner/store";
import { Nivel, Perfil, ProjetoResult, Segmento } from "@/lib/planner/types";
import { fInt } from "@/lib/formatters";

const SEGMENTO_IDS = Object.keys(SEGMENTOS) as Segmento[];
const PERFIL_IDS = Object.keys(PERFIL_LABEL) as Perfil[];
const NIVEL_IDS = Object.keys(NIVEL_LABEL) as Nivel[];

interface ProjetoFormProps {
  projeto: ProjetoResult;
}

export function ProjetoForm({ projeto }: ProjetoFormProps) {
  const input = useProjetoStore((s) => s.input);
  const setCampo = useProjetoStore((s) => s.setCampo);
  const reset = useProjetoStore((s) => s.reset);
  const cfg = SEGMENTOS[input.segmento];
  const { demanda } = projeto;

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white font-bold text-sm">Dados do Espaco</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">{cfg.descricao}</p>
      </div>

      <Campo label="Cliente / Obra">
        <input
          value={input.cliente}
          onChange={(e) => setCampo("cliente", e.target.value)}
          placeholder="Ex.: Residencial Vista Verde"
          className="w-full bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
        />
      </Campo>

      <Campo label="Segmento">
        <div className="grid grid-cols-2 gap-1.5">
          {SEGMENTO_IDS.map((s) => (
            <button
              key={s}
              onClick={() => setCampo("segmento", s)}
              className={`px-2 py-2 rounded-lg text-[11px] font-semibold transition text-left leading-tight ${
                input.segmento === s
                  ? "bg-blue-600 text-white"
                  : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
              }`}
            >
              {SEGMENTOS[s].label}
            </button>
          ))}
        </div>
      </Campo>

      <Campo label={cfg.rotuloUnidade}>
        <NumberInput
          value={input.unidades}
          min={1}
          max={20000}
          step={1}
          onChange={(v) => setCampo("unidades", v)}
        />
        <p className="text-[10px] text-slate-400 mt-1.5 leading-relaxed">
          {fInt(demanda.usuariosAtivos)} usuarios ativos · {fInt(demanda.usuariosDia)}{" "}
          treinos/dia · pico de {fInt(demanda.picoSimultaneo)} simultaneos
        </p>
      </Campo>

      <div className="border-t border-slate-700 pt-4">
        <h3 className="text-[11px] font-semibold text-slate-400 tracking-wide mb-3">
          MEDIDAS DO SALAO
        </h3>
        <div className="grid grid-cols-2 gap-2.5">
          <Campo label="Largura (m)">
            <NumberInput
              value={input.largura}
              min={2}
              max={120}
              step={0.5}
              onChange={(v) => setCampo("largura", v)}
            />
          </Campo>
          <Campo label="Comprimento (m)">
            <NumberInput
              value={input.comprimento}
              min={2}
              max={200}
              step={0.5}
              onChange={(v) => setCampo("comprimento", v)}
            />
          </Campo>
          <Campo label="Pe-direito (m)">
            <NumberInput
              value={input.peDireito}
              min={2.2}
              max={12}
              step={0.1}
              onChange={(v) => setCampo("peDireito", v)}
            />
          </Campo>
          <Campo label="Apoio (%)">
            <NumberInput
              value={input.apoioPct}
              min={0}
              max={45}
              step={1}
              onChange={(v) => setCampo("apoioPct", v)}
            />
          </Campo>
        </div>
        <div className="mt-2.5 rounded-lg bg-slate-700/40 px-3 py-2">
          <p className="text-[10px] text-slate-400">
            Area bruta{" "}
            <span className="text-white font-mono font-semibold">
              {demanda.areaBruta.toFixed(0)} m2
            </span>{" "}
            · treino{" "}
            <span className="text-white font-mono font-semibold">
              {demanda.areaTreino.toFixed(0)} m2
            </span>{" "}
            · apoio{" "}
            <span className="text-white font-mono font-semibold">
              {demanda.areaApoio.toFixed(0)} m2
            </span>
          </p>
        </div>
      </div>

      <div className="border-t border-slate-700 pt-4 space-y-4">
        <Campo label="Perfil de treino">
          <div className="grid grid-cols-2 gap-1.5">
            {PERFIL_IDS.map((p) => (
              <button
                key={p}
                onClick={() => setCampo("perfil", p)}
                className={`px-2 py-2 rounded-lg text-[11px] font-semibold transition text-left leading-tight ${
                  input.perfil === p
                    ? "bg-blue-600 text-white"
                    : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {PERFIL_LABEL[p]}
              </button>
            ))}
          </div>
        </Campo>

        <Campo label="Nivel do projeto">
          <div className="grid grid-cols-3 gap-1.5">
            {NIVEL_IDS.map((n) => (
              <button
                key={n}
                onClick={() => setCampo("nivel", n)}
                className={`px-2 py-2 rounded-lg text-[11px] font-semibold transition ${
                  input.nivel === n
                    ? "bg-blue-600 text-white"
                    : "bg-slate-700/60 text-slate-300 hover:bg-slate-700"
                }`}
              >
                {NIVEL_LABEL[n]}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-400 mt-1.5">
            Densidade de {demanda.m2PorPosto.toFixed(1)} m2 por posto de treino.
          </p>
        </Campo>
      </div>

      <button
        onClick={reset}
        className="w-full py-2 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold transition"
      >
        Limpar e recomecar
      </button>
    </div>
  );
}

function Campo({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[11px] text-slate-400 font-medium mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function NumberInput({
  value,
  min,
  max,
  step,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const v = parseFloat(e.target.value);
        if (!isNaN(v)) onChange(Math.max(min, Math.min(max, v)));
      }}
      className="w-full text-right font-mono font-semibold text-sm bg-slate-700 border border-slate-600 rounded-lg px-2.5 py-2 text-white focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400/30 transition"
    />
  );
}
