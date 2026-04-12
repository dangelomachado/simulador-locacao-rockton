import { create } from 'zustand';
import { SimParams } from './engine/types';
import { DEFAULT_PARAMS } from './engine/constants';
import { FIDCParams, DEFAULT_FIDC_PARAMS } from './engine/fidc';

export interface Proposta {
  id: string;
  nome: string;
  cliente: string;
  data: string;
  params: SimParams;
}

interface SimStore {
  params: SimParams;
  cliente: string;
  qtdAcademias: number;
  propostas: Proposta[];
  fidcParams: FIDCParams;
  setParam: <K extends keyof SimParams>(key: K, value: SimParams[K]) => void;
  setParams: (partial: Partial<SimParams>) => void;
  setCliente: (nome: string) => void;
  setQtdAcademias: (qtd: number) => void;
  setFidcParam: <K extends keyof FIDCParams>(key: K, value: FIDCParams[K]) => void;
  setFidcParams: (partial: Partial<FIDCParams>) => void;
  reset: () => void;
  salvarProposta: (nome: string) => void;
  carregarProposta: (id: string) => void;
  excluirProposta: (id: string) => void;
  loadFromStorage: () => void;
}

function loadJson<T>(key: string): T | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveJson(key: string, data: unknown) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(data));
}

function loadPropostas(): Proposta[] {
  return loadJson<Proposta[]>('rockton_propostas') ?? [];
}

function savePropostas(propostas: Proposta[]) {
  saveJson('rockton_propostas', propostas);
}

export const useSimStore = create<SimStore>((set, get) => ({
  params: { ...DEFAULT_PARAMS },
  cliente: '',
  qtdAcademias: 1,
  propostas: [],
  fidcParams: { ...DEFAULT_FIDC_PARAMS },
  setParam: (key, value) => {
    const updated = { ...get().params, [key]: value };
    saveJson('rockton_params', updated);
    set({ params: updated });
  },
  setParams: (partial) => {
    const updated = { ...get().params, ...partial };
    saveJson('rockton_params', updated);
    set({ params: updated });
  },
  setCliente: (nome) => {
    saveJson('rockton_cliente', nome);
    set({ cliente: nome });
  },
  setQtdAcademias: (qtd) => {
    saveJson('rockton_qtdAcademias', qtd);
    set({ qtdAcademias: qtd });
  },
  setFidcParam: (key, value) => {
    const updated = { ...get().fidcParams, [key]: value };
    saveJson('rockton_fidc', updated);
    set({ fidcParams: updated });
  },
  setFidcParams: (partial) => {
    const updated = { ...get().fidcParams, ...partial };
    saveJson('rockton_fidc', updated);
    set({ fidcParams: updated });
  },
  reset: () => {
    saveJson('rockton_params', DEFAULT_PARAMS);
    saveJson('rockton_cliente', '');
    set({ params: { ...DEFAULT_PARAMS }, cliente: '' });
  },
  salvarProposta: (nome) => {
    const { params, cliente, propostas } = get();
    const nova: Proposta = {
      id: Date.now().toString(),
      nome,
      cliente,
      data: new Date().toLocaleDateString('pt-BR'),
      params: { ...params },
    };
    const updated = [nova, ...propostas];
    savePropostas(updated);
    set({ propostas: updated });
  },
  carregarProposta: (id) => {
    const { propostas } = get();
    const p = propostas.find((x) => x.id === id);
    if (p) set({ params: { ...p.params }, cliente: p.cliente });
  },
  excluirProposta: (id) => {
    const updated = get().propostas.filter((x) => x.id !== id);
    savePropostas(updated);
    set({ propostas: updated });
  },
  loadFromStorage: () => {
    const savedParams = loadJson<SimParams>('rockton_params');
    const savedCliente = loadJson<string>('rockton_cliente');
    const savedQtd = loadJson<number>('rockton_qtdAcademias');
    const savedFidc = loadJson<FIDCParams>('rockton_fidc');
    set({
      propostas: loadPropostas(),
      ...(savedParams ? { params: { ...DEFAULT_PARAMS, ...savedParams } } : {}),
      ...(savedCliente ? { cliente: savedCliente } : {}),
      ...(savedQtd ? { qtdAcademias: savedQtd } : {}),
      ...(savedFidc ? { fidcParams: { ...DEFAULT_FIDC_PARAMS, ...savedFidc } } : {}),
    });
  },
}));
