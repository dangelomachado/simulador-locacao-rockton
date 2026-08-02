"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ZONA_COR, ZONA_LABEL } from "@/lib/planner/catalog";
import { ProjetoResult } from "@/lib/planner/types";
import { Peca3D } from "./Equip3D";

type Vista = "perspectiva" | "topo" | "frontal" | "lateral";

const VISTAS: { id: Vista; label: string }[] = [
  { id: "perspectiva", label: "Perspectiva" },
  { id: "topo", label: "Topo" },
  { id: "frontal", label: "Frontal" },
  { id: "lateral", label: "Lateral" },
];

interface Scene3DProps {
  projeto: ProjetoResult;
}

export function Scene3D({ projeto }: Scene3DProps) {
  const { layout } = projeto;
  const { largura: W, comprimento: L, peDireito: H } = layout.sala;
  const [vista, setVista] = useState<Vista>("perspectiva");
  const [paredes, setParedes] = useState(true);
  const [hover, setHover] = useState<string | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const guardarRenderer = useCallback((gl: THREE.WebGLRenderer | null) => {
    rendererRef.current = gl;
  }, []);

  const pecaHover = layout.pecas.find((p) => p.key === hover);

  function baixarPNG() {
    const gl = rendererRef.current;
    if (!gl) return;
    const link = document.createElement("a");
    const nome = projeto.input.cliente.trim() || "rockton";
    link.download = `projeto-3d-${nome.toLowerCase().replace(/\s+/g, "-")}.png`;
    link.href = gl.domElement.toDataURL("image/png");
    link.click();
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-gray-100">
        <h3 className="text-[11px] font-semibold text-gray-500 tracking-wide">
          Projeto 3D — {layout.pecas.length} equipamentos · pe-direito {H.toFixed(2)} m
        </h3>
        <div className="flex flex-wrap items-center gap-1">
          {VISTAS.map((v) => (
            <button
              key={v.id}
              onClick={() => setVista(v.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
                vista === v.id
                  ? "bg-blue-600 text-white"
                  : "text-gray-500 hover:bg-gray-100"
              }`}
            >
              {v.label}
            </button>
          ))}
          <button
            onClick={() => setParedes((p) => !p)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition ${
              paredes ? "bg-slate-800 text-white" : "text-gray-500 hover:bg-gray-100"
            }`}
          >
            Paredes
          </button>
          <button
            onClick={baixarPNG}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold text-gray-500 hover:bg-gray-100 transition"
          >
            Baixar PNG
          </button>
        </div>
      </div>

      <div className="relative h-[62vh] min-h-[420px] bg-gradient-to-b from-slate-100 to-slate-200">
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ preserveDrawingBuffer: true, antialias: true }}
          camera={{
            fov: 45,
            near: 0.1,
            far: 400,
            position: enquadrar("perspectiva", W, L, H),
          }}
          onPointerMissed={() => setHover(null)}
        >
          <color attach="background" args={["#eef2f7"]} />
          <fog attach="fog" args={["#eef2f7", Math.max(W, L) * 2, Math.max(W, L) * 5]} />

          <hemisphereLight args={["#ffffff", "#cbd5e1", 1.1]} />
          <ambientLight intensity={0.35} />
          <directionalLight
            position={[W * 0.8, H * 4, -L * 0.5]}
            intensity={1.5}
            castShadow
            shadow-mapSize={[2048, 2048]}
            shadow-camera-left={-Math.max(W, L)}
            shadow-camera-right={Math.max(W, L)}
            shadow-camera-top={Math.max(W, L)}
            shadow-camera-bottom={-Math.max(W, L)}
            shadow-camera-far={H * 10}
          />

          <Suspense fallback={null}>
            {/* origem no centro do salao para a orbita ficar natural */}
            <group position={[-W / 2, 0, -L / 2]}>
              <Piso projeto={projeto} />
              {paredes && <Paredes largura={W} comprimento={L} altura={H} />}
              {layout.pecas.map((p) => (
                <Peca3D
                  key={p.key}
                  peca={p}
                  destacado={hover === p.key}
                  onPointerOver={(e) => {
                    e.stopPropagation();
                    setHover(p.key);
                  }}
                  onPointerOut={() => setHover(null)}
                />
              ))}
            </group>
          </Suspense>

          <CameraRig vista={vista} largura={W} comprimento={L} altura={H} />
          <ExporRenderer aoMontar={guardarRenderer} />
          <OrbitControls
            makeDefault
            enableDamping
            dampingFactor={0.08}
            minDistance={2}
            maxDistance={Math.max(W, L) * 3}
            maxPolarAngle={Math.PI / 2 - 0.03}
          />
        </Canvas>

        {pecaHover && (
          <div className="absolute left-3 bottom-3 bg-slate-900/90 text-white rounded-lg px-3 py-2 pointer-events-none">
            <p className="text-xs font-semibold">{pecaHover.nome}</p>
            <p className="text-[10px] text-slate-300 font-mono">
              {pecaHover.largura.toFixed(2)} x {pecaHover.profundidade.toFixed(2)} x{" "}
              {pecaHover.altura.toFixed(2)} m · {ZONA_LABEL[pecaHover.zona]}
            </p>
          </div>
        )}

        <div className="absolute right-3 top-3 flex flex-col gap-1 bg-white/85 rounded-lg px-2.5 py-2 pointer-events-none">
          {projeto.porZona.map((z) => (
            <span key={z.zona} className="flex items-center gap-1.5 text-[10px] text-gray-600">
              <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: ZONA_COR[z.zona] }} />
              {ZONA_LABEL[z.zona]}
            </span>
          ))}
        </div>
      </div>

      <div className="px-4 py-2.5 bg-gray-50 border-t border-gray-100 text-[10px] text-gray-500">
        Arraste para girar · scroll para zoom · botao direito para deslocar. Volumes em
        escala real a partir das dimensoes de catalogo.
      </div>
    </div>
  );
}

function Piso({ projeto }: { projeto: ProjetoResult }) {
  const { largura: W, comprimento: L } = projeto.layout.sala;
  const apoio = L * (projeto.input.apoioPct / 100);

  return (
    <group>
      <mesh position={[W / 2, -0.05, L / 2]} receiveShadow>
        <boxGeometry args={[W, 0.1, L]} />
        <meshStandardMaterial color="#e7ebf1" roughness={0.9} />
      </mesh>

      {/* piso da area de apoio */}
      {apoio > 0.3 && (
        <mesh position={[W / 2, 0.006, apoio / 2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
          <planeGeometry args={[W, apoio]} />
          <meshStandardMaterial color="#cbd5e1" roughness={1} />
        </mesh>
      )}

      {/* marcacao das zonas de treino */}
      {projeto.layout.zonas.map((z) => (
        <mesh
          key={z.zona}
          position={[W / 2, 0.004, (z.z0 + z.z1) / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
          receiveShadow
        >
          <planeGeometry args={[W - 0.6, Math.max(0.5, z.z1 - z.z0 + 0.5)]} />
          <meshStandardMaterial
            color={ZONA_COR[z.zona]}
            transparent
            opacity={0.13}
            roughness={1}
          />
        </mesh>
      ))}
    </group>
  );
}

function Paredes({
  largura: W,
  comprimento: L,
  altura: H,
}: {
  largura: number;
  comprimento: number;
  altura: number;
}) {
  const esp = 0.12;
  const mat = (
    <meshStandardMaterial
      color="#f8fafc"
      transparent
      opacity={0.32}
      side={THREE.DoubleSide}
      roughness={0.95}
    />
  );

  return (
    <group>
      {/* fundo */}
      <mesh position={[W / 2, H / 2, L + esp / 2]} receiveShadow>
        <boxGeometry args={[W + esp * 2, H, esp]} />
        {mat}
      </mesh>
      {/* frente */}
      <mesh position={[W / 2, H / 2, -esp / 2]} receiveShadow>
        <boxGeometry args={[W + esp * 2, H, esp]} />
        {mat}
      </mesh>
      {/* laterais */}
      <mesh position={[-esp / 2, H / 2, L / 2]} receiveShadow>
        <boxGeometry args={[esp, H, L]} />
        {mat}
      </mesh>
      <mesh position={[W + esp / 2, H / 2, L / 2]} receiveShadow>
        <boxGeometry args={[esp, H, L]} />
        {mat}
      </mesh>

      {/* espelho na parede lateral esquerda */}
      <mesh position={[0.03, H * 0.5, L / 2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[L * 0.7, Math.min(2.1, H * 0.66)]} />
        <meshStandardMaterial
          color="#cfe0f5"
          side={THREE.DoubleSide}
          metalness={0.25}
          roughness={0.08}
          emissive="#dbeafe"
          emissiveIntensity={0.45}
        />
      </mesh>

      {/* rodape para dar leitura de volume */}
      <mesh position={[W / 2, 0.06, L]}>
        <boxGeometry args={[W, 0.12, 0.04]} />
        <meshStandardMaterial color="#94a3b8" />
      </mesh>
    </group>
  );
}

/** publica o renderer para fora do Canvas, para exportar a imagem */
function ExporRenderer({
  aoMontar,
}: {
  aoMontar: (gl: THREE.WebGLRenderer | null) => void;
}) {
  const gl = useThree((s) => s.gl);
  useEffect(() => {
    aoMontar(gl);
    return () => aoMontar(null);
  }, [gl, aoMontar]);
  return null;
}

/** reposiciona a camera e o alvo do orbit ao trocar de vista */
function CameraRig({
  vista,
  largura: W,
  comprimento: L,
  altura: H,
}: {
  vista: Vista;
  largura: number;
  comprimento: number;
  altura: number;
}) {
  const camera = useThree((s) => s.camera);
  const controls = useThree((s) => s.controls) as
    | { target: THREE.Vector3; update: () => void }
    | null;

  useEffect(() => {
    camera.position.set(...enquadrar(vista, W, L, H));
    if (controls) {
      controls.target.set(0, vista === "topo" ? 0 : H * 0.3, 0);
      controls.update();
    }
    camera.updateProjectionMatrix();
  }, [vista, camera, controls, W, L, H]);

  return null;
}

/** posicao de camera por vista, com o salao centrado na origem */
function enquadrar(
  vista: Vista,
  W: number,
  L: number,
  H: number,
): [number, number, number] {
  const maior = Math.max(W, L);
  switch (vista) {
    case "topo":
      return [0.001, maior * 1.12, 0.001];
    case "frontal":
      return [0, H * 0.7, L * 0.62 + maior * 0.35];
    case "lateral":
      return [W * 0.6 + maior * 0.4, H * 0.7, 0.001];
    default:
      return [maior * 0.58, maior * 0.5, maior * 0.72];
  }
}
