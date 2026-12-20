import { Chess, type Color, type Move } from 'chess.js';
import {
  evaluateForPerspective,
  scoreMovePrior,
  winProbabilityToCp,
} from './evaluator';
import type { DifficultyPreset, EngineStats } from './types';

interface MctsNode {
  fen: string;
  parent: MctsNode | null;
  move: Move | null;
  moveColor: Color; // color that made `move` to reach this node
  prior: number; // heuristic prior in [0, 1]
  visits: number;
  totalValue: number; // cumulative reward from `moveColor`'s perspective
  children: MctsNode[];
  untriedMoves: Array<{ move: Move; prior: number }> | null;
  terminalValue: number | null; // 1.0 = moveColor won, 0.5 = draw
}

export interface SearchOptions {
  preset: DifficultyPreset;
  onProgress?: (stats: EngineStats) => void;
  shouldCancel?: () => boolean;
  progressInterval?: number;
}

function createNode(
  fen: string,
  parent: MctsNode | null,
  move: Move | null,
  moveColor: Color,
  prior = 0.5,
): MctsNode {
  return {
    fen,
    parent,
    move,
    moveColor,
    prior,
    visits: 0,
    totalValue: 0,
    children: [],
    untriedMoves: null,
    terminalValue: null,
  };
}

function oppositeColor(color: Color): Color {
  return color === 'w' ? 'b' : 'w';
}

/**
 * Shallow 1-ply tactical evaluation for leaf nodes:
 * evaluates the position, and if the side to move has a strong capture,
 * checks the best capture reply so MCTS avoids hanging pieces on leaf nodes.
 */
function evaluateLeaf(chess: Chess, perspective: Color): number {
  const staticEval = evaluateForPerspective(chess, perspective);
  const sideToMove = chess.turn();

  // Only examine captures if any exist
  const legalMoves = chess.moves({ verbose: true });
  const captures = legalMoves.filter((m) => m.captured !== undefined || m.promotion !== undefined);
  if (captures.length === 0) {
    return staticEval;
  }

  // Keep only the top 3 captures by heuristic prior for speed
  captures.sort((a, b) => scoreMovePrior(b) - scoreMovePrior(a));
  const topCaptures = captures.slice(0, 3);

  // If sideToMove === perspective, we maximize; otherwise opponent minimizes.
  let bestScore = staticEval;
  for (const cap of topCaptures) {
    chess.move(cap);
    let score: number;
    if (chess.isCheckmate()) {
      score = sideToMove === perspective ? 1.0 : 0.0;
    } else if (chess.isDraw() || chess.isStalemate()) {
      score = 0.5;
    } else {
      score = evaluateForPerspective(chess, perspective);
    }
    chess.undo();

    if (sideToMove === perspective) {
      if (score > bestScore) bestScore = score;
    } else {
      if (score < bestScore) bestScore = score;
    }
  }

  return bestScore;
}

export class MctsEngine {
  private cachedRoot: MctsNode | null = null;
  private totalNodesCreated = 0;

  reset(): void {
    this.cachedRoot = null;
    this.totalNodesCreated = 0;
  }

  search(fen: string, options: SearchOptions): EngineStats {
    const {
      preset,
      onProgress,
      shouldCancel,
      progressInterval = 150,
    } = options;

    const startTime = performance.now();
    const rootChess = new Chess(fen);
    const rootTurn = rootChess.turn();

    if (rootChess.isGameOver()) {
      throw new Error('Cannot search a terminal position.');
    }

    const root = this.acquireRoot(fen, rootTurn);
    this.ensureNodeInitialized(root, rootChess);

    // Check for an immediate mate-in-1 right at the root
    const mateInOne = root.untriedMoves?.find((entry) => entry.move.san.includes('#'));
    if (mateInOne) {
      rootChess.move(mateInOne.move);
      const child = createNode(
        rootChess.fen(),
        root,
        mateInOne.move,
        rootTurn,
        1.0,
      );
      child.terminalValue = 1.0;
      child.visits = 1;
      child.totalValue = 1.0;
      root.children.push(child);
      root.visits += 1;
      this.cachedRoot = root;

      const elapsedMs = Math.max(1, performance.now() - startTime);
      const stats = this.buildStats(root, 1, elapsedMs, rootTurn);
      onProgress?.(stats);
      return stats;
    }

    let iterations = 0;
    const deadline = startTime + preset.maxTimeMs;

    while (iterations < preset.maxIterations) {
      if (shouldCancel?.()) {
        break;
      }
      if (iterations > 0 && iterations % 25 === 0 && performance.now() >= deadline) {
        break;
      }

      const simChess = new Chess(root.fen);
      let node = root;

      // 1. SELECTION: descend while fully expanded and non-terminal
      while (
        node.terminalValue === null &&
        node.untriedMoves !== null &&
        node.untriedMoves.length === 0 &&
        node.children.length > 0
      ) {
        node = this.selectChild(node, preset.explorationC, preset.priorWeight);
        simChess.move(node.move!);
      }

      // 2. EXPANSION: expand one untried move if non-terminal
      if (node.terminalValue === null) {
        this.ensureNodeInitialized(node, simChess);

        if (node.untriedMoves && node.untriedMoves.length > 0) {
          const next = node.untriedMoves.pop()!;
          simChess.move(next.move);

          const mover = oppositeColor(simChess.turn());
          const child = createNode(
            simChess.fen(),
            node,
            next.move,
            mover,
            next.prior,
          );
          this.totalNodesCreated += 1;

          if (simChess.isCheckmate()) {
            // Mover just delivered checkmate
            child.terminalValue = 1.0;
          } else if (
            simChess.isStalemate() ||
            simChess.isInsufficientMaterial() ||
            simChess.isThreefoldRepetition() ||
            simChess.isDraw()
          ) {
            child.terminalValue = 0.5;
          }

          node.children.push(child);
          node = child;
        }
      }

      // 3. EVALUATION / ROLLOUT
      const leafValue =
        node.terminalValue !== null
          ? node.terminalValue
          : evaluateLeaf(simChess, node.moveColor);

      // 4. BACKPROPAGATION
      let backValue = leafValue;
      let cursor: MctsNode | null = node;
      while (cursor !== null) {
        cursor.visits += 1;
        cursor.totalValue += backValue;
        backValue = 1 - backValue;
        cursor = cursor.parent;
      }

      iterations += 1;

      if (onProgress && iterations % progressInterval === 0) {
        const elapsedMs = Math.max(1, performance.now() - startTime);
        onProgress(this.buildStats(root, iterations, elapsedMs, rootTurn));
      }
    }

    this.cachedRoot = root;
    const elapsedMs = Math.max(1, performance.now() - startTime);
    return this.buildStats(root, iterations, elapsedMs, rootTurn);
  }

  private acquireRoot(fen: string, sideToMove: Color): MctsNode {
    const prev = this.cachedRoot;
    if (prev) {
      if (prev.fen === fen) {
        return prev;
      }
      // Check 1-ply children
      for (const child of prev.children) {
        if (child.fen === fen) {
          child.parent = null;
          return child;
        }
        // Check 2-ply grandchildren (AI move -> player reply)
        for (const grand of child.children) {
          if (grand.fen === fen) {
            grand.parent = null;
            return grand;
          }
        }
      }
    }

    this.totalNodesCreated = 1;
    // Root's moveColor is the opponent who moved into root position
    return createNode(fen, null, null, oppositeColor(sideToMove), 0.5);
  }

  private ensureNodeInitialized(node: MctsNode, chess: Chess): void {
    if (node.untriedMoves !== null || node.terminalValue !== null) {
      return;
    }

    if (chess.isCheckmate()) {
      node.terminalValue = 1.0;
      node.untriedMoves = [];
      return;
    }
    if (
      chess.isStalemate() ||
      chess.isInsufficientMaterial() ||
      chess.isThreefoldRepetition() ||
      chess.isDraw()
    ) {
      node.terminalValue = 0.5;
      node.untriedMoves = [];
      return;
    }

    const moves = chess.moves({ verbose: true });
    const scored = moves.map((move) => ({
      move,
      prior: scoreMovePrior(move),
    }));

    // Sort ascending so `.pop()` expands highest-prior moves first
    scored.sort((a, b) => a.prior - b.prior);
    node.untriedMoves = scored;
  }

  private selectChild(
    parent: MctsNode,
    explorationC: number,
    priorWeight: number,
  ): MctsNode {
    const logParentVisits = Math.log(Math.max(1, parent.visits));
    let bestChild = parent.children[0];
    let bestScore = -Infinity;

    for (let i = 0; i < parent.children.length; i++) {
      const child = parent.children[i];
      if (child.visits === 0) {
        return child;
      }

      const exploitation = child.totalValue / child.visits;
      const exploration = explorationC * Math.sqrt(logParentVisits / child.visits);
      const bias = (priorWeight * child.prior) / (1 + child.visits * 0.25);
      const score = exploitation + exploration + bias;

      if (score > bestScore) {
        bestScore = score;
        bestChild = child;
      }
    }

    return bestChild;
  }

  private pickBestChild(root: MctsNode): MctsNode {
    if (root.children.length === 0) {
      throw new Error('No candidate moves explored.');
    }

    // Immediate winning terminal move takes priority
    const winningChild = root.children.find((c) => c.terminalValue === 1.0);
    if (winningChild) {
      return winningChild;
    }

    let best = root.children[0];
    let bestWinRate = best.visits > 0 ? best.totalValue / best.visits : 0;

    for (let i = 1; i < root.children.length; i++) {
      const child = root.children[i];
      const winRate = child.visits > 0 ? child.totalValue / child.visits : 0;
      if (
        child.visits > best.visits ||
        (child.visits === best.visits && winRate > bestWinRate)
      ) {
        best = child;
        bestWinRate = winRate;
      }
    }

    return best;
  }

  private extractPv(startNode: MctsNode, maxDepth = 5): string[] {
    const pv: string[] = [];
    let current: MctsNode | null = startNode;

    while (current && current.move && pv.length < maxDepth) {
      pv.push(current.move.san);
      if (current.children.length === 0) break;

      let nextBest: MctsNode | null = null;
      for (const child of current.children) {
        if (!nextBest || child.visits > nextBest.visits) {
          nextBest = child;
        }
      }
      current = nextBest;
    }

    return pv;
  }

  private buildStats(
    root: MctsNode,
    iterations: number,
    elapsedMs: number,
    rootTurn: Color,
  ): EngineStats {
    const best = this.pickBestChild(root);
    const move = best.move!;
    const winRate = best.visits > 0 ? best.totalValue / best.visits : 0.5;
    const cpFromMover =
      best.terminalValue === 1.0 ? 9999 : winProbabilityToCp(winRate);
    const evalCp = rootTurn === 'w' ? cpFromMover : -cpFromMover;

    return {
      iterations,
      nodes: this.totalNodesCreated,
      elapsedMs: Math.round(elapsedMs),
      nodesPerSec: Math.round((iterations / elapsedMs) * 1000),
      winRate,
      evalCp,
      bestMoveSan: move.san,
      bestMoveFrom: move.from,
      bestMoveTo: move.to,
      bestMovePromotion: move.promotion as 'q' | 'r' | 'b' | 'n' | undefined,
      pv: this.extractPv(best),
    };
  }
}
