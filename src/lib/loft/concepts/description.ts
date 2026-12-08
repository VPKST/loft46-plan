import type { Config, Layout, Niche, Placement } from './types';

export const nicheNames:Record<Niche,string> = {
  lounge: 'Мягкий уголок', buffet: 'Кофе и сервировка', portrait: 'Фотозона', work: 'Место ведущего'
};
const receptionNames:Record<Niche,string> = {
  lounge: 'Ужин у лавки и мягкая ниша', buffet: 'Ужин у лавки и кофе',
  portrait: 'Ужин и фотозона', work: 'Ужин у лавки с ведущим'
};

export function roomTitle(layout:Layout, config:Config) {
  return layout.id === 'reception' ? receptionNames[config.niche ?? layout.niche] : layout.name;
}

export function roomDescription(layout:Layout, config:Config, places:Placement[]) {
  const corner = config.niche ?? layout.niche;
  const changedTables = Object.keys(config.changes).some(key => key.startsWith('table-'));
  if (!changedTables && corner === layout.niche) return layout.text;
  const tables = places.filter(p => p.role === 'table');
  const sizes = new Map<string, number>();
  for (const { piece } of tables) {
    const size = piece.width.toLocaleString('ru-RU') + ' × ' + piece.depth.toLocaleString('ru-RU') + ' см';
    sizes.set(size, (sizes.get(size) ?? 0) + 1);
  }
  const footprints = [...sizes].map(([size,count]) => count === 1 ? size : count + ' по ' + size);
  const position = layout.id === 'reception' ? 'Четыре гостя сидят на лавке под деревьями. ' : '';
  return position + 'Столы в зале — ' + footprints.join(', ') + '. Назначение ниши — ' + nicheNames[corner].toLocaleLowerCase('ru-RU') + '.';
}

export function economicalSupper(seating:'new'|'used'='new'):Config {
  return {layout:'reception', angle:'bench-front', mode:'photo', evening:false, extended:false, niche:'buffet',
    changes:{'entry-mirror':'mirror-vertical','entry-shoes':'shoe-budget','table-3':'gg120','niche-buffet':'gg120',
      'niche-tray':'board-vetta','niche-jug':'jug-archimed','niche-napkins':'napkin-compact',
      ...(seating==='used'?{chairs:'vienna-used'}:{}),
      'light-1':'tdm-warm','light-2':'tdm-warm','light-3':'tdm-warm','light-4':'tdm-warm'}};
}

export function economicalBanquet():Config {
  const supper=economicalSupper('used');
  return {...supper,layout:'window-line',angle:'window-wide',
    changes:{...supper.changes,'entry-shoes':'shoe-iron-two',cushion:'pad-budget'}};
}

export function economicalWorkshop():Config {
  return {layout:'workshop',angle:'from-entry',mode:'photo',evening:false,extended:false,niche:'work',
    changes:{chairs:'vienna-used','niche-host':'chloe-used','niche-desk':'credo110','table-3':'gg120',
      'kitchen-board':'board-vetta','kitchen-jug':'jug-archimed',
      'entry-shoes':'shoe-budget','light-1':'iwatt24','light-2':'iwatt24','light-3':'iwatt24','light-4':'iwatt24'}};
}

export function economicalLounge():Config {
  return {layout:'salon',angle:'niche',mode:'photo',evening:false,extended:false,niche:'lounge',
    changes:{chairs:'vienna-used','table-1':'gg120','table-2':'gg120','niche-sofa':'nasteka-used','niche-chair':'moroko-used',
      'kitchen-board':'board-vetta','kitchen-jug':'jug-archimed',
      'entry-shoes':'shoe-budget','light-1':'tdm-warm','light-2':'tdm-warm','light-3':'tdm-warm','light-4':'tdm-warm'}};
}


/** Short links for combinations also offered in the studio's preset menu. */
export function readPreset(value:string|null):Config|undefined {
  switch(value) {
    case 'dinner':return economicalSupper('used');
    case 'dinner-new':return economicalSupper('new');
    case 'banquet':return economicalBanquet();
    case 'workshop':return economicalWorkshop();
    case 'lounge':return economicalLounge();
    default:return undefined;
  }
}
