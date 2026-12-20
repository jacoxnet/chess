export type BoardThemeId = 'classic' | 'wood' | 'ivory';

export interface BoardThemeOption {
  id: BoardThemeId;
  label: string;
  description: string;
}

export const BOARD_THEMES: BoardThemeOption[] = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'Traditional green and cream tournament set',
  },
  {
    id: 'wood',
    label: 'Wood',
    description: 'Antique carved boxwood and walnut set',
  },
  {
    id: 'ivory',
    label: 'Ivory',
    description: 'Polished heirloom ivory and ebony set',
  },
];

export const DEFAULT_BOARD_THEME: BoardThemeId = 'classic';

const THEME_STORAGE_KEY = 'chess.boardTheme';

export function isBoardThemeId(value: string): value is BoardThemeId {
  return value === 'classic' || value === 'wood' || value === 'ivory';
}

export function loadSavedBoardTheme(): BoardThemeId {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved && isBoardThemeId(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_BOARD_THEME;
}

export function saveBoardTheme(theme: BoardThemeId): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage access errors
  }
}
