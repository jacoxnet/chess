import { useEffect, useRef, useState } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { GameSnapshot } from '../game/types';
import { BOARD_THEMES, type BoardThemeId } from '../game/themes';
import { formatStatusText } from '../game/chessGame';
import {
  DIFFICULTY_PRESETS,
  type DifficultyId,
  type EngineStats,
  type GameMode,
} from '../engine/types';
import { ChessPiece } from './ChessPiece';

interface SidePanelProps {
  snapshot: GameSnapshot;
  mode: GameMode;
  playerColor: Color;
  difficulty: DifficultyId;
  aiThinking: boolean;
  aiStats: EngineStats | null;
  aiError: string | null;
  flipped: boolean;
  autoFlip: boolean;
  theme: BoardThemeId;
  onThemeChange: (theme: BoardThemeId) => void;
  onModeChange: (mode: GameMode) => void;
  onPlayerColorChange: (color: Color) => void;
  onDifficultyChange: (difficulty: DifficultyId) => void;
  onUndo: () => void;
  onFlip: () => void;
  onToggleAutoFlip: () => void;
  onNewGame: () => void;
}

function CapturedRow({
  label,
  pieces,
  pieceColor,
  advantage,
  theme,
}: {
  label: string;
  pieces: PieceSymbol[];
  pieceColor: Color;
  advantage: number;
  theme: BoardThemeId;
}) {
  return (
    <div className="captured-row">
      <div className="captured-header">
        <span className="captured-label">{label}</span>
        {advantage > 0 && <span className="material-badge">+{advantage}</span>}
      </div>
      <div className="captured-pieces">
        {pieces.length === 0 ? (
          <span className="captured-empty">—</span>
        ) : (
          pieces.map((p, i) => (
            <span key={`${p}-${i}`} className="captured-piece-icon">
              <ChessPiece type={p} color={pieceColor} theme={theme} />
            </span>
          ))
        )}
      </div>
    </div>
  );
}

function formatEvalCp(cp: number): string {
  if (Math.abs(cp) >= 9000) {
    return cp > 0 ? '#M' : '-#M';
  }
  const pawns = cp / 100;
  return `${pawns >= 0 ? '+' : ''}${pawns.toFixed(1)}`;
}

export function SidePanel({
  snapshot,
  mode,
  playerColor,
  difficulty,
  aiThinking,
  aiStats,
  aiError,
  flipped,
  autoFlip,
  theme,
  onThemeChange,
  onModeChange,
  onPlayerColorChange,
  onDifficultyChange,
  onUndo,
  onFlip,
  onToggleAutoFlip,
  onNewGame,
}: SidePanelProps) {
  const movesEndRef = useRef<HTMLDivElement | null>(null);
  const [copiedPgn, setCopiedPgn] = useState(false);

  useEffect(() => {
    movesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [snapshot.history.length]);

  const statusText = aiThinking
    ? 'MCTS AI thinking…'
    : formatStatusText(snapshot.status);
  const isCheck =
    !aiThinking && snapshot.status.kind === 'playing' && snapshot.status.inCheck;
  const isOver = snapshot.status.kind !== 'playing';
  const preset = DIFFICULTY_PRESETS[difficulty];

  const handleCopyPgn = async () => {
    try {
      await navigator.clipboard.writeText(snapshot.pgn || '');
      setCopiedPgn(true);
      window.setTimeout(() => setCopiedPgn(false), 1800);
    } catch {
      setCopiedPgn(false);
    }
  };

  return (
    <aside className="side-panel">
      <div className="mode-switch" role="tablist" aria-label="Game mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'pvp'}
          className={`mode-btn ${mode === 'pvp' ? 'mode-btn-active' : ''}`}
          onClick={() => onModeChange('pvp')}
        >
          Pass &amp; Play
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'ai'}
          className={`mode-btn ${mode === 'ai' ? 'mode-btn-active' : ''}`}
          onClick={() => onModeChange('ai')}
        >
          vs MCTS AI
        </button>
      </div>

      <div
        className={`status-card ${isCheck ? 'status-check' : ''} ${
          isOver ? 'status-over' : ''
        } ${aiThinking ? 'status-thinking' : ''}`}
      >
        <div className="turn-indicator">
          <span
            className={`turn-dot ${
              snapshot.turn === 'w' ? 'turn-dot-white' : 'turn-dot-black'
            } ${aiThinking ? 'pulse' : ''}`}
            aria-hidden="true"
          />
          <span className="status-text">{statusText}</span>
        </div>
        <span className="status-meta">
          {mode === 'pvp'
            ? 'Local pass & play'
            : `You: ${playerColor === 'w' ? 'White' : 'Black'} · AI: ${preset.label}`}
        </span>
      </div>

      {mode === 'ai' && (
        <div className="ai-panel">
          <div className="ai-control-row">
            <span className="ai-label">Play as</span>
            <div className="segmented">
              <button
                type="button"
                className={`seg-btn ${playerColor === 'w' ? 'seg-active' : ''}`}
                onClick={() => onPlayerColorChange('w')}
              >
                White
              </button>
              <button
                type="button"
                className={`seg-btn ${playerColor === 'b' ? 'seg-active' : ''}`}
                onClick={() => onPlayerColorChange('b')}
              >
                Black
              </button>
            </div>
          </div>

          <div className="ai-control-row">
            <span className="ai-label">Strength</span>
            <div className="segmented">
              {(['easy', 'medium', 'hard'] as DifficultyId[]).map((id) => (
                <button
                  key={id}
                  type="button"
                  className={`seg-btn ${difficulty === id ? 'seg-active' : ''}`}
                  onClick={() => onDifficultyChange(id)}
                  title={DIFFICULTY_PRESETS[id].description}
                >
                  {DIFFICULTY_PRESETS[id].label}
                </button>
              ))}
            </div>
          </div>

          {aiError && <div className="ai-error">{aiError}</div>}

          {aiStats && (
            <div className="ai-stats">
              <div className="ai-stat-grid">
                <div>
                  <span className="stat-key">Best</span>
                  <span className="stat-val">{aiStats.bestMoveSan}</span>
                </div>
                <div>
                  <span className="stat-key">Eval</span>
                  <span className="stat-val">{formatEvalCp(aiStats.evalCp)}</span>
                </div>
                <div>
                  <span className="stat-key">Sims</span>
                  <span className="stat-val">{aiStats.iterations}</span>
                </div>
                <div>
                  <span className="stat-key">Speed</span>
                  <span className="stat-val">{aiStats.nodesPerSec}/s</span>
                </div>
              </div>
              {aiStats.pv.length > 0 && (
                <div className="ai-pv" title="Principal variation">
                  <span className="stat-key">PV:</span> {aiStats.pv.join(' ')}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <div className="captured-section">
        <CapturedRow
          label="White captured"
          pieces={snapshot.captured.byWhite}
          pieceColor="b"
          advantage={snapshot.captured.materialDiff > 0 ? snapshot.captured.materialDiff : 0}
          theme={theme}
        />
        <CapturedRow
          label="Black captured"
          pieces={snapshot.captured.byBlack}
          pieceColor="w"
          advantage={
            snapshot.captured.materialDiff < 0 ? Math.abs(snapshot.captured.materialDiff) : 0
          }
          theme={theme}
        />
      </div>

      <div className="moves-section">
        <div className="moves-header">
          <span>Moves</span>
          <span className="moves-count">
            {snapshot.movePairs.length}{' '}
            {snapshot.movePairs.length === 1 ? 'move' : 'moves'}
          </span>
        </div>
        <div className="moves-list" role="log" aria-label="Move history">
          {snapshot.movePairs.length === 0 ? (
            <div className="moves-empty">No moves yet. White to play.</div>
          ) : (
            snapshot.movePairs.map((pair, idx) => {
              const isLastWhite =
                idx === snapshot.movePairs.length - 1 && !pair.black;
              const isLastBlack =
                idx === snapshot.movePairs.length - 1 && Boolean(pair.black);
              return (
                <div key={pair.moveNumber} className="move-row">
                  <span className="move-num">{pair.moveNumber}.</span>
                  <span className={`move-san ${isLastWhite ? 'move-latest' : ''}`}>
                    {pair.white.san}
                  </span>
                  <span className={`move-san ${isLastBlack ? 'move-latest' : ''}`}>
                    {pair.black ? pair.black.san : ''}
                  </span>
                </div>
              );
            })
          )}
          <div ref={movesEndRef} />
        </div>
      </div>

      <div className="controls-section">
        <div className="controls-grid">
          <button
            type="button"
            className="btn"
            onClick={onUndo}
            disabled={!snapshot.canUndo}
            title="Undo last move (Ctrl+Z)"
          >
            Undo
          </button>
          <button
            type="button"
            className="btn"
            onClick={onFlip}
            title="Flip board orientation (F)"
          >
            Flip ({flipped ? 'Black' : 'White'})
          </button>
          <button
            type="button"
            className="btn"
            onClick={handleCopyPgn}
            disabled={!snapshot.pgn}
          >
            {copiedPgn ? 'Copied PGN!' : 'Copy PGN'}
          </button>
          <button type="button" className="btn btn-primary" onClick={onNewGame}>
            New Game
          </button>
        </div>

        <div className="theme-control">
          <span className="ai-label">Style</span>
          <div className="segmented theme-segmented" role="radiogroup" aria-label="Board and piece style">
            {BOARD_THEMES.map((opt) => (
              <button
                key={opt.id}
                type="button"
                role="radio"
                aria-checked={theme === opt.id}
                className={`seg-btn theme-btn ${theme === opt.id ? 'seg-active' : ''}`}
                onClick={() => onThemeChange(opt.id)}
                title={opt.description}
              >
                <span className={`theme-swatch theme-swatch-${opt.id}`} aria-hidden="true" />
                <span>{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {mode === 'pvp' && (
          <label className="auto-flip-toggle">
            <input
              type="checkbox"
              checked={autoFlip}
              onChange={onToggleAutoFlip}
            />
            <span>Auto-flip board on turn change</span>
          </label>
        )}
      </div>
    </aside>
  );
}
