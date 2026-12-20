import type { Color } from 'chess.js';
import type { PromotionPiece } from '../game/types';
import type { BoardThemeId } from '../game/themes';
import { ChessPiece } from './ChessPiece';

interface PromotionModalProps {
  color: Color;
  theme: BoardThemeId;
  onSelect: (piece: PromotionPiece) => void;
  onCancel: () => void;
}

const PROMOTION_OPTIONS: { piece: PromotionPiece; label: string }[] = [
  { piece: 'q', label: 'Queen' },
  { piece: 'r', label: 'Rook' },
  { piece: 'b', label: 'Bishop' },
  { piece: 'n', label: 'Knight' },
];

export function PromotionModal({ color, theme, onSelect, onCancel }: PromotionModalProps) {
  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Choose promotion piece"
      onClick={onCancel}
    >
      <div className="promotion-modal" onClick={(e) => e.stopPropagation()}>
        <h3>Promote pawn</h3>
        <div className="promotion-choices">
          {PROMOTION_OPTIONS.map(({ piece, label }) => (
            <button
              key={piece}
              type="button"
              className="promotion-btn"
              onClick={() => onSelect(piece)}
              aria-label={`Promote to ${label}`}
            >
              <ChessPiece type={piece} color={color} theme={theme} />
              <span>{label}</span>
            </button>
          ))}
        </div>
        <button type="button" className="btn btn-ghost promotion-cancel" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
