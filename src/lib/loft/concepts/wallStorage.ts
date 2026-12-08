import type { Config, Layout } from './types';

export const storageChoices = {
  none: 'Свободная стена',
  'triumph-low': 'Одна низкая тумба · 159 см',
  'used-walnut80': 'Два закрытых шкафа · 160 см'
};

export function selectedStorage(config:Config) {
  const saved = config.changes['hall-storage'];
  return saved === 'triumph-low' || saved === 'used-walnut80' ? saved : 'none';
}

// The wall portrait looks north. In a few layouts a dining group occupies its foreground.
export function storagePhotoForeground(layout:Layout) {
  return layout.tables.some(t => t.y < 250 && Math.abs(t.x - 431) < 150);
}
