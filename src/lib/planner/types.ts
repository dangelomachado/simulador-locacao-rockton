/**
 * Modelo de dominio do Projetista Rockton — dimensionamento de academia
 * a partir da area disponivel e do publico atendido.
 *
 * Convencao de eixos (compartilhada entre planta 2D e cena 3D):
 *   x -> largura do salao   (0 .. sala.largura)
 *   z -> comprimento/fundo  (0 .. sala.comprimento)
 *   y -> altura             (0 .. sala.peDireito)
 */

export type Segmento =
  | 'academia'
  | 'condominio'
  | 'hotel'
  | 'corporativo'
  | 'clube'
  | 'studio';

export type Zona =
  | 'cardio'
  | 'musculacao'
  | 'peso-livre'
  | 'funcional'
  | 'alongamento';

export type Perfil = 'equilibrado' | 'forca' | 'cardio' | 'funcional';

export type Nivel = 'essencial' | 'completo' | 'premium';

export type Linha = 'CARDIO' | 'FLOW' | 'STAGE' | 'FORGE' | 'ACESSORIOS';

/** Primitiva usada para desenhar o equipamento em 2D e 3D */
export type Forma =
  | 'esteira'
  | 'bike'
  | 'bike-horizontal'
  | 'eliptico'
  | 'remo'
  | 'escada'
  | 'maquina'
  | 'maquina-alta'
  | 'crossover'
  | 'legpress'
  | 'banco'
  | 'rack'
  | 'smith'
  | 'halteres'
  | 'anilhas'
  | 'plataforma'
  | 'funcional'
  | 'colchonete'
  | 'saco';

export interface Equipamento {
  id: string;
  nome: string;
  linha: Linha;
  zona: Zona;
  forma: Forma;
  /** dimensoes fisicas do equipamento, em metros */
  largura: number;
  profundidade: number;
  altura: number;
  /** folga operacional exigida ao redor (m) — area de uso + circulacao */
  folgaLateral: number;
  folgaFrontal: number;
  /** preco de tabela (bruto) por unidade, em R$ */
  precoTabela: number;
  /** usuarios simultaneos atendidos por unidade */
  postos: number;
  /** ordem de entrada no mix: menor = mais essencial */
  prioridade: number;
  /** peso relativo dentro da zona (0..1, normalizado em runtime) */
  peso: number;
  /** nivel minimo de projeto em que o item aparece */
  nivelMin: Nivel;
  /** itens de apoio (postos = 0) entram no projeto nesta quantidade fixa */
  qtdMin: number;
  qtdMax: number;
  /** segmentos em que o item nao deve ser sugerido */
  excluirEm?: Segmento[];
}

export interface ProjetoInput {
  cliente: string;
  segmento: Segmento;
  /** alunos | apartamentos | quartos | colaboradores | associados */
  unidades: number;
  largura: number;
  comprimento: number;
  peDireito: number;
  /** % da area bruta reservada a recepcao, vestiario e circulacao principal */
  apoioPct: number;
  perfil: Perfil;
  nivel: Nivel;
}

export interface Demanda {
  /** rotulo do campo "unidades" para o segmento escolhido */
  rotuloUnidade: string;
  usuariosAtivos: number;
  usuariosDia: number;
  picoSimultaneo: number;
  /** postos exigidos pela demanda (com folga de conforto) */
  postosDemanda: number;
  /** postos que a area comporta */
  postosArea: number;
  /** postos efetivamente dimensionados */
  postosAlvo: number;
  restricao: 'area' | 'demanda' | 'equilibrado';
  areaBruta: number;
  areaApoio: number;
  areaTreino: number;
  m2PorPosto: number;
}

export interface ItemProjeto {
  equipamento: Equipamento;
  qtd: number;
  postos: number;
  precoTabela: number;
  precoVenda: number;
  custo: number;
  areaOcupada: number;
}

export interface PecaPosicionada {
  key: string;
  equipamentoId: string;
  nome: string;
  zona: Zona;
  forma: Forma;
  /** centro da peca, em metros */
  x: number;
  z: number;
  largura: number;
  profundidade: number;
  altura: number;
  /** true quando a peca foi girada 90 graus para caber */
  girado: boolean;
}

export interface ZonaLayout {
  zona: Zona;
  z0: number;
  z1: number;
  pecas: number;
  postos: number;
}

export interface Layout {
  sala: { largura: number; comprimento: number; peDireito: number };
  /** faixa util efetivamente ocupada pelo treino */
  util: { x0: number; x1: number; z0: number; z1: number };
  pecas: PecaPosicionada[];
  zonas: ZonaLayout[];
  /** m2 fisicamente cobertos por equipamento (sem folga) */
  areaEquipamentos: number;
  /** m2 cobertos por equipamento + folga operacional */
  areaOcupada: number;
  ocupacaoPct: number;
  sobraComprimento: number;
}

export interface ProjetoResult {
  input: ProjetoInput;
  demanda: Demanda;
  itens: ItemProjeto[];
  layout: Layout;
  postosEntregues: number;
  totalPecas: number;
  totalTabela: number;
  totalVenda: number;
  totalCusto: number;
  porLinha: { linha: Linha; qtd: number; venda: number; custo: number }[];
  porZona: { zona: Zona; qtd: number; postos: number; venda: number }[];
  alertas: string[];
  /** itens removidos do mix ideal por falta de espaco */
  cortados: { nome: string; qtd: number }[];
}
