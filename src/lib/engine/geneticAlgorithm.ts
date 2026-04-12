import { SimParams, SimResult } from './types';
import { calcFull } from './calcFull';

const PRAZOS = [12, 24, 36, 48, 60, 72, 80];

interface Gene {
  key: string;
  min: number;
  max: number;
  step: number;
  discrete?: number[];
}

const GENES: Gene[] = [
  { key: 'prazo', min: 12, max: 80, step: 12, discrete: PRAZOS },
  { key: 'fator', min: 2, max: 6, step: 0.1 },
  { key: 'sinal', min: 0, max: 30, step: 1 },
  { key: 'adesao', min: 0, max: 5, step: 0.5 },
  { key: 'reajuste', min: 0, max: 12, step: 0.5 },
  { key: 'addon', min: 0, max: 5000, step: 500 },
  { key: 'residual', min: 5, max: 30, step: 1 },
  { key: 'manut', min: 0.5, max: 2, step: 0.1 },
  { key: 'capital', min: 10, max: 22, step: 0.5 },
];

export interface GAConstraints {
  maxMens: number;
  maxPayback: number;
  maxUpfront: number;
}

export type GAObjective = 'vpl' | 'margem' | 'tir' | 'balance';

export interface GAConfig {
  pop: number;
  gens: number;
  elite: number;
  mutation: number;
  tourn: number;
}

export const DEFAULT_GA_CONFIG: GAConfig = {
  pop: 200,
  gens: 150,
  elite: 10,
  mutation: 0.15,
  tourn: 5,
};

interface Individual {
  genes: Record<string, number>;
  score: number;
  result: SimResult;
}

function randomGene(gene: Gene): number {
  if (gene.discrete) {
    return gene.discrete[Math.floor(Math.random() * gene.discrete.length)];
  }
  const steps = Math.round((gene.max - gene.min) / gene.step);
  return gene.min + Math.floor(Math.random() * (steps + 1)) * gene.step;
}

function clampGene(gene: Gene, val: number): number {
  if (gene.discrete) {
    // Find closest discrete value
    return gene.discrete.reduce((prev, curr) =>
      Math.abs(curr - val) < Math.abs(prev - val) ? curr : prev
    );
  }
  const clamped = Math.max(gene.min, Math.min(gene.max, val));
  return Math.round(clamped / gene.step) * gene.step;
}

function toParams(baseParams: SimParams, genes: Record<string, number>): SimParams {
  return { ...baseParams, ...genes } as SimParams;
}

function fitness(
  ind: Record<string, number>,
  baseParams: SimParams,
  constraints: GAConstraints,
  objective: GAObjective,
): { score: number; result: SimResult } {
  const r = calcFull(toParams(baseParams, ind));
  let penalty = 0;

  if (constraints.maxMens > 0 && r.mensTotalM1 > constraints.maxMens) {
    penalty += ((r.mensTotalM1 - constraints.maxMens) / 1000) * 50;
  }
  if (constraints.maxPayback > 0 && r.payback > constraints.maxPayback) {
    penalty += (r.payback - constraints.maxPayback) * 20;
  }
  const upfront = r.sinalCliente + r.taxaAdesao;
  if (constraints.maxUpfront > 0 && upfront > constraints.maxUpfront) {
    penalty += ((upfront - constraints.maxUpfront) / 1000) * 30;
  }
  if (r.vpl < 0) {
    penalty += Math.abs(r.vpl) / 10000;
  }

  // Adesão max 5%
  if (ind.adesao > 5) penalty += (ind.adesao - 5) * 100;

  let score = 0;
  switch (objective) {
    case 'vpl':
      score = r.vpl / 10000;
      break;
    case 'margem':
      score = r.margemLiq * 2;
      break;
    case 'tir':
      score = r.tirAnual * 200;
      break;
    case 'balance':
      score = 0.4 * (r.vpl / 10000) + 0.3 * (r.margemLiq * 2) + 0.3 * (r.tirAnual * 200);
      break;
  }

  // Bônus
  if (constraints.maxMens <= 0 || r.mensTotalM1 <= constraints.maxMens) score += 5;
  if (constraints.maxPayback <= 0 || r.payback <= constraints.maxPayback) score += 10;
  if (constraints.maxUpfront <= 0 || upfront <= constraints.maxUpfront) score += 5;
  if (r.margemBruta >= 30) score += 5;

  return { score: score - penalty, result: r };
}

function crossover(a: Record<string, number>, b: Record<string, number>): Record<string, number> {
  const child: Record<string, number> = {};
  for (const gene of GENES) {
    if (gene.discrete) {
      child[gene.key] = Math.random() < 0.5 ? a[gene.key] : b[gene.key];
    } else {
      const w = Math.random();
      child[gene.key] = clampGene(gene, w * a[gene.key] + (1 - w) * b[gene.key]);
    }
  }
  return child;
}

function mutate(genes: Record<string, number>, rate: number): Record<string, number> {
  const result = { ...genes };
  for (const gene of GENES) {
    if (Math.random() < rate) {
      if (gene.discrete) {
        result[gene.key] = randomGene(gene);
      } else {
        const range = gene.max - gene.min;
        const delta = (Math.random() * 2 - 1) * 0.3 * range;
        result[gene.key] = clampGene(gene, result[gene.key] + delta);
      }
    }
  }
  return result;
}

function tournament(pop: Individual[], size: number): Individual {
  let best = pop[Math.floor(Math.random() * pop.length)];
  for (let i = 1; i < size; i++) {
    const candidate = pop[Math.floor(Math.random() * pop.length)];
    if (candidate.score > best.score) best = candidate;
  }
  return best;
}

export interface GAProgress {
  generation: number;
  bestScore: number;
  bestResult: SimResult;
  bestGenes: Record<string, number>;
}

export function runGA(
  baseParams: SimParams,
  constraints: GAConstraints,
  objective: GAObjective,
  config: GAConfig = DEFAULT_GA_CONFIG,
  onProgress?: (progress: GAProgress) => void,
): GAProgress {
  // Initialize population
  let pop: Individual[] = [];

  // Seed: individual 0 = current UI params
  const seedGenes: Record<string, number> = {};
  for (const gene of GENES) {
    seedGenes[gene.key] = (baseParams as unknown as Record<string, number>)[gene.key] ?? gene.min;
  }
  const seedFit = fitness(seedGenes, baseParams, constraints, objective);
  pop.push({ genes: seedGenes, score: seedFit.score, result: seedFit.result });

  // Rest is random
  for (let i = 1; i < config.pop; i++) {
    const genes: Record<string, number> = {};
    for (const gene of GENES) {
      genes[gene.key] = randomGene(gene);
    }
    const fit = fitness(genes, baseParams, constraints, objective);
    pop.push({ genes, score: fit.score, result: fit.result });
  }

  let bestEver = pop.reduce((a, b) => a.score > b.score ? a : b);

  for (let gen = 0; gen < config.gens; gen++) {
    // Sort by score descending
    pop.sort((a, b) => b.score - a.score);

    const newPop: Individual[] = [];

    // Elitism
    for (let i = 0; i < config.elite && i < pop.length; i++) {
      newPop.push(pop[i]);
    }

    // Fill rest with crossover + mutation
    while (newPop.length < config.pop) {
      const parent1 = tournament(pop, config.tourn);
      const parent2 = tournament(pop, config.tourn);
      let childGenes = crossover(parent1.genes, parent2.genes);
      childGenes = mutate(childGenes, config.mutation);
      const fit = fitness(childGenes, baseParams, constraints, objective);
      newPop.push({ genes: childGenes, score: fit.score, result: fit.result });
    }

    pop = newPop;

    const genBest = pop.reduce((a, b) => a.score > b.score ? a : b);
    if (genBest.score > bestEver.score) {
      bestEver = genBest;
    }

    if (onProgress && gen % 10 === 0) {
      onProgress({
        generation: gen,
        bestScore: bestEver.score,
        bestResult: bestEver.result,
        bestGenes: bestEver.genes,
      });
    }
  }

  const finalProgress: GAProgress = {
    generation: config.gens,
    bestScore: bestEver.score,
    bestResult: bestEver.result,
    bestGenes: bestEver.genes,
  };

  onProgress?.(finalProgress);
  return finalProgress;
}
