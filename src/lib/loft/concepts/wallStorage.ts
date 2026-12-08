import type { Config, Layout } from './types';

export const storageChoices = {
  'ash198': 'Ступенями · 198 / 159 / 115 см',
  'ash198-inside': 'Три сложенных стула внутри',
  'maple185': 'Два закрытых шкафа · высота 185 см',
  none: 'Свободная стена',
  'triumph-low': 'Одна низкая тумба · 159 см',
  'used-walnut80': 'Два закрытых шкафа · 160 см'
};

export type StorageChoice = keyof typeof storageChoices;

export function selectedStorage(config:Config):StorageChoice {
  const saved = config.changes['hall-storage'];
  return Object.hasOwn(storageChoices,saved) ? saved as StorageChoice : 'none';
}

// The wall portrait looks north. In a few layouts a dining group occupies its foreground.
export function storagePhotoForeground(layout:Layout) {
  return layout.tables.some(t => t.y < 250 && Math.abs(t.x - 431) < 150);
}
