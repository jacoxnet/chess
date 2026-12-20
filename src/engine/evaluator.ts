import type { Chess, Color, Move, PieceSymbol } from 'chess.js';

/**
 * Tapered centipawn material values (middlegame / endgame).
 */
const MG_VALUE: Record<PieceSymbol, number> = {
  p: 82,
  n: 337,
  b: 365,
  r: 477,
  q: 1025,
  k: 0,
};

const EG_VALUE: Record<PieceSymbol, number> = {
  p: 94,
  n: 281,
  b: 297,
  r: 512,
  q: 936,
  k: 0,
};

const PHASE_WEIGHT: Record<PieceSymbol, number> = {
  p: 0,
  n: 1,
  b: 1,
  r: 2,
  q: 4,
  k: 0,
};

const TOTAL_PHASE = 24;

// Piece-square tables oriented from White's perspective (index 0 = a8, index 63 = h1)
const PAWN_MG = [
  0, 0, 0, 0, 0, 0, 0, 0,
  98, 134, 61, 95, 68, 126, 34, -11,
  -6, 7, 26, 31, 65, 56, 25, -20,
  -14, 13, 6, 21, 23, 12, 17, -23,
  -27, -2, -5, 12, 17, 6, 10, -25,
  -26, -4, -4, -10, 3, 3, 33, -12,
  -35, -1, -20, -23, -15, 24, 38, -22,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const PAWN_EG = [
  0, 0, 0, 0, 0, 0, 0, 0,
  178, 173, 158, 134, 147, 132, 165, 187,
  94, 100, 85, 67, 56, 53, 82, 84,
  32, 24, 13, 5, -2, 4, 17, 17,
  13, 9, -3, -7, -7, -8, 3, -1,
  4, 7, -6, 1, 0, -5, -1, -8,
  13, 8, 8, 10, 13, 0, 2, -7,
  0, 0, 0, 0, 0, 0, 0, 0,
];

const KNIGHT_PST = [
  -167, -89, -34, -49, 61, -97, -15, -107,
  -73, -41, 72, 36, 23, 62, 7, -17,
  -47, 60, 37, 65, 84, 129, 73, 44,
  -9, 17, 19, 53, 37, 69, 18, 22,
  -13, 4, 16, 13, 28, 19, 21, -8,
  -23, -9, 12, 10, 19, 17, 25, -16,
  -29, -53, -12, -3, -1, 18, -14, -19,
  -105, -21, -58, -33, -17, -28, -19, -23,
];

const BISHOP_PST = [
  -29, 4, -82, -37, -25, -42, 7, -8,
  -26, 16, -18, -13, 30, 59, 18, -47,
  -16, 37, 43, 40, 35, 50, 37, -2,
  -4, 5, 19, 50, 37, 37, 7, -2,
  -6, 13, 13, 26, 34, 12, 10, 4,
  0, 15, 15, 15, 14, 27, 18, 10,
  4, 15, 16, 0, 7, 21, 33, 1,
  -33, -3, -14, -21, -13, -12, -39, -21,
];

const ROOK_PST = [
  32, 42, 32, 51, 63, 9, 31, 43,
  27, 32, 58, 62, 80, 67, 26, 44,
  -5, 19, 26, 36, 17, 45, 61, 16,
  -24, -11, 7, 26, 24, 35, -8, -20,
  -36, -26, -12, -1, 9, -7, 6, -23,
  -45, -25, -16, -17, 3, 0, -5, -33,
  -44, -16, -20, -9, -1, 11, -6, -71,
  -19, -13, 1, 17, 16, 7, -37, -26,
];

const QUEEN_PST = [
  -28, 0, 29, 12, 59, 44, 43, 45,
  -24, -39, -5, 1, -16, 57, 28, 54,
  -13, -17, 7, 8, 29, 56, 47, 57,
  -27, -27, -16, -16, -1, 17, -2, 1,
  -9, -26, -9, -10, -2, -4, 3, -3,
  -14, 2, -11, -2, -5, 2, 14, 5,
  -35, -8, 11, 2, 8, 15, -3, 1,
  -1, -18, -9, 10, -15, -25, -31, -50,
];

const KING_MG = [
  -65, 23, 16, -15, -56, -34, 2, 13,
  29, -1, -20, -7, -8, -4, -38, -29,
  -9, 24, 2, -16, -20, 6, 22, -22,
  -17, -20, -12, -27, -30, -25, -14, -36,
  -49, -1, -27, -39, -46, -44, -33, -51,
  -14, -14, -22, -46, -44, -30, -15, -27,
  1, 7, -8, -64, -43, -16, 9, 8,
  -15, 36, 12, -54, 8, -28, 24, 14,
];

const KING_EG = [
  -74, -35, -18, -18, -11, 15, 4, -17,
  -12, 17, 14, 17, 17, 38, 23, 11,
  10, 17, 23, 15, 20, 45, 44, 13,
  -8, 22, 24, 27, 26, 33, 26, 3,
  -18, -4, 21, 24, 27, 23, 9, -11,
  -19, -3, 11, 21, 23, 16, 7, -9,
  -27, -11, 4, 13, 14, 4, -5, -17,
  -53, -34, -21, -11, -28, -14, -24, -43,
];

function pstIndex(row: number, col: number, color: Color): number {
  return color === 'w' ? row * 8 + col : (7 - row) * 8 + col;
}

/**
 * Evaluates a position in centipawns from White's perspective.
 * Positive = White advantage, Negative = Black advantage.
 */
export function evaluatePositionCp(chess: Chess): number {
  const board = chess.board();
  let mgScore = 0;
  let egScore = 0;
  let phase = 0;
  let whiteBishops = 0;
  let blackBishops = 0;

  for (let row = 0; row < 8; row++) {
    const rank = board[row];
    for (let col = 0; col < 8; col++) {
      const piece = rank[col];
      if (!piece) continue;

      const sign = piece.color === 'w' ? 1 : -1;
      const idx = pstIndex(row, col, piece.color);
      phase += PHASE_WEIGHT[piece.type];

      let mg = MG_VALUE[piece.type];
      let eg = EG_VALUE[piece.type];

      switch (piece.type) {
        case 'p':
          mg += PAWN_MG[idx];
          eg += PAWN_EG[idx];
          break;
        case 'n':
          mg += KNIGHT_PST[idx];
          eg += KNIGHT_PST[idx];
          break;
        case 'b':
          mg += BISHOP_PST[idx];
          eg += BISHOP_PST[idx];
          if (piece.color === 'w') whiteBishops++;
          else blackBishops++;
          break;
        case 'r':
          mg += ROOK_PST[idx];
          eg += ROOK_PST[idx];
          break;
        case 'q':
          mg += QUEEN_PST[idx];
          eg += QUEEN_PST[idx];
          break;
        case 'k':
          mg += KING_MG[idx];
          eg += KING_EG[idx];
          break;
      }

      mgScore += sign * mg;
      egScore += sign * eg;
    }
  }

  // Bishop pair bonus
  if (whiteBishops >= 2) {
    mgScore += 30;
    egScore += 40;
  }
  if (blackBishops >= 2) {
    mgScore -= 30;
    egScore -= 40;
  }

  const mgPhase = Math.min(phase, TOTAL_PHASE);
  const egPhase = TOTAL_PHASE - mgPhase;
  return Math.round((mgScore * mgPhase + egScore * egPhase) / TOTAL_PHASE);
}

/**
 * Evaluates a position and returns a value in [0, 1] from the perspective
 * of `perspective` ('w' or 'b').
 */
export function evaluateForPerspective(chess: Chess, perspective: Color): number {
  const cpWhite = evaluatePositionCp(chess);
  const cp = perspective === 'w' ? cpWhite : -cpWhite;
  return cpToWinProbability(cp);
}

/**
 * Converts centipawn score to win probability in [0, 1] using a smooth sigmoid.
 */
export function cpToWinProbability(cp: number): number {
  return 1 / (1 + Math.exp(-cp / 400));
}

/**
 * Converts a win probability in (0, 1) back to an approximate centipawn score.
 */
export function winProbabilityToCp(prob: number): number {
  const clamped = Math.min(0.999, Math.max(0.001, prob));
  return Math.round(-400 * Math.log(1 / clamped - 1));
}

const CAPTURE_MVV_VALUE: Record<PieceSymbol, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

/**
 * Lightweight heuristic prior score for move ordering and MCTS progressive bias.
 * Returns a normalized value roughly in [0, 1].
 */
export function scoreMovePrior(move: Move): number {
  let score = 0;

  if (move.san.includes('#')) {
    return 1.0;
  }

  // MVV-LVA for captures
  if (move.captured) {
    const victim = CAPTURE_MVV_VALUE[move.captured];
    const attacker = CAPTURE_MVV_VALUE[move.piece];
    score += 400 + victim - attacker * 0.1;
  }

  // Promotions
  if (move.promotion) {
    score += move.promotion === 'q' ? 750 : 250;
  }

  // Checks
  if (move.san.includes('+')) {
    score += 180;
  }

  // Castling
  if (move.flags.includes('k') || move.flags.includes('q')) {
    score += 140;
  }

  // Center control bonus
  const toFile = move.to.charCodeAt(0) - 97;
  const toRank = move.to.charCodeAt(1) - 49;
  const centerDist = Math.abs(toFile - 3.5) + Math.abs(toRank - 3.5);
  score += Math.max(0, 60 - centerDist * 14);

  return Math.min(0.95, Math.max(0.02, score / 1000));
}
