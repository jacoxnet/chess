import type { GameStatus } from '../game/types';
import { formatStatusText } from '../game/chessGame';

interface GameOverModalProps {
  status: Exclude<GameStatus, { kind: 'playing' }>;
  onNewGame: () => void;
  onReview: () => void;
}

export function GameOverModal({ status, onNewGame, onReview }: GameOverModalProps) {
  const title =
    status.kind === 'checkmate'
      ? `${status.winner === 'w' ? 'White' : 'Black'} wins!`
      : 'Game drawn';

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Game over"
    >
      <div className="game-over-modal">
        <h2>{title}</h2>
        <p>{formatStatusText(status)}</p>
        <div className="game-over-actions">
          <button type="button" className="btn btn-primary" onClick={onNewGame}>
            Play Again
          </button>
          <button type="button" className="btn" onClick={onReview}>
            Review Board
          </button>
        </div>
      </div>
    </div>
  );
}
