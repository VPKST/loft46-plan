import { describe, expect, it } from 'vitest';
import { cutawayFloor } from '$lib/loft/cutaway';
import { walkingWalls, walkWithinWalls } from '$lib/loft/walk';
import { readProject } from '$lib/utils/projectValidation';

function floor() {
  const wall = (id: string, x: number, y: number, x2: number, y2: number) => ({
    id, start: { x, y }, end: { x: x2, y: y2 }, thickness: 10, height: 300
  });
  return readProject({ id:'fixture', floors:[{id:'floor', walls:[
    wall('top',0,0,500,0), wall('right',500,0,500,450), wall('bottom',500,450,0,450), wall('left',0,450,0,0)
  ], doors:[{id:'door',wallId:'top',width:90,position:0.5}]}] }).floors[0];
}

describe('loft presentation', () => {
  it('cuts the foreground only in the presentation copy', () => {
    const original = floor();
    const cut = cutawayFloor(original);
    expect(cut.walls.map(w => w.height)).toEqual([300,300,24,300]);
    expect(original.walls.map(w => w.height)).toEqual([300,300,300,300]);
  });
  it('blocks crossing a solid wall during a long frame and allows passage through a door', () => {
    const barriers = walkingWalls(floor());
    expect(walkWithinWalls({x:80,y:60},{x:80,y:-50},barriers).y).toBeGreaterThan(17);
    expect(walkWithinWalls({x:250,y:60},{x:250,y:-50},barriers).y).toBeCloseTo(-50);
  });
  it('round-trips the chosen window divisions and rejects unknown patterns', () => {
    const window = { id: 'win', wallId: 'top', width: 120, position: 0.6, panePattern: 'three-over-two' };
    const input = { id: 'glazing', floors: [{ ...floor(), windows: [window] }] };
    expect(readProject(input).floors[0].windows[0].panePattern).toBe('three-over-two');
    window.panePattern = 'unknown';
    expect(() => readProject(input)).toThrow('panePattern');
  });
  it('preserves embedded floor swatches on import and requires an image payload', () => {
    const project = {id:'swatch',floors:[{...floor(),rooms:[{id:'r',walls:[],floorTexture:'light-oak',
      floorImage:{forTexture:'light-oak',data:'data:image/webp;base64,UklaRg=='}}]}]};
    expect(readProject(project).floors[0].rooms[0].floorImage).toEqual(project.floors[0].rooms[0].floorImage);
    project.floors[0].rooms[0].floorImage.data = 'https://example.com/image.webp';
    expect(() => readProject(project)).toThrow('floorImage.data');
  });
});

it('interpolates one ceiling plane from the actual wall endpoints', async () => {
  const { ceilingHeightAt } = await import('$lib/utils/ceilingPlane');
  const f = floor();
  f.walls[0].startHeight = 400;
  f.walls[0].endHeight = 320;
  f.walls[3].startHeight = 400;
  f.ceilingAnchors = [{wallId:'top',end:'start'}, {wallId:'top',end:'end'}, {wallId:'left',end:'start'}];
  const height = ceilingHeightAt(f)!;
  expect(height({x:0,y:50})).toBe(400);
  expect(height({x:250,y:200})).toBe(360);
  expect(height({x:500,y:300})).toBe(320);
  f.walls[0].endHeight = 340;
  expect(ceilingHeightAt(f)!({x:250,y:200})).toBe(370);
});
