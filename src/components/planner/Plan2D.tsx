"use client";

import { useState } from "react";
import { ZONA_COR, ZONA_LABEL } from "@/lib/planner/catalog";
import { ProjetoResult } from "@/lib/planner/types";

interface Plan2DProps {
  projeto: ProjetoResult;
}

export function Plan2D({ projeto }: Plan2DProps) {
  const { layout, input } = projeto;
  const { largura: W, comprimento: L } = layout.sala;
  const apoioProf = L * (input.apoioPct / 100);
  const [hover, setHover] = useState<string | null>(null);

  // o SVG e desenhado em metros: os textos precisam acompanhar a escala do
  // salao para manterem o mesmo tamanho aparente em qualquer projeto
  const esc = Math.max(0.5, Math.min(1.6, Math.max(W, L) / 24));
  const padEsq = 2.4 * esc;
  const padDir = 7.6 * esc;
  const padV = 2.4 * esc;

  // zonas podem dividir a mesma fileira: as chamadas sao espacadas para nao colidir
  const chamadas = posicionarChamadas(
    layout.zonas.map((z) => (z.z0 + z.z1) / 2),
    1.5 * esc,
  );

  const textoApoio =
    W < 13
      ? `APOIO — ${(W * apoioProf).toFixed(0)} m2`
      : `RECEPCAO / VESTIARIO / CIRCULACAO — ${(W * apoioProf).toFixed(0)} m2`;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-100">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide">
          Planta Baixa — {W.toFixed(1)} x {L.toFixed(1)} m ({(W * L).toFixed(0)} m2)
        </h3>
        <div className="flex flex-wrap gap-3">
          {projeto.porZona.map((z) => (
            <span key={z.zona} className="flex items-center gap-1.5 text-[10px] text-gray-500">
              <span
                className="w-2.5 h-2.5 rounded-sm"
                style={{ backgroundColor: ZONA_COR[z.zona] }}
              />
              {ZONA_LABEL[z.zona]} ({z.qtd})
            </span>
          ))}
        </div>
      </div>

      <div className="p-4 bg-gray-50">
        <svg
          viewBox={`${-padEsq} ${-padV} ${W + padEsq + padDir} ${L + padV * 2}`}
          className="w-full h-auto max-h-[70vh]"
          style={{ maxHeight: "70vh" }}
        >
          <defs>
            <pattern id="hatch" width="0.6" height="0.6" patternTransform="rotate(45)" patternUnits="userSpaceOnUse">
              <line x1="0" y1="0" x2="0" y2="0.6" stroke="#cbd5e1" strokeWidth="0.12" />
            </pattern>
          </defs>

          {/* piso */}
          <rect x={0} y={0} width={W} height={L} fill="#ffffff" />

          {/* malha de 1 m */}
          <g stroke="#eef2f7" strokeWidth="0.02">
            {range(Math.floor(W)).map((i) => (
              <line key={`gx${i}`} x1={i + 1} y1={0} x2={i + 1} y2={L} />
            ))}
            {range(Math.floor(L)).map((i) => (
              <line key={`gy${i}`} x1={0} y1={i + 1} x2={W} y2={i + 1} />
            ))}
          </g>

          {/* faixas de zona */}
          {layout.zonas.map((z, i) => {
            const centro = (z.z0 + z.z1) / 2;
            const chamada = chamadas[i];
            return (
              <g key={z.zona}>
                <rect
                  x={0}
                  y={z.z0 - 0.3}
                  width={W}
                  height={Math.max(0.4, z.z1 - z.z0 + 0.6)}
                  fill={ZONA_COR[z.zona]}
                  opacity={0.05}
                />
                {/* chamada da zona na margem direita, fora do salao */}
                <path
                  d={`M ${W} ${centro} L ${W + 0.5 * esc} ${centro} L ${W + 0.85 * esc} ${chamada}`}
                  fill="none"
                  stroke={ZONA_COR[z.zona]}
                  strokeWidth={0.05 * esc}
                />
                <text
                  x={W + 1.05 * esc}
                  y={chamada - 0.02}
                  fontSize={0.46 * esc}
                  fill={ZONA_COR[z.zona]}
                  fontWeight="700"
                  style={{ letterSpacing: "0.02em" }}
                >
                  {ZONA_LABEL[z.zona].toUpperCase()}
                </text>
                <text
                  x={W + 1.05 * esc}
                  y={chamada + 0.58 * esc}
                  fontSize={0.38 * esc}
                  fill="#94a3b8"
                  fontWeight="500"
                >
                  {z.postos} postos · {z.pecas} pecas
                </text>
              </g>
            );
          })}

          {/* area de apoio */}
          {apoioProf > 0.4 && (
            <g>
              <rect x={0} y={0} width={W} height={apoioProf} fill="url(#hatch)" opacity={0.8} />
              <rect x={0} y={0} width={W} height={apoioProf} fill="none" stroke="#94a3b8" strokeWidth="0.05" strokeDasharray="0.4 0.25" />
              <text
                x={W / 2}
                y={apoioProf / 2}
                fontSize={Math.min(0.45 * esc, (W * 0.92) / (textoApoio.length * 0.56))}
                fill="#64748b"
                textAnchor="middle"
                fontWeight="600"
              >
                {textoApoio}
              </text>
            </g>
          )}

          {/* equipamentos */}
          {layout.pecas.map((p) => {
            const ativo = hover === p.key;
            return (
              <g
                key={p.key}
                onMouseEnter={() => setHover(p.key)}
                onMouseLeave={() => setHover(null)}
              >
                <title>{`${p.nome} — ${p.largura.toFixed(2)} x ${p.profundidade.toFixed(2)} m`}</title>
                <rect
                  x={p.x - p.largura / 2}
                  y={p.z - p.profundidade / 2}
                  width={p.largura}
                  height={p.profundidade}
                  rx={0.08}
                  fill={ZONA_COR[p.zona]}
                  opacity={ativo ? 1 : 0.82}
                  stroke="#ffffff"
                  strokeWidth="0.05"
                />
                {p.largura >= 0.85 && p.profundidade >= 0.5 && (
                  <text
                    x={p.x}
                    y={p.z + 0.11}
                    fontSize={Math.min(0.34, p.largura / 3.2)}
                    fill="#ffffff"
                    textAnchor="middle"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {sigla(p.nome)}
                  </text>
                )}
              </g>
            );
          })}

          {/* paredes */}
          <rect x={0} y={0} width={W} height={L} fill="none" stroke="#1e293b" strokeWidth="0.16" />

          {/* porta na parede frontal */}
          <g>
            <line x1={0.8} y1={0} x2={2.4} y2={0} stroke="#ffffff" strokeWidth="0.22" />
            <path
              d={`M 0.8 0 A 1.6 1.6 0 0 1 2.4 0`}
              fill="none"
              stroke="#94a3b8"
              strokeWidth="0.05"
              strokeDasharray="0.25 0.2"
            />
            <text x={1.6} y={-0.35 * esc} fontSize={0.35 * esc} fill="#64748b" textAnchor="middle">
              entrada
            </text>
          </g>

          {/* cotas */}
          <g stroke="#94a3b8" strokeWidth={0.04 * esc} fill="#475569">
            <line x1={0} y1={L + 0.9 * esc} x2={W} y2={L + 0.9 * esc} />
            <line x1={0} y1={L + 0.7 * esc} x2={0} y2={L + 1.1 * esc} />
            <line x1={W} y1={L + 0.7 * esc} x2={W} y2={L + 1.1 * esc} />
            <text
              x={W / 2}
              y={L + 1.75 * esc}
              fontSize={0.5 * esc}
              textAnchor="middle"
              stroke="none"
              fontWeight="600"
            >
              {W.toFixed(2)} m
            </text>

            <line x1={-0.9 * esc} y1={0} x2={-0.9 * esc} y2={L} />
            <line x1={-1.1 * esc} y1={0} x2={-0.7 * esc} y2={0} />
            <line x1={-1.1 * esc} y1={L} x2={-0.7 * esc} y2={L} />
            <text
              x={-1.25 * esc}
              y={L / 2}
              fontSize={0.5 * esc}
              textAnchor="middle"
              stroke="none"
              fontWeight="600"
              transform={`rotate(-90 ${-1.25 * esc} ${L / 2})`}
            >
              {L.toFixed(2)} m
            </text>
          </g>
        </svg>
      </div>

      <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-500">
        Escala automatica · malha de 1 m · corredores de circulacao ja considerados no
        posicionamento · passe o mouse sobre uma peca para ver o equipamento
        {hover && (
          <span className="ml-2 text-slate-800 font-semibold">
            {layout.pecas.find((p) => p.key === hover)?.nome}
          </span>
        )}
      </div>
    </div>
  );
}

/** empurra as chamadas para baixo ate garantir espacamento minimo entre elas */
function posicionarChamadas(centros: number[], minimo = 1.5) {
  const out: number[] = [];
  for (const c of centros) {
    const anterior = out[out.length - 1];
    out.push(anterior === undefined ? c : Math.max(c, anterior + minimo));
  }
  return out;
}

function range(n: number) {
  return Array.from({ length: Math.max(0, n) }, (_, i) => i);
}

/** iniciais do equipamento para caber dentro da peca */
function sigla(nome: string) {
  const limpo = nome.replace(/[()/]/g, " ");
  const palavras = limpo
    .split(/\s+/)
    .filter((p) => p.length > 2 && !["com", "para", "niveis", "kit"].includes(p.toLowerCase()));
  if (palavras.length === 1) return palavras[0].slice(0, 6).toUpperCase();
  return palavras
    .slice(0, 3)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
