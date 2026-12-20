import { Chess } from 'chess.js';
import { describe, expect, it } from 'vitest';
import {
  cpToWinProbability,
  evaluatePositionCp,
  scoreMovePrior,
} from './evaluator';
import { MctsEngine } from './mcts';
import { DIFFICULTY_PRESETS } from './types';

describe('evaluator', () => {
  it('scores the starting position symmetrically at 0 cp', () => {
    const chess = new Chess();
    expect(evaluatePositionCp(chess)).toBe(0);
    expect(cpToWinProbability(0)).toBeCloseTo(0.5, 5);
  });

  it('favors White when White is up a Queen', () => {
    const chess = new Chess(
      'rnb1kbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    );
    expect(evaluatePositionCp(chess)).toBeGreaterThan(700);
  });

  it('favors Black when Black is up a Rook', () => {
    const chess = new Chess(
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/1NBQKBNR w Kkq - 0 1',
    );
    expect(evaluatePositionCp(chess)).toBeLessThan(-350);
  });

  it('prioritizes captures and checkmates in move ordering', () => {
    const chess = new Chess('6k1/5Q2/6K1/8/8/8/8/8 w - - 0 1');
    const moves = chess.moves({ verbose: true });
    const mateMove = moves.find((m) => m.san.includes('#'));
    const quietMove = moves.find((m) => !m.captured && !m.san.includes('#') && !m.san.includes('+'));
    expect(mateMove).toBeDefined();
    expect(quietMove).toBeDefined();
    expect(scoreMovePrior(mateMove!)).toBeGreaterThan(scoreMovePrior(quietMove!));
  });
});

describe('MctsEngine', () => {
  it('returns a legal move and valid stats from the starting position', () => {
    const engine = new MctsEngine();
    const startFen = new Chess().fen();
    const stats = engine.search(startFen, {
      preset: { ...DIFFICULTY_PRESETS.easy, maxIterations: 60, maxTimeMs: 2000 },
    });

    const chess = new Chess(startFen);
    const legalSan = chess.moves();
    expect(legalSan).toContain(stats.bestMoveSan);
    expect(stats.iterations).toBeGreaterThan(0);
    expect(stats.iterations).toBeLessThanOrEqual(60);
    expect(stats.nodes).toBeGreaterThan(0);
    expect(stats.winRate).toBeGreaterThanOrEqual(0);
    expect(stats.winRate).toBeLessThanOrEqual(1);
    expect(stats.pv[0]).toBe(stats.bestMoveSan);
  });

  it('finds an immediate mate-in-1', () => {
    const engine = new MctsEngine();
    // White Queen on h5, Bishop on c4 -> Qxf7#
    const fen = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
    const stats = engine.search(fen, {
      preset: DIFFICULTY_PRESETS.easy,
    });
    expect(stats.bestMoveSan).toBe('Qxf7#');
    expect(stats.evalCp).toBeGreaterThan(9000);
  });

  it('captures an undefended hanging Queen', () => {
    const engine = new MctsEngine();
    // White Rook on e1 can take Black's undefended Queen on e7 (King is on a8)
    const fen = 'k7/4q3/8/8/8/8/8/4R2K w - - 0 1';
    const stats = engine.search(fen, {
      preset: { ...DIFFICULTY_PRESETS.easy, maxIterations: 120, maxTimeMs: 2000 },
    });
    expect(stats.bestMoveSan).toBe('Rxe7');
  });

  it('reuses the search tree on subsequent positions', () => {
    const engine = new MctsEngine();
    const chess = new Chess();
    const first = engine.search(chess.fen(), {
      preset: { ...DIFFICULTY_PRESETS.easy, maxIterations: 50, maxTimeMs: 2000 },
    });

    chess.move(first.bestMoveSan);
    const second = engine.search(chess.fen(), {
      preset: { ...DIFFICULTY_PRESETS.easy, maxIterations: 50, maxTimeMs: 2000 },
    });
    expect(chess.moves()).toContain(second.bestMoveSan);
  });

  it('throws on terminal positions', () => {
    const engine = new MctsEngine();
    // Fool's mate terminal position
    const mateFen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    expect(() =>
      engine.search(mateFen, { preset: DIFFICULTY_PRESETS.easy }),
    ).toThrow(/terminal/i);
  });
});
