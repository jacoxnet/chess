import { useMemo, useState } from 'react';
import type { Color, Square } from 'chess.js';
import type { PieceOnSquare } from '../game/types';
import type { BoardThemeId } from '../game/themes';
import { FILES, RANKS, isLightSquare, toSquare } from '../game/chessGame';
import { ChessPiece } from './ChessPiece';

interface BoardProps {
  pieces: PieceOnSquare[];
  turn: Color;
  theme: BoardThemeId;
  flipped: boolean;
  selectedSquare: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  checkedKingSquare: Square | null;
  interactive: boolean;
  onSquareClick: (square: Square) => void;
  onPieceDrop: (from: Square, to: Square) => void;
}

export function Board({
  pieces,
  turn,
  theme,
  flipped,
  selectedSquare,
  legalTargets,
  lastMove,
  checkedKingSquare,
  interactive,
  onSquareClick,
  onPieceDrop,
}: BoardProps) {
  const [dragFrom, setDragFrom] = useState<Square | null>(null);
  const [dragOver, setDragOver] = useState<Square | null>(null);

  const pieceMap = useMemo(() => {
    const map = new Map<Square, PieceOnSquare>();
    for (const p of pieces) {
      map.set(p.square, p);
    }
    return map;
  }, [pieces]);

  const legalTargetSet = useMemo(() => new Set<Square>(legalTargets), [legalTargets]);

  const displayIndices = [0, 1, 2, 3, 4, 5, 6, 7];
  const rankIndices = flipped ? [...displayIndices].reverse() : displayIndices;
  const fileIndices = flipped ? [...displayIndices].reverse() : displayIndices;

  return (
    <div className="board-wrapper" data-theme={theme}>
      <div className="board" role="grid" aria-label="Chess board">
        {rankIndices.map((rankIndex, rowPos) =>
          fileIndices.map((fileIndex, colPos) => {
            const square = toSquare(fileIndex, rankIndex);
            const piece = pieceMap.get(square);
            const isLight = isLightSquare(fileIndex, rankIndex);
            const isSelected = selectedSquare === square;
            const isLastFrom = lastMove?.from === square;
            const isLastTo = lastMove?.to === square;
            const isLegalTarget = legalTargetSet.has(square);
            const isCapture = isLegalTarget && piece !== undefined;
            const isChecked = checkedKingSquare === square;
            const isDragTarget = dragOver === square && dragFrom !== null && dragFrom !== square;
            const canDrag = interactive && piece?.color === turn;

            const classes = [
              'square',
              isLight ? 'square-light' : 'square-dark',
              isSelected ? 'square-selected' : '',
              isLastFrom || isLastTo ? 'square-last-move' : '',
              isChecked ? 'square-checked' : '',
              isDragTarget ? 'square-drag-over' : '',
            ]
              .filter(Boolean)
              .join(' ');

            const showRankLabel = colPos === 0;
            const showFileLabel = rowPos === 7;

            return (
              <div
                key={square}
                role="gridcell"
                aria-label={
                  piece
                    ? `${square} ${piece.color === 'w' ? 'white' : 'black'} ${piece.type}`
                    : square
                }
                data-square={square}
                className={classes}
                onClick={() => {
                  if (interactive) onSquareClick(square);
                }}
                onDragOver={(e) => {
                  if (!interactive || !dragFrom) return;
                  e.preventDefault();
                  e.dataTransfer.dropEffect = 'move';
                  if (dragOver !== square) setDragOver(square);
                }}
                onDragLeave={() => {
                  if (dragOver === square) setDragOver(null);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  const from = (e.dataTransfer.getData('text/plain') || dragFrom) as Square | null;
                  setDragFrom(null);
                  setDragOver(null);
                  if (interactive && from && from !== square) {
                    onPieceDrop(from, square);
                  }
                }}
              >
                {showRankLabel && (
                  <span className="coord coord-rank" aria-hidden="true">
                    {RANKS[rankIndex]}
                  </span>
                )}
                {showFileLabel && (
                  <span className="coord coord-file" aria-hidden="true">
                    {FILES[fileIndex]}
                  </span>
                )}

                {piece && (
                  <div
                    className={`piece-slot ${canDrag ? 'draggable' : ''} ${
                      dragFrom === square ? 'dragging' : ''
                    }`}
                    draggable={canDrag}
                    onDragStart={(e) => {
                      if (!canDrag) {
                        e.preventDefault();
                        return;
                      }
                      setDragFrom(square);
                      e.dataTransfer.setData('text/plain', square);
                      e.dataTransfer.effectAllowed = 'move';
                      onSquareClick(square);
                    }}
                    onDragEnd={() => {
                      setDragFrom(null);
                      setDragOver(null);
                    }}
                  >
                    <ChessPiece type={piece.type} color={piece.color} theme={theme} />
                  </div>
                )}

                {isLegalTarget && !isCapture && (
                  <span className="legal-dot" aria-hidden="true" />
                )}
                {isCapture && <span className="capture-ring" aria-hidden="true" />}
              </div>
            );
          }),
        )}
      </div>
    </div>
  );
}
