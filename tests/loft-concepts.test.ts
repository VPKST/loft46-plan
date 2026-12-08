import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layouts } from '$lib/loft/concepts/layouts';
import { shots } from '$lib/loft/concepts/shots';
import { arrangement } from '$lib/loft/concepts/zones';
import { footprint } from '$lib/loft/concepts/placements';
import { changingGuests, clashes, measureRoute, shellGeometry } from '$lib/loft/concepts/clearance';
import { fitIssue, validSelection } from '$lib/loft/concepts/selection';
import type { Config, Layout } from '$lib/loft/concepts/types';
import type { Project } from '$lib/models/types';

const room:Project=JSON.parse(readFileSync('static/loft/loft46.openplan.json','utf8'));
const shell=shellGeometry(room.floors[0]);
const setup=(layout:Layout,changes:Partial<Config>={}):Config=>({
  layout:layout.id,angle:'window-wide',mode:'photo',evening:false,extended:false,changes:{},...changes
});

describe('the furnished loft',()=>{
  it('retains the published guest room and individually editable fixtures',()=>{
    expect(room.id).toBe('loft46-v5');
    expect(room.floors[0].furniture.some(item=>item.id.startsWith('option-'))).toBe(false);
    expect(new Set(shots.map(s=>s.id)).size).toBe(shots.length);
    expect(new Set(shots.map(s=>s.source)).size).toBe(2);
  });

  it.each(layouts)('$name seats the specified adults with the tour route open',layout=>{
    for(const extended of [false,true]){
      const {places,seats,issues}=arrangement(layout,setup(layout,{extended}));
      expect(issues).toEqual([]);
      expect(clashes(places,shell)).toEqual([]);
      expect(seats.length).toBeGreaterThanOrEqual(12);
      expect(seats.length).toBeLessThanOrEqual(14);
      expect(places.filter(p=>p.role==='chair').length+seats.filter(s=>s.bench).length).toBe(seats.length);
      expect(places.filter(p=>p.key.startsWith('drink-'))).toHaveLength(seats.length);
      expect(places.filter(p=>p.key.startsWith('setting-'))).toHaveLength(seats.length);
      expect(measureRoute(shell,places).width).toBeGreaterThanOrEqual(63);
      const guests=changingGuests(shell,places);
      expect(guests).toHaveLength(2);
      expect(measureRoute(shell,places,guests).width).toBeLessThan(measureRoute(shell,places).width);
    }
  });

  it('keeps a single chair change independent of its table and its neighbours',()=>{
    const layout=layouts[0],choices=setup(layout);
    const original=arrangement(layout,choices),key='chair-1-1';
    const changed=arrangement(layout,{...choices,changes:{[key]:'dial2'}});
    expect(changed.places.find(p=>p.key===key)?.piece.id).toBe('dial2');
    expect(changed.places.filter(p=>p.key!==key)).toEqual(original.places.filter(p=>p.key!==key));
  });

  it('keeps the working area under the shelf clear and the oven feet on the chosen surface',()=>{
    const layout=layouts[0];
    for(const id of ['tesler-2035','microwave-white','microwave-green']){
      const {places}=arrangement(layout,setup(layout,{changes:{'kitchen-microwave':id}}));
      const shelf=places.find(p=>p.key==='kitchen-stand')!,oven=places.find(p=>p.key==='kitchen-microwave')!;
      const surface=footprint(shelf),body=footprint(oven);
      expect(shelf.piece.id).toBe('mw-wall-shelf');
      expect(shelf.elevation).toBeGreaterThan(86);
      expect(surface.x+surface.w/2-(body.x+body.w/2)).toBeCloseTo(11);
      expect(body.y-body.h/2-225).toBeCloseTo(6);
      expect(body.y+body.h/2).toBeLessThan(surface.y+surface.h/2);
      expect(oven.elevation).toBeCloseTo(123.1);
    }
  });

  it('can remove both the appliance and its support while inspecting the kitchen plinth',()=>{
    const {places}=arrangement(layouts[0],setup(layouts[0],{changes:{'kitchen-microwave':'none','kitchen-plinth':'none'}}));
    for(const key of ['kitchen-stand','kitchen-microwave','kitchen-plinth'])expect(places.find(p=>p.key===key)?.hidden).toBe(true);
    expect(places.find(p=>p.key==='kitchen-kettle')?.hidden).toBe(false);
  });

  it('keeps the freestanding microwave at the buffet and rejects that spot in the photo niche',()=>{
    const layout=layouts[0],choice=setup(layout,{niche:'buffet',changes:{'kitchen-stand':'mw-stand'}});
    expect(fitIssue(layout,choice,shell)).toBe('');
    expect(fitIssue(layout,{...choice,niche:'portrait'},shell)).toMatch(/кофе и сервировк/i);
  });

  it('removes unknown share fields and preserves the other valid choices after a collision',()=>{
    const layout=layouts[0];
    const choice=setup(layout,{niche:'buffet',changes:{'entry-mirror':'mirror-niche','kitchen-kettle':'qcooker','unrecognised':'white4'}});
    const result=validSelection(layout,choice,shell);
    expect(result.choice.changes).toEqual({'kitchen-kettle':'qcooker'});
    expect(result.notice).toMatch(/зеркал/);
  });
});
