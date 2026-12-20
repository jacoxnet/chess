import type { Square } from 'chess.js';

export type GameMode = 'pvp' | 'ai';

export type DifficultyId = 'easy' | 'medium' | 'hard';

export interface DifficultyPreset {
  id: DifficultyId;
  label: string;
  description: string;
  maxIterations: number;
  maxTimeMs: number;
  explorationC: number;
  priorWeight: number;
}

export const DIFFICULTY_PRESETS: Record<DifficultyId, DifficultyPreset> = {
  easy: {
    id: 'easy',
    label: 'Easy',
    description: 'Fast search (~250 sims)',
    maxIterations: 250,
    maxTimeMs: 450,
    explorationC: 1.5,
    priorWeight: 0.35,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced (~900 sims)',
    maxIterations: 900,
    maxTimeMs: 1200,
    explorationC: 1.25,
    priorWeight: 0.55,
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    description: 'Deeper search (~2,500 sims)',
    maxIterations: 2500,
    maxTimeMs: 2800,
    explorationC: 1.15,
    priorWeight: 0.7,
  },
};

export interface EngineStats {
  iterations: number;
  nodes: number;
  elapsedMs: number;
  nodesPerSec: number;
  winRate: number; // [0, 1] from side-to-move perspective
  evalCp: number; // centipawns from White perspective
  bestMoveSan: string;
  bestMoveFrom: Square;
  bestMoveTo: Square;
  bestMovePromotion?: 'q' | 'r' | 'b' | 'n';
  pv: string[];
}

export type WorkerRequest =
  | {
      type: 'search';
      requestId: number;
      fen: string;
      preset: DifficultyPreset;
    }
  | { type: 'cancel'; requestId: number }
  | { type: 'reset' };

export type WorkerResponse =
  | { type: 'progress'; requestId: number; stats: EngineStats }
  | { type: 'done'; requestId: number; stats: EngineStats }
  | { type: 'error'; requestId: number; message: string };
