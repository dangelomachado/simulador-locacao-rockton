import { create } from 'zustand';
import { ProjetoInput } from './types';

export const DEFAULT_PROJETO: ProjetoInput = {
  cliente: '',
  segmento: 'academia',
  unidades: 800,
  largura: 14,
  comprimento: 24,
  peDireito: 3.2,
  apoioPct: 12,
  perfil: 'equilibrado',
  nivel: 'completo',
};

interface ProjetoStore {
  input: ProjetoInput;
  /** quantidades editadas manualmente, por id de equipamento */
  overrides: Record<string, number>;
  setCampo: <K extends keyof ProjetoInput>(key: K, value: ProjetoInput[K]) => void;
  setOverride: (id: string, qtd: number) => void;
  limparOverrides: () => void;
  reset: () => void;
  loadFromStorage: () => void;
}

const KEY_INPUT = 'rockton_projeto_input';
const KEY_OVERRIDES = 'rockton_projeto_overrides';

function save(key: string, data: unknown) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    /* quota cheia ou storage bloqueado: projeto segue apenas em memoria */
  }
}

function load<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export const useProjetoStore = create<ProjetoStore>((set, get) => ({
  input: { ...DEFAULT_PROJETO },
  overrides: {},
  setCampo: (key, value) => {
    const input = { ...get().input, [key]: value };
    save(KEY_INPUT, input);
    // mudar premissas invalida os ajustes manuais do mix anterior
    const zeraOverrides =
      key === 'segmento' || key === 'perfil' || key === 'nivel' || key === 'unidades';
    if (zeraOverrides) save(KEY_OVERRIDES, {});
    set(zeraOverrides ? { input, overrides: {} } : { input });
  },
  setOverride: (id, qtd) => {
    const overrides = { ...get().overrides, [id]: Math.max(0, Math.round(qtd)) };
    save(KEY_OVERRIDES, overrides);
    set({ overrides });
  },
  limparOverrides: () => {
    save(KEY_OVERRIDES, {});
    set({ overrides: {} });
  },
  reset: () => {
    save(KEY_INPUT, DEFAULT_PROJETO);
    save(KEY_OVERRIDES, {});
    set({ input: { ...DEFAULT_PROJETO }, overrides: {} });
  },
  loadFromStorage: () => {
    const input = load<ProjetoInput>(KEY_INPUT);
    const overrides = load<Record<string, number>>(KEY_OVERRIDES);
    set({
      ...(input ? { input: { ...DEFAULT_PROJETO, ...input } } : {}),
      ...(overrides ? { overrides } : {}),
    });
  },
}));
