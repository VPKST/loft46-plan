import { getWallStartHeight, getWallEndHeight, type Floor, type Point } from '$lib/models/types';

/** Interpolate a single ceiling through three editable wall endpoints. */
export function ceilingHeightAt(floor: Pick<Floor, 'walls' | 'ceilingAnchors'>): ((point: Point) => number) | undefined {
  if (!floor.ceilingAnchors || floor.ceilingAnchors.length !== 3) return;
  const points = floor.ceilingAnchors.map(anchor => {
    const wall = floor.walls.find(w => w.id === anchor.wallId);
    if (!wall) return;
    return { ...wall[anchor.end], h: anchor.end === 'start' ? getWallStartHeight(wall) : getWallEndHeight(wall) };
  });
  const [a, b, c] = points;
  if (!a || !b || !c) return;
  const dx1 = b.x - a.x, dy1 = b.y - a.y, dx2 = c.x - a.x, dy2 = c.y - a.y;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-6) return;
  const slopeX = ((b.h - a.h) * dy2 - (c.h - a.h) * dy1) / det;
  const slopeY = (dx1 * (c.h - a.h) - dx2 * (b.h - a.h)) / det;
  return p => Math.max(0, a.h + slopeX * (p.x - a.x) + slopeY * (p.y - a.y));
}
