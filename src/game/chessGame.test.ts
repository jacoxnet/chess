import { describe, expect, it } from 'vitest';
import { ChessGame, formatStatusText } from './chessGame';

describe('ChessGame', () => {
  it('starts from the standard initial position', () => {
    const game = new ChessGame();
    const snap = game.getSnapshot();

    expect(snap.turn).toBe('w');
    expect(snap.board).toHaveLength(32);
    expect(snap.status).toEqual({ kind: 'playing', inCheck: false, turn: 'w' });
    expect(snap.canUndo).toBe(false);
    expect(snap.captured.materialDiff).toBe(0);
    expect(game.getLegalTargetsFrom('e2').sort()).toEqual(['e3', 'e4']);
  });

  it('tracks moves, move pairs, and undo', () => {
    const game = new ChessGame();
    expect(game.move('e2', 'e4')).not.toBeNull();
    expect(game.move('e7', 'e5')).not.toBeNull();

    let snap = game.getSnapshot();
    expect(snap.movePairs).toHaveLength(1);
    expect(snap.movePairs[0].white.san).toBe('e4');
    expect(snap.movePairs[0].black?.san).toBe('e5');
    expect(snap.lastMove).toEqual({ from: 'e7', to: 'e5' });
    expect(snap.canUndo).toBe(true);

    game.undo();
    snap = game.getSnapshot();
    expect(snap.turn).toBe('b');
    expect(snap.history).toHaveLength(1);
    expect(snap.lastMove).toEqual({ from: 'e2', to: 'e4' });
  });

  it('rejects illegal moves', () => {
    const game = new ChessGame();
    expect(game.move('e2', 'e5')).toBeNull();
    expect(game.move('e7', 'e5')).toBeNull(); // wrong turn
    expect(game.getSnapshot().history).toHaveLength(0);
  });

  it('handles captures and material advantage', () => {
    const game = new ChessGame();
    game.move('e2', 'e4');
    game.move('d7', 'd5');
    game.move('e4', 'd5');

    const snap = game.getSnapshot();
    expect(snap.captured.byWhite).toEqual(['p']);
    expect(snap.captured.byBlack).toEqual([]);
    expect(snap.captured.materialDiff).toBe(1);
  });

  it('supports castling (kingside)', () => {
    const game = new ChessGame(
      'rnbqk2r/ppppbppp/5n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4',
    );
    expect(game.getLegalTargetsFrom('e1')).toContain('g1');
    const move = game.move('e1', 'g1');
    expect(move?.san).toBe('O-O');
    const snap = game.getSnapshot();
    expect(snap.board.find((p) => p.square === 'g1')?.type).toBe('k');
    expect(snap.board.find((p) => p.square === 'f1')?.type).toBe('r');
  });

  it('supports en passant', () => {
    const game = new ChessGame();
    game.move('e2', 'e4');
    game.move('a7', 'a6');
    game.move('e4', 'e5');
    game.move('d7', 'd5');

    expect(game.getLegalTargetsFrom('e5')).toContain('d6');
    const move = game.move('e5', 'd6');
    expect(move?.flags).toContain('e');
    expect(game.getSnapshot().captured.byWhite).toEqual(['p']);
  });

  it('detects and executes pawn promotion', () => {
    const game = new ChessGame('7k/P7/8/8/8/8/8/7K w - - 0 1');
    expect(game.isPromotionMove('a7', 'a8')).toBe(true);
    expect(game.move('a7', 'a8', 'q')?.san).toBe('a8=Q+');
    const snap = game.getSnapshot();
    expect(snap.board.find((p) => p.square === 'a8')?.type).toBe('q');
    expect(snap.checkedKingSquare).toBe('h8');
  });

  it('detects checkmate (Fool’s Mate)', () => {
    const game = new ChessGame();
    game.move('f2', 'f3');
    game.move('e7', 'e5');
    game.move('g2', 'g4');
    game.move('d8', 'h4');

    const snap = game.getSnapshot();
    expect(snap.status).toEqual({ kind: 'checkmate', winner: 'b' });
    expect(snap.checkedKingSquare).toBe('e1');
    expect(formatStatusText(snap.status)).toBe('Checkmate — Black wins');
  });

  it('detects stalemate', () => {
    const game = new ChessGame('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
    const snap = game.getSnapshot();
    expect(snap.status).toEqual({ kind: 'stalemate' });
    expect(formatStatusText(snap.status)).toBe('Draw — Stalemate');
  });

  it('detects insufficient material draw', () => {
    const game = new ChessGame('7k/8/8/8/8/8/8/7K w - - 0 1');
    const snap = game.getSnapshot();
    expect(snap.status).toEqual({ kind: 'draw', reason: 'insufficient_material' });
  });
});
