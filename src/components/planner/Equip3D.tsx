"use client";

import { useMemo } from "react";
import type { ThreeElements } from "@react-three/fiber";
import { ZONA_COR } from "@/lib/planner/catalog";
import { Forma, PecaPosicionada } from "@/lib/planner/types";

/**
 * Malhas procedurais dos equipamentos. Cada forma e montada com poucas
 * primitivas, dimensionadas a partir do bounding box real da peca — o
 * resultado nao e um modelo CAD, e uma representacao volumetrica fiel o
 * bastante para o cliente entender a ocupacao do salao.
 */

const ESTRUTURA = "#334155";
const METAL = "#9aa7b8";
const ESCURO = "#1f2937";
const PISO_MAT = "#64748b";

type GroupProps = ThreeElements["group"];

interface Peca3DProps extends GroupProps {
  peca: PecaPosicionada;
  destacado?: boolean;
}

export function Peca3D({ peca, destacado = false, ...props }: Peca3DProps) {
  // largura/profundidade da peca ja vem rotacionada no layout;
  // as malhas sao modeladas na orientacao canonica e giradas aqui.
  const [w, d] = peca.girado
    ? [peca.profundidade, peca.largura]
    : [peca.largura, peca.profundidade];
  const h = peca.altura;
  const cor = ZONA_COR[peca.zona];

  const corpo = useMemo(
    () => desenhar(peca.forma, w, d, h, cor),
    [peca.forma, w, d, h, cor],
  );

  return (
    <group
      position={[peca.x, 0, peca.z]}
      rotation={[0, peca.girado ? Math.PI / 2 : 0, 0]}
      {...props}
    >
      {corpo}
      {destacado && (
        <mesh position={[0, h / 2, 0]}>
          <boxGeometry args={[w + 0.12, h + 0.12, d + 0.12]} />
          <meshBasicMaterial color="#f59e0b" wireframe />
        </mesh>
      )}
    </group>
  );
}

function B(
  key: string,
  args: [number, number, number],
  pos: [number, number, number],
  color: string,
  rot?: [number, number, number],
) {
  return (
    <mesh key={key} position={pos} rotation={rot} castShadow receiveShadow>
      <boxGeometry args={args} />
      <meshStandardMaterial color={color} roughness={0.65} metalness={0.15} />
    </mesh>
  );
}

function C(
  key: string,
  r: number,
  alt: number,
  pos: [number, number, number],
  color: string,
  rot?: [number, number, number],
) {
  return (
    <mesh key={key} position={pos} rotation={rot} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, alt, 16]} />
      <meshStandardMaterial color={color} roughness={0.5} metalness={0.35} />
    </mesh>
  );
}

function desenhar(forma: Forma, w: number, d: number, h: number, cor: string) {
  switch (forma) {
    case "esteira":
      return [
        B("base", [w, 0.18, d], [0, 0.09, 0], ESTRUTURA),
        B("lona", [w * 0.55, 0.06, d * 0.72], [0, 0.21, d * 0.08], ESCURO),
        B("bordaE", [w * 0.2, 0.1, d * 0.75], [-w * 0.38, 0.23, d * 0.06], cor),
        B("bordaD", [w * 0.2, 0.1, d * 0.75], [w * 0.38, 0.23, d * 0.06], cor),
        C("colE", 0.035, h * 0.62, [-w * 0.36, h * 0.36, -d * 0.36], METAL),
        C("colD", 0.035, h * 0.62, [w * 0.36, h * 0.36, -d * 0.36], METAL),
        B("console", [w * 0.9, h * 0.26, 0.1], [0, h * 0.82, -d * 0.36], ESCURO),
        B("tela", [w * 0.6, h * 0.16, 0.03], [0, h * 0.84, -d * 0.3], cor),
        C("apoioE", 0.03, d * 0.35, [-w * 0.42, h * 0.6, -d * 0.2], METAL, [Math.PI / 2, 0, 0]),
        C("apoioD", 0.03, d * 0.35, [w * 0.42, h * 0.6, -d * 0.2], METAL, [Math.PI / 2, 0, 0]),
      ];

    case "bike":
      return [
        B("baseF", [w, 0.1, 0.12], [0, 0.05, -d * 0.4], ESTRUTURA),
        B("baseT", [w, 0.1, 0.12], [0, 0.05, d * 0.4], ESTRUTURA),
        C("quadro", 0.05, h * 0.7, [0, h * 0.4, 0], ESTRUTURA, [0.25, 0, 0]),
        C("roda", d * 0.22, 0.06, [0, h * 0.36, -d * 0.24], METAL, [0, 0, Math.PI / 2]),
        B("selim", [w * 0.35, 0.08, d * 0.22], [0, h * 0.72, d * 0.2], cor),
        C("guidaoH", 0.03, w * 0.75, [0, h * 0.86, -d * 0.2], ESCURO, [0, 0, Math.PI / 2]),
        B("console", [w * 0.55, 0.16, 0.05], [0, h * 0.95, -d * 0.22], ESCURO),
        C("pedal", 0.04, w * 0.5, [0, h * 0.24, 0], ESCURO, [0, 0, Math.PI / 2]),
      ];

    case "bike-horizontal":
      return [
        B("base", [w, 0.12, d], [0, 0.06, 0], ESTRUTURA),
        B("assento", [w * 0.75, 0.1, d * 0.26], [0, h * 0.4, d * 0.24], cor),
        B("encosto", [w * 0.75, h * 0.42, 0.1], [0, h * 0.6, d * 0.38], cor, [-0.2, 0, 0]),
        C("coluna", 0.06, h * 0.55, [0, h * 0.3, -d * 0.34], ESTRUTURA),
        C("roda", d * 0.16, 0.06, [0, h * 0.32, -d * 0.3], METAL, [0, 0, Math.PI / 2]),
        B("console", [w * 0.6, 0.2, 0.05], [0, h * 0.66, -d * 0.34], ESCURO),
        C("pedal", 0.04, w * 0.45, [0, h * 0.3, -d * 0.18], ESCURO, [0, 0, Math.PI / 2]),
      ];

    case "eliptico":
      return [
        B("base", [w * 0.5, 0.14, d], [0, 0.07, 0], ESTRUTURA),
        B("trilhoE", [0.1, 0.1, d * 0.55], [-w * 0.28, 0.24, d * 0.16], ESCURO, [0.12, 0, 0]),
        B("trilhoD", [0.1, 0.1, d * 0.55], [w * 0.28, 0.24, d * 0.16], ESCURO, [0.12, 0, 0]),
        B("pedalE", [0.16, 0.06, 0.4], [-w * 0.28, 0.34, d * 0.06], cor),
        B("pedalD", [0.16, 0.06, 0.4], [w * 0.28, 0.34, d * 0.06], cor),
        C("coluna", 0.07, h * 0.9, [0, h * 0.45, -d * 0.36], ESTRUTURA),
        C("bracoE", 0.035, h * 0.55, [-w * 0.3, h * 0.6, -d * 0.24], METAL, [0.35, 0, 0.12]),
        C("bracoD", 0.035, h * 0.55, [w * 0.3, h * 0.6, -d * 0.24], METAL, [0.35, 0, -0.12]),
        B("console", [w * 0.75, h * 0.18, 0.08], [0, h * 0.92, -d * 0.34], ESCURO),
      ];

    case "remo":
      return [
        B("trilho", [w * 0.28, 0.1, d * 0.78], [0, 0.34, d * 0.08], METAL),
        B("peE", [w, 0.12, 0.2], [0, 0.06, -d * 0.42], ESTRUTURA),
        B("peT", [w * 0.7, 0.12, 0.18], [0, 0.06, d * 0.45], ESTRUTURA),
        B("banco", [w * 0.65, 0.09, 0.34], [0, 0.44, 0], cor),
        C("volante", h * 0.32, 0.16, [0, h * 0.42, -d * 0.4], ESCURO, [0, 0, Math.PI / 2]),
        B("apoio", [w * 0.85, 0.06, 0.3], [0, 0.2, -d * 0.28], cor, [-0.3, 0, 0]),
      ];

    case "escada":
      return [
        B("corpo", [w, h * 0.55, d * 0.7], [0, h * 0.28, -d * 0.1], ESTRUTURA),
        ...[0, 1, 2, 3].map((i) =>
          B(`deg${i}`, [w * 0.8, 0.07, 0.28], [0, h * 0.16 + i * 0.16, d * 0.12 + i * 0.05], cor),
        ),
        C("colE", 0.04, h * 0.5, [-w * 0.45, h * 0.72, -d * 0.05], METAL),
        C("colD", 0.04, h * 0.5, [w * 0.45, h * 0.72, -d * 0.05], METAL),
        B("console", [w * 0.8, h * 0.14, 0.08], [0, h * 0.94, -d * 0.28], ESCURO),
      ];

    case "maquina":
    case "maquina-alta": {
      const alta = forma === "maquina-alta";
      return [
        B("base", [w * 0.9, 0.1, d * 0.9], [0, 0.05, 0], ESTRUTURA),
        C("colE", 0.055, h * 0.95, [-w * 0.3, h * 0.48, -d * 0.3], ESTRUTURA),
        C("colD", 0.055, h * 0.95, [w * 0.3, h * 0.48, -d * 0.3], ESTRUTURA),
        B("pilha", [w * 0.32, h * 0.5, 0.28], [0, h * 0.3, -d * 0.3], ESCURO),
        B("assento", [w * 0.42, 0.12, d * 0.3], [0, h * 0.32, d * 0.12], cor),
        B(
          "encosto",
          [w * 0.42, h * 0.4, 0.12],
          [0, h * 0.55, d * 0.28],
          cor,
          [-0.15, 0, 0],
        ),
        alta
          ? C("barra", 0.03, w * 0.85, [0, h * 0.95, d * 0.02], METAL, [0, 0, Math.PI / 2])
          : B("bracos", [w * 0.8, 0.08, 0.1], [0, h * 0.6, d * 0.02], METAL),
      ];
    }

    case "crossover":
      return [
        B("base", [w, 0.12, d * 0.85], [0, 0.06, 0], ESTRUTURA),
        C("torreE", 0.08, h, [-w * 0.44, h / 2, -d * 0.22], ESTRUTURA),
        C("torreD", 0.08, h, [w * 0.44, h / 2, -d * 0.22], ESTRUTURA),
        B("viga", [w * 0.94, 0.14, 0.14], [0, h * 0.96, -d * 0.22], ESTRUTURA),
        B("pilhaE", [0.3, h * 0.55, 0.26], [-w * 0.44, h * 0.32, -d * 0.22], ESCURO),
        B("pilhaD", [0.3, h * 0.55, 0.26], [w * 0.44, h * 0.32, -d * 0.22], ESCURO),
        C("barraFixa", 0.03, w * 0.5, [0, h * 0.88, d * 0.1], METAL, [0, 0, Math.PI / 2]),
        B("faixa", [w * 0.94, 0.06, 0.05], [0, h * 0.86, -d * 0.14], cor),
      ];

    case "legpress":
      return [
        B("base", [w * 0.8, 0.14, d], [0, 0.07, 0], ESTRUTURA),
        B("trilho", [0.14, 0.14, d * 0.8], [0, h * 0.42, 0], METAL, [-0.55, 0, 0]),
        B("plataforma", [w * 0.85, 0.12, 0.62], [0, h * 0.66, -d * 0.24], cor, [0.6, 0, 0]),
        B("assento", [w * 0.5, 0.12, 0.5], [0, h * 0.28, d * 0.3], cor),
        B("encosto", [w * 0.5, 0.5, 0.12], [0, h * 0.45, d * 0.44], cor, [-0.5, 0, 0]),
        C("anilhaE", 0.22, 0.1, [-w * 0.42, h * 0.5, -d * 0.02], ESCURO, [0, 0, Math.PI / 2]),
        C("anilhaD", 0.22, 0.1, [w * 0.42, h * 0.5, -d * 0.02], ESCURO, [0, 0, Math.PI / 2]),
      ];

    case "banco":
      return [
        B("pe1", [w * 0.5, h * 0.42, 0.1], [0, h * 0.21, -d * 0.34], ESTRUTURA),
        B("pe2", [w * 0.5, h * 0.42, 0.1], [0, h * 0.21, d * 0.34], ESTRUTURA),
        B("banco", [w * 0.32, 0.12, d * 0.82], [0, h * 0.46, 0], cor),
        w > 1.0
          ? B("suporte", [w, 0.1, 0.12], [0, h * 0.72, -d * 0.32], ESTRUTURA)
          : B("apoio", [w * 0.3, 0.08, 0.2], [0, h * 0.5, -d * 0.36], cor),
        w > 1.0 ? C("barra", 0.028, w * 1.02, [0, h * 0.82, -d * 0.32], METAL, [0, 0, Math.PI / 2]) : null,
      ];

    case "rack":
      return [
        B("base1", [w, 0.1, 0.14], [0, 0.05, -d * 0.42], ESTRUTURA),
        B("base2", [w, 0.1, 0.14], [0, 0.05, d * 0.42], ESTRUTURA),
        C("c1", 0.06, h, [-w * 0.44, h / 2, -d * 0.4], ESTRUTURA),
        C("c2", 0.06, h, [w * 0.44, h / 2, -d * 0.4], ESTRUTURA),
        C("c3", 0.06, h, [-w * 0.44, h / 2, d * 0.4], ESTRUTURA),
        C("c4", 0.06, h, [w * 0.44, h / 2, d * 0.4], ESTRUTURA),
        B("topo1", [w * 0.94, 0.1, 0.1], [0, h * 0.98, -d * 0.4], ESTRUTURA),
        B("topo2", [w * 0.94, 0.1, 0.1], [0, h * 0.98, d * 0.4], ESTRUTURA),
        C("fixa", 0.03, w * 0.9, [0, h * 0.92, 0], METAL, [0, 0, Math.PI / 2]),
        B("faixa", [w * 0.94, 0.07, 0.07], [0, h * 0.55, -d * 0.4], cor),
      ];

    case "smith":
      return [
        B("base", [w, 0.12, d], [0, 0.06, 0], ESTRUTURA),
        C("trilhoE", 0.05, h, [-w * 0.45, h / 2, -d * 0.2], METAL, [0.12, 0, 0]),
        C("trilhoD", 0.05, h, [w * 0.45, h / 2, -d * 0.2], METAL, [0.12, 0, 0]),
        B("topo", [w * 0.95, 0.1, 0.1], [0, h * 0.97, -d * 0.28], ESTRUTURA),
        C("barra", 0.028, w * 0.98, [0, h * 0.55, -d * 0.16], cor, [0, 0, Math.PI / 2]),
        B("banco", [0.32, 0.12, d * 0.42], [0, h * 0.2, d * 0.12], cor),
      ];

    case "halteres": {
      const pares = Math.max(4, Math.min(10, Math.round(w / 0.32)));
      const passo = (w * 0.92) / pares;
      return [
        B("base", [w, 0.1, d], [0, 0.05, 0], ESTRUTURA),
        B("prat1", [w, 0.08, d * 0.42], [0, h * 0.3, d * 0.18], ESCURO),
        B("prat2", [w, 0.08, d * 0.42], [0, h * 0.72, -d * 0.14], ESCURO),
        ...Array.from({ length: pares }, (_, i) => {
          const x = -w * 0.46 + passo * (i + 0.5);
          const esc = 0.05 + (i / pares) * 0.05;
          return (
            <group key={`h${i}`}>
              {C(`b${i}`, esc, 0.26, [x, h * 0.4, d * 0.18], i % 2 ? cor : METAL, [0, 0, Math.PI / 2])}
              {C(`t${i}`, esc * 0.9, 0.24, [x, h * 0.82, -d * 0.14], i % 2 ? METAL : cor, [0, 0, Math.PI / 2])}
            </group>
          );
        }),
      ];
    }

    case "anilhas":
      return [
        B("base", [w, 0.1, d], [0, 0.05, 0], ESTRUTURA),
        C("posteE", 0.05, h * 0.9, [-w * 0.26, h * 0.45, 0], METAL),
        C("posteD", 0.05, h * 0.9, [w * 0.26, h * 0.45, 0], METAL),
        ...[0, 1, 2].map((i) =>
          C(`aE${i}`, 0.22 - i * 0.03, 0.09, [-w * 0.26, 0.2 + i * 0.24, 0], i % 2 ? cor : ESCURO, [Math.PI / 2, 0, 0]),
        ),
        ...[0, 1, 2].map((i) =>
          C(`aD${i}`, 0.22 - i * 0.03, 0.09, [w * 0.26, 0.2 + i * 0.24, 0], i % 2 ? ESCURO : cor, [Math.PI / 2, 0, 0]),
        ),
      ];

    case "plataforma":
      return [
        B("piso", [w, 0.08, d], [0, 0.04, 0], PISO_MAT),
        B("centro", [w * 0.42, 0.09, d], [0, 0.045, 0], cor),
      ];

    case "funcional":
      return [
        B("turf", [w, 0.04, d], [0, 0.02, 0], cor),
        B("linha", [w * 0.06, 0.05, d * 0.92], [0, 0.025, 0], "#e2e8f0"),
      ];

    case "colchonete":
      return [
        B("mat", [w, 0.07, d], [0, 0.035, 0], cor),
        B("borda", [w * 0.96, 0.08, d * 0.06], [0, 0.04, -d * 0.44], "#e2e8f0"),
      ];

    case "saco":
      return [
        C("base", w * 0.45, 0.14, [0, 0.07, 0], ESTRUTURA),
        C("haste", 0.04, h * 0.28, [0, h * 0.2, 0], METAL),
        C("saco", w * 0.28, h * 0.62, [0, h * 0.62, 0], cor),
        C("topo", w * 0.28, 0.06, [0, h * 0.93, 0], ESCURO),
      ];

    default:
      return [B("vol", [w, h, d], [0, h / 2, 0], cor)];
  }
}
