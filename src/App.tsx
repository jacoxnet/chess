import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Color, Square } from 'chess.js';
import { ChessGame } from './game/chessGame';
import type { GameSnapshot, PromotionPiece } from './game/types';
import {
  loadSavedBoardTheme,
  saveBoardTheme,
  type BoardThemeId,
} from './game/themes';
import {
  DIFFICULTY_PRESETS,
  type DifficultyId,
  type EngineStats,
  type GameMode,
  type WorkerRequest,
  type WorkerResponse,
} from './engine/types';
import { Board } from './components/Board';
import { SidePanel } from './components/SidePanel';
import { PromotionModal } from './components/PromotionModal';
import { GameOverModal } from './components/GameOverModal';

interface PendingPromotion {
  from: Square;
  to: Square;
  color: Color;
}

export function App() {
  const gameRef = useRef<ChessGame>(new ChessGame());
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);

  const [snapshot, setSnapshot] = useState<GameSnapshot>(() =>
    gameRef.current.getSnapshot(),
  );
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [autoFlip, setAutoFlip] = useState(false);
  const [theme, setTheme] = useState<BoardThemeId>(() => loadSavedBoardTheme());
  const [pendingPromotion, setPendingPromotion] = useState<PendingPromotion | null>(
    null,
  );
  const [dismissedGameOver, setDismissedGameOver] = useState(false);

  // Phase 2 AI state
  const [mode, setMode] = useState<GameMode>('pvp');
  const [playerColor, setPlayerColor] = useState<Color>('w');
  const [difficulty, setDifficulty] = useState<DifficultyId>('medium');
  const [aiThinking, setAiThinking] = useState(false);
  const [aiStats, setAiStats] = useState<EngineStats | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const aiColor: Color = playerColor === 'w' ? 'b' : 'w';
  const isGameOver = snapshot.status.kind !== 'playing';
  const isAiTurn = mode === 'ai' && !isGameOver && snapshot.turn === aiColor;
  const interactive = !isGameOver && !isAiTurn && !aiThinking && pendingPromotion === null;

  const postToWorker = useCallback((msg: WorkerRequest) => {
    workerRef.current?.postMessage(msg);
  }, []);

  const cancelSearch = useCallback(() => {
    if (workerRef.current) {
      postToWorker({ type: 'cancel', requestId: requestIdRef.current });
    }
    setAiThinking(false);
  }, [postToWorker]);

  const resetWorker = useCallback(() => {
    requestIdRef.current += 1;
    if (workerRef.current) {
      postToWorker({ type: 'reset' });
    }
    setAiThinking(false);
    setAiStats(null);
    setAiError(null);
  }, [postToWorker]);

  // Initialize MCTS Web Worker once
  useEffect(() => {
    const worker = new Worker(
      new URL('./engine/mctsWorker.ts', import.meta.url),
      { type: 'module' },
    );
    workerRef.current = worker;

    worker.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const msg = event.data;
      if (msg.requestId !== requestIdRef.current) {
        return; // ignore stale responses
      }

      if (msg.type === 'progress') {
        setAiStats(msg.stats);
        return;
      }

      if (msg.type === 'done') {
        setAiStats(msg.stats);
        setAiThinking(false);
        const moved = gameRef.current.move(
          msg.stats.bestMoveFrom,
          msg.stats.bestMoveTo,
          msg.stats.bestMovePromotion,
        );
        if (moved) {
          setSnapshot(gameRef.current.getSnapshot());
          setSelectedSquare(null);
          setDismissedGameOver(false);
        }
        return;
      }

      if (msg.type === 'error') {
        setAiThinking(false);
        setAiError(msg.message);
      }
    };

    worker.onerror = (err) => {
      setAiThinking(false);
      setAiError(err.message || 'MCTS worker encountered an error.');
    };

    return () => {
      worker.terminate();
      workerRef.current = null;
    };
  }, []);

  // Trigger MCTS search whenever it's the AI's turn
  useEffect(() => {
    if (mode !== 'ai' || snapshot.status.kind !== 'playing') {
      return;
    }
    if (snapshot.turn !== aiColor) {
      return;
    }
    if (!workerRef.current) {
      return;
    }

    const reqId = requestIdRef.current + 1;
    requestIdRef.current = reqId;
    setAiError(null);
    setAiThinking(true);

    // Small tick so the user's move paints before heavy search messages start
    const timer = window.setTimeout(() => {
      if (requestIdRef.current !== reqId) return;
      postToWorker({
        type: 'search',
        requestId: reqId,
        fen: snapshot.fen,
        preset: DIFFICULTY_PRESETS[difficulty],
      });
    }, 60);

    return () => {
      window.clearTimeout(timer);
    };
  }, [aiColor, difficulty, mode, postToWorker, snapshot.fen, snapshot.status.kind, snapshot.turn]);

  const legalTargets = useMemo(() => {
    if (!selectedSquare || !interactive) return [];
    return gameRef.current.getLegalTargetsFrom(selectedSquare);
  }, [selectedSquare, interactive, snapshot.fen]);

  const pieceAt = useCallback(
    (square: Square) => snapshot.board.find((p) => p.square === square),
    [snapshot.board],
  );

  const commitMove = useCallback(
    (from: Square, to: Square, promotion?: PromotionPiece) => {
      const moved = gameRef.current.move(from, to, promotion);
      if (!moved) return false;
      const next = gameRef.current.getSnapshot();
      setSnapshot(next);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setDismissedGameOver(false);
      if (mode === 'pvp' && autoFlip && next.status.kind === 'playing') {
        setFlipped(next.turn === 'b');
      }
      return true;
    },
    [autoFlip, mode],
  );

  const tryMove = useCallback(
    (from: Square, to: Square) => {
      const game = gameRef.current;
      if (game.isPromotionMove(from, to)) {
        const piece = pieceAt(from);
        if (piece) {
          setPendingPromotion({ from, to, color: piece.color });
        }
        return true;
      }
      return commitMove(from, to);
    },
    [commitMove, pieceAt],
  );

  const handleSquareClick = useCallback(
    (square: Square) => {
      if (!interactive) return;

      const clickedPiece = pieceAt(square);

      if (selectedSquare === null) {
        if (clickedPiece && clickedPiece.color === snapshot.turn) {
          setSelectedSquare(square);
        }
        return;
      }

      if (selectedSquare === square) {
        setSelectedSquare(null);
        return;
      }

      const targets = gameRef.current.getLegalTargetsFrom(selectedSquare);
      if (targets.includes(square)) {
        tryMove(selectedSquare, square);
        return;
      }

      if (clickedPiece && clickedPiece.color === snapshot.turn) {
        setSelectedSquare(square);
      } else {
        setSelectedSquare(null);
      }
    },
    [interactive, pieceAt, selectedSquare, snapshot.turn, tryMove],
  );

  const handlePieceDrop = useCallback(
    (from: Square, to: Square) => {
      if (!interactive) return;
      const sourcePiece = pieceAt(from);
      if (!sourcePiece || sourcePiece.color !== snapshot.turn) return;
      const targets = gameRef.current.getLegalTargetsFrom(from);
      if (!targets.includes(to)) {
        setSelectedSquare(from);
        return;
      }
      tryMove(from, to);
    },
    [interactive, pieceAt, snapshot.turn, tryMove],
  );

  const handleUndo = useCallback(() => {
    if (!gameRef.current.getSnapshot().canUndo) return;

    if (mode === 'ai') {
      cancelSearch();
      requestIdRef.current += 1;

      if (aiThinking || gameRef.current.getTurn() === aiColor) {
        // Cancel AI thinking and undo the player's last move
        gameRef.current.undo();
      } else {
        // Undo AI's response and player's preceding move
        gameRef.current.undo();
        if (gameRef.current.getTurn() === aiColor) {
          gameRef.current.undo();
        }
      }
      setAiError(null);
    } else {
      gameRef.current.undo();
    }

    const next = gameRef.current.getSnapshot();
    setSnapshot(next);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setDismissedGameOver(false);
    if (mode === 'pvp' && autoFlip) {
      setFlipped(next.turn === 'b');
    }
  }, [aiColor, aiThinking, autoFlip, cancelSearch, mode]);

  const handleFlip = useCallback(() => {
    setFlipped((prev) => !prev);
  }, []);

  const handleToggleAutoFlip = useCallback(() => {
    setAutoFlip((prev) => {
      const next = !prev;
      if (next && mode === 'pvp') {
        setFlipped(gameRef.current.getTurn() === 'b');
      }
      return next;
    });
  }, [mode]);

  const handleNewGame = useCallback(() => {
    resetWorker();
    const next = gameRef.current.reset();
    setSnapshot(next);
    setSelectedSquare(null);
    setPendingPromotion(null);
    setDismissedGameOver(false);
    if (mode === 'ai') {
      setFlipped(playerColor === 'b');
    } else if (autoFlip) {
      setFlipped(false);
    }
  }, [autoFlip, mode, playerColor, resetWorker]);

  const handleModeChange = useCallback(
    (nextMode: GameMode) => {
      if (nextMode === mode) return;
      resetWorker();
      setMode(nextMode);
      const next = gameRef.current.reset();
      setSnapshot(next);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setDismissedGameOver(false);
      if (nextMode === 'ai') {
        setFlipped(playerColor === 'b');
      }
    },
    [mode, playerColor, resetWorker],
  );

  const handlePlayerColorChange = useCallback(
    (nextColor: Color) => {
      if (nextColor === playerColor) return;
      resetWorker();
      setPlayerColor(nextColor);
      const next = gameRef.current.reset();
      setSnapshot(next);
      setSelectedSquare(null);
      setPendingPromotion(null);
      setDismissedGameOver(false);
      setFlipped(nextColor === 'b');
    },
    [playerColor, resetWorker],
  );

  const handleDifficultyChange = useCallback((nextDifficulty: DifficultyId) => {
    setDifficulty(nextDifficulty);
  }, []);

  const handleThemeChange = useCallback((nextTheme: BoardThemeId) => {
    setTheme(nextTheme);
    saveBoardTheme(nextTheme);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Escape') {
        setPendingPromotion(null);
        setSelectedSquare(null);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (e.key.toLowerCase() === 'f' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        handleFlip();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleFlip, handleUndo]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="brand">
          <span className="brand-glyph" aria-hidden="true">
            &#9816;
          </span>
          <div>
            <h1>Chess</h1>
            <p className="brand-subtitle">
              {mode === 'pvp'
                ? 'Pass & Play'
                : `vs Classic MCTS AI · ${DIFFICULTY_PRESETS[difficulty].label}`}
            </p>
          </div>
        </div>
        <div className="header-hint">
          <span>Click or drag to move</span>
          <span className="hint-sep">&bull;</span>
          <span>
            <kbd>Ctrl</kbd>+<kbd>Z</kbd> Undo
          </span>
          <span className="hint-sep">&bull;</span>
          <span>
            <kbd>F</kbd> Flip
          </span>
        </div>
      </header>

      <main className="game-layout">
        <section className="board-stage" aria-label="Chess game board">
          <Board
            pieces={snapshot.board}
            turn={snapshot.turn}
            theme={theme}
            flipped={flipped}
            selectedSquare={selectedSquare}
            legalTargets={legalTargets}
            lastMove={snapshot.lastMove}
            checkedKingSquare={snapshot.checkedKingSquare}
            interactive={interactive}
            onSquareClick={handleSquareClick}
            onPieceDrop={handlePieceDrop}
          />
        </section>

        <SidePanel
          snapshot={snapshot}
          mode={mode}
          playerColor={playerColor}
          difficulty={difficulty}
          aiThinking={aiThinking}
          aiStats={aiStats}
          aiError={aiError}
          flipped={flipped}
          autoFlip={autoFlip}
          theme={theme}
          onThemeChange={handleThemeChange}
          onModeChange={handleModeChange}
          onPlayerColorChange={handlePlayerColorChange}
          onDifficultyChange={handleDifficultyChange}
          onUndo={handleUndo}
          onFlip={handleFlip}
          onToggleAutoFlip={handleToggleAutoFlip}
          onNewGame={handleNewGame}
        />
      </main>

      {pendingPromotion && (
        <PromotionModal
          color={pendingPromotion.color}
          theme={theme}
          onSelect={(piece) =>
            commitMove(pendingPromotion.from, pendingPromotion.to, piece)
          }
          onCancel={() => {
            setPendingPromotion(null);
            setSelectedSquare(null);
          }}
        />
      )}

      {snapshot.status.kind !== 'playing' && !dismissedGameOver && (
        <GameOverModal
          status={snapshot.status}
          onNewGame={handleNewGame}
          onReview={() => setDismissedGameOver(true)}
        />
      )}
    </div>
  );
}

export default App;
