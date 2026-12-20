import { useId } from 'react';
import type { Color, PieceSymbol } from 'chess.js';
import type { BoardThemeId } from '../game/themes';

interface ChessPieceProps {
  type: PieceSymbol;
  color: Color;
  theme?: BoardThemeId;
  className?: string;
}

const WHITE_FILL = '#f8f5ef';
const WHITE_STROKE = '#1f2328';
const BLACK_FILL = '#24292f';
const BLACK_STROKE = '#111418';
const BLACK_DETAIL = '#f0ece4';

interface PiecePalette {
  fill: string;
  stroke: string;
  detail: string;
  accentDetail: string;
}

function getPalette(theme: BoardThemeId, isWhite: boolean, gradId: string): PiecePalette {
  if (theme === 'wood') {
    return isWhite
      ? {
          fill: `url(#${gradId})`,
          stroke: '#4a2b13',
          detail: '#5c3618',
          accentDetail: '#5c3618',
        }
      : {
          fill: `url(#${gradId})`,
          stroke: '#170c05',
          detail: '#cfa775',
          accentDetail: '#cfa775',
        };
  }

  if (theme === 'ivory') {
    return isWhite
      ? {
          fill: `url(#${gradId})`,
          stroke: '#5a4a35',
          detail: '#6c583f',
          accentDetail: '#6c583f',
        }
      : {
          fill: `url(#${gradId})`,
          stroke: '#110e0c',
          detail: '#e6d4b0',
          accentDetail: '#e6d4b0',
        };
  }

  return {
    fill: isWhite ? WHITE_FILL : BLACK_FILL,
    stroke: isWhite ? WHITE_STROKE : BLACK_STROKE,
    detail: isWhite ? WHITE_STROKE : BLACK_DETAIL,
    accentDetail: BLACK_DETAIL,
  };
}

export function ChessPiece({
  type,
  color,
  theme = 'classic',
  className = '',
}: ChessPieceProps) {
  const isWhite = color === 'w';
  const rawId = useId();
  const safeId = rawId.replace(/:/g, '');
  const gradId = `piece-grad-${safeId}`;
  const grainId = `piece-grain-${safeId}`;
  const { fill, stroke, detail, accentDetail } = getPalette(theme, isWhite, gradId);

  return (
    <svg
      viewBox="0 0 45 45"
      className={`chess-piece chess-piece-${theme} ${className}`}
      aria-label={`${isWhite ? 'White' : 'Black'} ${pieceName(type)}`}
      role="img"
    >
      {theme === 'wood' && (
        <defs>
          <linearGradient id={gradId} x1="15%" y1="5%" x2="88%" y2="95%">
            {isWhite ? (
              <>
                <stop offset="0%" stopColor="#efd8aa" />
                <stop offset="48%" stopColor="#cf9f63" />
                <stop offset="100%" stopColor="#9d6d37" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#6c4327" />
                <stop offset="45%" stopColor="#432613" />
                <stop offset="100%" stopColor="#231208" />
              </>
            )}
          </linearGradient>
          <pattern
            id={grainId}
            width="10"
            height="10"
            patternUnits="userSpaceOnUse"
            patternTransform="rotate(82)"
          >
            <path
              d="M0 3 Q5 2 10 3 M0 7 Q5 8 10 7"
              fill="none"
              stroke={isWhite ? '#7a4b21' : '#180c05'}
              strokeWidth="0.6"
              opacity={isWhite ? '0.2' : '0.32'}
            />
          </pattern>
        </defs>
      )}

      {theme === 'ivory' && (
        <defs>
          <linearGradient id={gradId} x1="12%" y1="0%" x2="86%" y2="100%">
            {isWhite ? (
              <>
                <stop offset="0%" stopColor="#fffdf6" />
                <stop offset="38%" stopColor="#f3e9d2" />
                <stop offset="78%" stopColor="#dfd0ae" />
                <stop offset="100%" stopColor="#cbb68f" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#5a5047" />
                <stop offset="40%" stopColor="#322b26" />
                <stop offset="85%" stopColor="#1c1815" />
                <stop offset="100%" stopColor="#14110f" />
              </>
            )}
          </linearGradient>
          <radialGradient id={grainId} cx="35%" cy="22%" r="65%">
            <stop
              offset="0%"
              stopColor={isWhite ? '#ffffff' : '#cbb896'}
              stopOpacity={isWhite ? '0.55' : '0.18'}
            />
            <stop offset="100%" stopColor="#000000" stopOpacity="0" />
          </radialGradient>
        </defs>
      )}

      {type === 'p' && (
        <g>
          <path
            d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
            fill={fill}
            stroke={stroke}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          {theme !== 'classic' && (
            <path
              d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z"
              fill={`url(#${grainId})`}
              stroke="none"
            />
          )}
          {theme === 'wood' && (
            <path
              d="M17.2 26.8h10.6M13.5 36.2h18"
              fill="none"
              stroke={detail}
              strokeWidth="0.95"
              opacity={isWhite ? '0.45' : '0.6'}
            />
          )}
          {theme === 'ivory' && (
            <path
              d="M19.8 11.8c.4-.8 1.2-1.3 2.2-1.3M17.6 26.6h9.8M13.6 36.2h17.8"
              fill="none"
              stroke={isWhite ? '#7a6342' : '#e6d4b0'}
              strokeWidth="0.85"
              strokeLinecap="round"
              opacity={isWhite ? '0.35' : '0.45'}
            />
          )}
        </g>
      )}

      {type === 'r' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" />
          <path d="M34 14l-3 3H14l-3-3" />
          <path d="M31 17v12.5H14V17" strokeLinejoin="miter" />
          <path d="M31 29.5l1.5 2.5h-20l1.5-2.5" />
          {theme !== 'classic' && (
            <path
              d="M31 17v12.5H14V17M12 36v-4h21v4H12z"
              fill={`url(#${grainId})`}
              stroke="none"
            />
          )}
          <path
            d="M11 14h23"
            fill="none"
            stroke={detail}
            strokeLinejoin="miter"
            strokeWidth="1.2"
          />
          {!isWhite && (
            <path
              d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17"
              fill="none"
              stroke={accentDetail}
              strokeWidth="1"
              opacity="0.7"
            />
          )}
          {isWhite && theme !== 'classic' && (
            <path
              d="M13 31.5h19M14 29.5h17M14 16.5h17"
              fill="none"
              stroke={detail}
              strokeWidth="0.85"
              opacity="0.38"
            />
          )}
        </g>
      )}

      {type === 'n' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
          <path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" />
          {theme !== 'classic' && (
            <>
              <path
                d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21"
                fill={`url(#${grainId})`}
                stroke="none"
              />
              <path
                d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3"
                fill={`url(#${grainId})`}
                stroke="none"
              />
            </>
          )}
          <circle
            cx="9.5"
            cy="25.5"
            r="0.7"
            fill={detail}
            stroke={detail}
            strokeWidth="0.6"
          />
          <path
            d="M15 15.5a.5 1.5 0 1 1-1 0 .5 1.5 0 1 1 1 0z"
            transform="matrix(0.866,0.5,-0.5,0.866,9.693,-5.173)"
            fill={detail}
            stroke={detail}
          />
          {!isWhite && (
            <path
              d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z"
              fill={accentDetail}
              stroke="none"
              opacity="0.7"
            />
          )}
        </g>
      )}

      {type === 'b' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z" />
          <path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z" />
          {theme !== 'classic' && (
            <path
              d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"
              fill={`url(#${grainId})`}
              stroke="none"
            />
          )}
          <circle cx="22.5" cy="8" r="2.5" />
          <path
            d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5"
            fill="none"
            stroke={detail}
            strokeWidth="1.3"
          />
        </g>
      )}

      {type === 'q' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="6" cy="12" r="2" />
          <circle cx="14" cy="9" r="2" />
          <circle cx="22.5" cy="8" r="2" />
          <circle cx="31" cy="9" r="2" />
          <circle cx="39" cy="12" r="2" />
          <path
            d="M9 26c8.5-1.5 21-1.5 27 0l2-12-7 11V11l-5.5 13.5-3-15-3 15-5.5-14V25L7 14l2 12z"
            strokeLinecap="butt"
          />
          <path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" />
          {theme !== 'classic' && (
            <path
              d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z"
              fill={`url(#${grainId})`}
              stroke="none"
            />
          )}
          <path
            d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0"
            fill="none"
            stroke={detail}
            strokeWidth="1.2"
          />
          {!isWhite && (
            <path
              d="M11 38.5a35 35 1 0 0 23 0"
              fill="none"
              stroke={accentDetail}
              strokeWidth="1"
              opacity="0.7"
            />
          )}
        </g>
      )}

      {type === 'k' && (
        <g
          fill={fill}
          stroke={stroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M22.5 11.63V6M20 8h5" fill="none" stroke={stroke} />
          <path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" />
          <path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" />
          {theme !== 'classic' && (
            <path
              d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z"
              fill={`url(#${grainId})`}
              stroke="none"
            />
          )}
          <path
            d="M11.5 30c5.5-3 15.5-3 21 0M11.5 33.5c5.5-3 15.5-3 21 0M11.5 37c5.5-3 15.5-3 21 0"
            fill="none"
            stroke={detail}
            strokeWidth="1.2"
          />
        </g>
      )}
    </svg>
  );
}

function pieceName(type: PieceSymbol): string {
  switch (type) {
    case 'p':
      return 'Pawn';
    case 'n':
      return 'Knight';
    case 'b':
      return 'Bishop';
    case 'r':
      return 'Rook';
    case 'q':
      return 'Queen';
    case 'k':
      return 'King';
  }
}
