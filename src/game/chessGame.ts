import { Chess, type Color, type Move, type PieceSymbol, type Square } from 'chess.js';
import type {
  CapturedSummary,
  GameSnapshot,
  GameStatus,
  MovePair,
  MoveRecord,
  PieceOnSquare,
  PromotionPiece,
} from './types';

export const PIECE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
};

const CAPTURE_SORT_ORDER: Record<PieceSymbol, number> = {
  q: 0,
  r: 1,
  b: 2,
  n: 3,
  p: 4,
  k: 5,
};

export const INITIAL_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

export class ChessGame {
  private chess: Chess;

  constructor(fen?: string) {
    this.chess = fen ? new Chess(fen) : new Chess();
  }

  reset(): GameSnapshot {
    this.chess.reset();
    return this.getSnapshot();
  }

  loadFen(fen: string): GameSnapshot {
    this.chess.load(fen);
    return this.getSnapshot();
  }

  getFen(): string {
    return this.chess.fen();
  }

  getTurn(): Color {
    return this.chess.turn();
  }

  getLegalMovesFrom(square: Square): Move[] {
    return this.chess.moves({ square, verbose: true });
  }

  getLegalTargetsFrom(square: Square): Square[] {
    const targets = new Set<Square>();
    for (const move of this.getLegalMovesFrom(square)) {
      targets.add(move.to);
    }
    return Array.from(targets);
  }

  isPromotionMove(from: Square, to: Square): boolean {
    const moves = this.getLegalMovesFrom(from);
    return moves.some((move) => move.to === to && move.promotion !== undefined);
  }

  move(from: Square, to: Square, promotion?: PromotionPiece): Move | null {
    try {
      const result = this.chess.move({
        from,
        to,
        promotion,
      });
      return result ?? null;
    } catch {
      return null;
    }
  }

  undo(): Move | null {
    return this.chess.undo();
  }

  getSnapshot(): GameSnapshot {
    const board = this.buildBoard();
    const rawHistory = this.chess.history({ verbose: true });
    const history: MoveRecord[] = rawHistory.map((m, index) => ({
      index,
      san: m.san,
      from: m.from,
      to: m.to,
      color: m.color,
      piece: m.piece,
      captured: m.captured,
      promotion: m.promotion,
      flags: m.flags,
      fenAfter: m.after,
    }));

    const movePairs = this.buildMovePairs(history);
    const last = history.length > 0 ? history[history.length - 1] : null;
    const status = this.computeStatus();
    const checkedKingSquare =
      status.kind === 'playing' && status.inCheck
        ? this.findKingSquare(board, this.chess.turn())
        : status.kind === 'checkmate'
          ? this.findKingSquare(board, this.chess.turn())
          : null;

    return {
      fen: this.chess.fen(),
      pgn: this.chess.pgn(),
      turn: this.chess.turn(),
      status,
      board,
      history,
      movePairs,
      lastMove: last ? { from: last.from, to: last.to } : null,
      checkedKingSquare,
      captured: this.computeCaptured(board),
      canUndo: history.length > 0,
    };
  }

  private buildBoard(): PieceOnSquare[] {
    const grid = this.chess.board();
    const pieces: PieceOnSquare[] = [];
    for (const row of grid) {
      for (const cell of row) {
        if (cell) {
          pieces.push({
            square: cell.square,
            type: cell.type,
            color: cell.color,
          });
        }
      }
    }
    return pieces;
  }

  private buildMovePairs(history: MoveRecord[]): MovePair[] {
    const pairs: MovePair[] = [];
    for (let i = 0; i < history.length; i += 2) {
      pairs.push({
        moveNumber: Math.floor(i / 2) + 1,
        white: history[i],
        black: history[i + 1],
      });
    }
    return pairs;
  }

  private computeStatus(): GameStatus {
    if (this.chess.isCheckmate()) {
      const winner: Color = this.chess.turn() === 'w' ? 'b' : 'w';
      return { kind: 'checkmate', winner };
    }
    if (this.chess.isStalemate()) {
      return { kind: 'stalemate' };
    }
    if (this.chess.isInsufficientMaterial()) {
      return { kind: 'draw', reason: 'insufficient_material' };
    }
    if (this.chess.isThreefoldRepetition()) {
      return { kind: 'draw', reason: 'threefold_repetition' };
    }
    if (this.chess.isDraw()) {
      return { kind: 'draw', reason: 'fifty_move' };
    }
    return {
      kind: 'playing',
      inCheck: this.chess.isCheck(),
      turn: this.chess.turn(),
    };
  }

  private findKingSquare(board: PieceOnSquare[], color: Color): Square | null {
    const king = board.find((p) => p.type === 'k' && p.color === color);
    return king ? king.square : null;
  }

  private computeCaptured(board: PieceOnSquare[]): CapturedSummary {
    const startCounts: Record<PieceSymbol, number> = {
      p: 8,
      n: 2,
      b: 2,
      r: 2,
      q: 1,
      k: 1,
    };
    const remaining: Record<Color, Record<PieceSymbol, number>> = {
      w: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
      b: { p: 0, n: 0, b: 0, r: 0, q: 0, k: 0 },
    };

    for (const p of board) {
      remaining[p.color][p.type] += 1;
    }

    const byWhite: PieceSymbol[] = [];
    const byBlack: PieceSymbol[] = [];
    let whiteMaterial = 0;
    let blackMaterial = 0;

    for (const type of ['q', 'r', 'b', 'n', 'p'] as PieceSymbol[]) {
      whiteMaterial += remaining.w[type] * PIECE_VALUES[type];
      blackMaterial += remaining.b[type] * PIECE_VALUES[type];

      const missingBlack = Math.max(0, startCounts[type] - remaining.b[type]);
      const missingWhite = Math.max(0, startCounts[type] - remaining.w[type]);

      for (let i = 0; i < missingBlack; i++) byWhite.push(type);
      for (let i = 0; i < missingWhite; i++) byBlack.push(type);
    }

    byWhite.sort((a, b) => CAPTURE_SORT_ORDER[a] - CAPTURE_SORT_ORDER[b]);
    byBlack.sort((a, b) => CAPTURE_SORT_ORDER[a] - CAPTURE_SORT_ORDER[b]);

    return {
      byWhite,
      byBlack,
      materialDiff: whiteMaterial - blackMaterial,
    };
  }
}

export const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] as const;
export const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'] as const;

export function toSquare(fileIndex: number, rankIndex: number): Square {
  return `${FILES[fileIndex]}${RANKS[rankIndex]}` as Square;
}

export function isLightSquare(fileIndex: number, rankIndex: number): boolean {
  return (fileIndex + rankIndex) % 2 === 0;
}

export function formatStatusText(status: GameStatus): string {
  switch (status.kind) {
    case 'playing': {
      const side = status.turn === 'w' ? 'White' : 'Black';
      return status.inCheck ? `${side} to move — Check!` : `${side} to move`;
    }
    case 'checkmate':
      return `Checkmate — ${status.winner === 'w' ? 'White' : 'Black'} wins`;
    case 'stalemate':
      return 'Draw — Stalemate';
    case 'draw':
      if (status.reason === 'insufficient_material') {
        return 'Draw — Insufficient material';
      }
      if (status.reason === 'threefold_repetition') {
        return 'Draw — Threefold repetition';
      }
      return 'Draw — 50-move rule';
  }
}
