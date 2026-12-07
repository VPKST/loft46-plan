import type { Floor } from '$lib/models/types';

// Lift the foreground wall out of this fixed architectural section.
// Finish layers attached to it and the suspended soffit follow the cut.
const cutFinishes = new Set(['accent-mural', 'wc-south', 'niche-ceiling', 'niche-light-front', 'niche-light-back']);

export function cutawayFloor(floor: Floor): Floor {
  const front = Math.max(...floor.walls.flatMap(w => [w.start.y, w.end.y]));
  const walls = floor.walls.map(wall => {
    if (wall.start.y !== front || wall.end.y !== front || wall.curvePoint) return wall;
    const height = Math.min(24, wall.height);
    return { ...wall, height, startHeight: height, endHeight: height };
  });
  return { ...floor, walls, furniture: floor.furniture.filter(item => !cutFinishes.has(item.id)) };
}
