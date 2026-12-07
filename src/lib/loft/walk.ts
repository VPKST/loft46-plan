import type { Floor, Point } from '$lib/models/types';
import { planWallSpans } from '$lib/utils/planOpening';

export function walkingWalls(floor: Floor) {
  return floor.walls.flatMap(wall => planWallSpans(wall,
    floor.doors.filter(door => door.wallId === wall.id && door.height >= 160))
    .map(span => ({ ...span, radius: wall.thickness / 2 + 13 })));
}

// Slide along solid walls. Door openings remain traversable; glazing remains solid.
export function walkWithinWalls(from: Point, to: Point, walls: ReturnType<typeof walkingWalls>): Point {
  const pos = { ...from };
  const clear = (x: number, y: number) => walls.every(({start, end, radius}) => {
    const dx = end.x - start.x, dy = end.y - start.y;
    const t = Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - start.x - t * dx, y - start.y - t * dy) >= radius;
  });
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x-from.x, to.y-from.y) / 8));
  const dx = (to.x-from.x)/steps, dy = (to.y-from.y)/steps;
  for (let i=0; i<steps; i++) {
    if (clear(pos.x + dx, pos.y)) pos.x += dx;
    if (clear(pos.x, pos.y + dy)) pos.y += dy;
  }
  return pos;
}

export function doorwayCenter(floor: Floor, id: string) {
  const door = floor.doors.find(d => d.id === id);
  const wall = floor.walls.find(w => w.id === door?.wallId);
  if (!door || !wall) return;
  return { x: wall.start.x + (wall.end.x - wall.start.x) * door.position,
    z: wall.start.y + (wall.end.y - wall.start.y) * door.position };
}
