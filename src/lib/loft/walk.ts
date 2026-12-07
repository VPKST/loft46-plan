import type { Floor, Point } from '$lib/models/types';
import { swingLeaves } from '$lib/utils/doorStyle';
import { pathOpening, wallPathProfile } from '$lib/utils/wallProfiles';
import { planWallSpans } from '$lib/utils/planOpening';

export const walkDoorAngle = Math.PI / 2;
export type WalkStart = 'hall' | 'bath';

export function walkingWalls(floor: Floor) {
  const bodyRadius = 13;
  return floor.walls.flatMap(wall => {
    const doors = floor.doors.filter(door => door.wallId === wall.id && door.height >= 160);
    const segments = planWallSpans(wall, doors).map(({ start, end }) =>
      ({ start, end, radius: wall.thickness / 2 + bodyRadius }));
    const path = wallPathProfile(wall);
    for (const door of doors) {
      if (door.type !== 'single' && door.type !== 'double') continue;
      const opening = pathOpening(path, path.distanceAt(door.position), door.width, 0, door.height);
      if (!opening) continue;
      const left = path.sample(opening.left).point, right = path.sample(opening.right).point;
      for (const { pose, width } of swingLeaves(left, right, door, walkDoorAngle)) {
        const length = width - (door.type === 'double' ? 1 : 2);
        if (length <= 2) continue;
        segments.push({ start: { x: pose.x, y: pose.z },
          end: { x: pose.x + length * Math.cos(pose.yaw), y: pose.z + length * Math.sin(pose.yaw) },
          radius: bodyRadius + 2 });
      }
    }
    return segments;
  });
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

/** A tap on the direction pad takes one short step even within a single frame. */
export function stepFromPad(from: Point, yaw: number, key: string, walls: ReturnType<typeof walkingWalls>) {
  const forward = Number(key === 'ArrowUp') - Number(key === 'ArrowDown');
  const right = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft');
  const cm = 18;
  return walkWithinWalls(from, {
    x: from.x + cm * (right * Math.cos(yaw) - forward * Math.sin(yaw)),
    y: from.y - cm * (right * Math.sin(yaw) + forward * Math.cos(yaw)),
  }, walls);
}

export function doorwayCenter(floor: Floor, id: string) {
  const door = floor.doors.find(d => d.id === id);
  const wall = floor.walls.find(w => w.id === door?.wallId);
  if (!door || !wall) return;
  return { x: wall.start.x + (wall.end.x - wall.start.x) * door.position,
    z: wall.start.y + (wall.end.y - wall.start.y) * door.position };
}

/** Place the visitor just inside the bathroom, looking towards the three fixtures. */
export function bathroomView(floor: Floor) {
  const door = doorwayCenter(floor, 'to-wc');
  const positionOf = (id: string) => floor.furniture.find(item => item.id === id)?.position;
  const basin = positionOf('bath-vanity'), toilet = positionOf('bath-toilet'), boiler = positionOf('boiler');
  if (!door || !basin || !toilet || !boiler) return;
  const dx = basin.x - door.x, dz = basin.y - door.z;
  const length = Math.hypot(dx, dz);
  if (length < 1) return;
  const x = dx / length, z = dz / length;
  return {
    position: { x: door.x + 23 * x - 42 * z, z: door.z + 23 * z + 42 * x },
    target: { x: (basin.x + toilet.x + boiler.x) / 3, z: (basin.y + toilet.y + boiler.y) / 3 },
  };
}
