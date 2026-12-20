import type { Color, PieceSymbol, Square } from 'chess.js';

export type PromotionPiece = 'q' | 'r' | 'b' | 'n';

export type GameStatus =
  | { kind: 'playing'; inCheck: boolean; turn: Color }
  | { kind: 'checkmate'; winner: Color }
  | { kind: 'stalemate' }
  | { kind: 'draw'; reason: 'insufficient_material' | 'threefold_repetition' | 'fifty_move' };

export interface PieceOnSquare {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

export interface MoveRecord {
  index: number; // 0-based ply index
  san: string;
  from: Square;
  to: Square;
  color: Color;
  piece: PieceSymbol;
  captured?: PieceSymbol;
  promotion?: PieceSymbol;
  flags: string;
  fenAfter: string;
}

export interface MovePair {
  moveNumber: number;
  white: MoveRecord;
  black?: MoveRecord;
}

export interface CapturedSummary {
  byWhite: PieceSymbol[]; // black pieces captured by white
  byBlack: PieceSymbol[]; // white pieces captured by black
  materialDiff: number; // positive = white leads, negative = black leads
}

export interface GameSnapshot {
  fen: string;
  pgn: string;
  turn: Color;
  status: GameStatus;
  board: PieceOnSquare[];
  history: MoveRecord[];
  movePairs: MovePair[];
  lastMove: { from: Square; to: Square } | null;
  checkedKingSquare: Square | null;
  captured: CapturedSummary;
  canUndo: boolean;
}
