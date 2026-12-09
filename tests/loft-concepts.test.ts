import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { layouts } from '$lib/loft/concepts/layouts';
import { photographs, matchingPhoto, photoConfig, previewForAngle } from '$lib/loft/concepts/photoAlbum';
import { readSelection, selectionParams } from '$lib/loft/concepts/configUrl';
import { shots } from '$lib/loft/concepts/shots';
import { arrangement } from '$lib/loft/concepts/zones';
import { economicalSupper, economicalWorkshop, economicalLounge, readPreset } from '$lib/loft/concepts/description';
import { cameraParam, readCamera } from '$lib/loft/concepts/cameraLink';
import { studioDoor, kitchenCounter, liningDepth } from '$lib/loft/concepts/roomFixtures';
import { footprint } from '$lib/loft/concepts/placements';
import { changingGuests, clashes, measureRoute, shellGeometry, storageApproach } from '$lib/loft/concepts/clearance';
import { fitIssue, validSelection } from '$lib/loft/concepts/selection';
import type { Config, Layout } from '$lib/loft/concepts/types';
import type { Project } from '$lib/models/types';
import { StudioMirrors } from '$lib/loft/concepts/studioLighting';
import type { Mesh } from 'three';

const room:Project=JSON.parse(readFileSync('static/loft/loft46.openplan.json','utf8'));
const shell=shellGeometry(room.floors[0]);
const setup=(layout:Layout,changes:Partial<Config>={}):Config=>({
  layout:layout.id,angle:'window-wide',mode:'photo',evening:false,extended:false,changes:{},...changes
});

describe('the furnished loft',()=>{
  it('removes the applied vestibule slats from both saved plan representations',()=>{
    const slats=['entry-slats-one','entry-slats-two'];
    expect(room.floors[0].furniture.some(item=>slats.includes(item.id))).toBe(false);
    expect(room.projectPackage!.mapping.some(item=>slats.includes(item.webId))).toBe(false);
    expect(room.customModels?.some(model=>model.id==='foyer-slats')).toBe(false);
    expect(room.floors[0].furniture.some(item=>item.id==='entry-mirror')).toBe(true);
  });

  it('uses the owner’s painted wall and ceiling-length curtains for new arrangements',()=>{
    const mural=room.floors[0].furniture.find(item=>item.id==='tree-mural')!;
    const mesh=room.customModels!.find(model=>model.id===mural.customModelId)!;
    expect(mesh.name).toBe('Три цветных пятна над лавкой');
    const config=setup(layouts[0]);
    const open=arrangement(layouts[0],config).places;
    const closed=arrangement(layouts[0],{...config,shaded:true}).places;
    const panels=open.filter(item=>item.choiceKey==='window-treatment');
    expect(panels).toHaveLength(2);
    expect(panels.every(p=>p.piece.form==='fabric'&&p.elevation===2&&p.piece.height>390)).toBe(true);
    expect(closed.find(item=>item.choiceKey==='window-treatment')!.piece.width).toBeGreaterThan(panels[0].piece.width);
    expect(open.some(item=>!item.hidden&&item.key==='wc-mirror')).toBe(false);
  });

  it('keeps the stepped chair cupboard, both pine racks and stored chairs individually editable',()=>{
    const layout=layouts.find(l=>l.id==='extend-bench')!,original=setup(layout);
    for(const [suffix,ids] of [['step',['ash198','albert159','albert115']],['inside',['ash198-inside','albert159','albert115']],['maple',['maple185','maple185']]] as const){
      const photo=photographs.find(p=>p.id==='wall-tall-'+suffix)!;
      const c=readSelection(selectionParams(photoConfig(photo,original)));
      expect(validSelection(layout,c,shell).notice).toBe('');
      expect(matchingPhoto(c,null)?.id).toBe(photo.id);
      const {places,seats}=arrangement(layout,c), units=places.filter(p=>p.role==='storage'&&!p.hidden);
      expect(units.map(p=>p.piece.id)).toEqual(ids);
      units.forEach((unit,i)=>{
        expect(unit.y-unit.piece.depth/2).toBe(12);
        if(i)expect(unit.x-unit.piece.width/2).toBe(units[i-1].x+units[i-1].piece.width/2);
      });
      expect(seats).toHaveLength(arrangement(layout,original).seats.length);
      const stored=places.filter(p=>p.piece.id==='nika-folded');
      expect(stored.length).toBe(suffix==='inside'?3:0);
      stored.forEach((chair,i)=>{
        expect(chair.x).toBe(units[0].x);
        expect(chair.elevation+chair.piece.height).toBeLessThan(167);
        expect(chair.y+chair.piece.depth/2).toBeLessThan(12+units[0].piece.depth-1.8);
        if(i)expect(chair.y-stored[i-1].y).toBeGreaterThan(chair.piece.depth);
      });
      expect(clashes(places,shell)).toEqual([]);
      expect(storageApproach(shell,places)!.open).toBeGreaterThan(90);
    }
  });
  it('keeps the two storage alternatives on the hall side and preserves each choice across views',()=>{
    const layout=layouts.find(l=>l.id==='extend-bench')!,original=setup(layout);
    const before=measureRoute(shell,arrangement(layout,original).places);
    for(const [id,count,width,depth] of [['wall-storage-low',1,159,35],['wall-storage-pair',2,160,42]] as const){
      const photo=photographs.find(p=>p.id===id)!;
      const restored=readSelection(selectionParams(photoConfig(photo,original)));
      const {choice,notice}=validSelection(layout,restored,shell);
      expect(notice).toBe('');
      expect(matchingPhoto(choice,null)?.id).toBe(id);
      expect(previewForAngle('storage-wall',choice).id).toBe(id);
      const {places}=arrangement(layout,choice),units=places.filter(p=>p.role==='storage'&&!p.hidden);
      expect(units).toHaveLength(count);
      expect(units.reduce((sum,p)=>sum+p.piece.width,0)).toBe(width);
      expect(units.every(p=>p.angle===180&&p.piece.depth===depth&&p.y-depth/2===12)).toBe(true);
      if(count===2)expect(units[1].x-units[0].x).toBe(units[0].piece.width);
      expect(clashes(places,shell)).toEqual([]);
      expect(measureRoute(shell,places).width).toBe(before.width);
      const gap=storageApproach(shell,places)!;
      expect(gap.open).toBeGreaterThan(90);
      expect(gap.closed-gap.open).toBe(units[0].pullY);
    }
    const empty=photoConfig(photographs.find(p=>p.id==='wall-storage-empty')!,original);
    expect(arrangement(layout,empty).places.some(p=>p.role==='storage'&&!p.hidden)).toBe(false);
    expect(storageApproach(shell,arrangement(layout,empty).places)).toBeNull();
    const crowded={...empty,layout:'salon'};
    expect(matchingPhoto(crowded,null)).toBeNull();
  });
  it('keeps straight dining axes and uses level front views for parallel comparisons',()=>{
    for(const layout of layouts){
      for(const p of arrangement(layout,setup(layout)).places){
        if(p.piece.kind==='table'||p.piece.kind==='desk')expect(p.angle%90).toBe(0);
      }
    }
    for(const shot of shots){
      expect(shot.roll??0).toBe(0);
      expect(previewForAngle(shot.id,setup(layouts[0])).angle).toBe(shot.id);
    }
    for(const id of ['bench-front','kitchen-wide','niche','window-table','window-close','window-wide']){
      const shot=shots.find(s=>s.id===id)!;
      expect(shot.position[1]).toBe(shot.target[1]);
      expect(shot.position[2]).toBe(shot.target[2]);
    }
  });
  it('uses a constant depth bias for the tile lining behind the painted dining wall',()=>{
    const tile=room.floors[0].furniture.find(p=>p.id==='wc-door-lining')!;
    const bench=room.floors[0].furniture.find(p=>p.id==='hall-bench')!;
    const depth={polygonOffset:true as const,polygonOffsetFactor:-2,polygonOffsetUnits:-6};
    expect(liningDepth(tile,depth)).toEqual({...depth,polygonOffsetFactor:0});
    expect(liningDepth(bench,depth)).toBe(depth);
  });
  it('retains the chosen paint, access grille and heater guards when a photo link is reopened',()=>{
    for(const photo of photographs){
      const choice=photoConfig(photo,setup(layouts[0]));
      expect(matchingPhoto(readSelection(selectionParams(choice)),photo.id)?.id).toBe(photo.id);
    }
    const heat=photoConfig(photographs.find(p=>p.id==='heat-guards')!,setup(layouts[0]));
    const pieces=arrangement(layouts.find(l=>l.id===heat.layout)!,heat).places;
    expect(pieces.filter(p=>p.role==='guard')).toHaveLength(2);
    expect(clashes(pieces,shell)).toEqual([]);
    expect(pieces.some(p=>p.key==='entry-mat')).toBe(false);
    const fixed=room.floors[0].furniture;
    expect(fixed.find(p=>p.id==='radiator-window')?.customModelId).not.toBe(fixed.find(p=>p.id==='radiator-end')?.customModelId);
  });
  it('round-trips an orbit camera and drops corrupt or degenerate links',()=>{
    const saved={kind:'orbit' as const,section:false,eye:[-56.57,420,187] as [number,number,number],target:[405,134,289] as [number,number,number],fov:48.2};
    expect(readCamera(cameraParam(saved)!)).toEqual(saved);
    for(const text of ['o,1,1,2,3,1,2,3,50','w,1,NaN,0,0,8,2,5,50','m,0,1,2,3,4,5,6,999','z,0,0,0,0,1,2,3,50'])expect(readCamera(text)).toBeUndefined();
  });
  it('fits a complete coffee service on every buffet, including the shallow sideboard',()=>{
    const choice=economicalSupper('used'), layout=layouts.find(item=>item.id===choice.layout)!;
    for(const cabinet of ['gg120','credo110','brown120-used','bari']) {
      const state=arrangement(layout,{...choice,changes:{...choice.changes,'niche-buffet':cabinet,'niche-napkins':'napkin-diamond'}});
      const table=footprint(state.places.find(p=>p.key==='niche-buffet')!);
      const top=state.places.filter(p=>/^niche-(tray|jug|napkins|cup-\d+|plant)$/.test(p.key));
      expect(top).toHaveLength(6);
      for(const [index,p] of top.entries()){
        const a=footprint(p);
        expect(Math.abs(a.x-table.x)+a.w/2).toBeLessThanOrEqual(table.w/2);
        expect(Math.abs(a.y-table.y)+a.h/2).toBeLessThanOrEqual(table.h/2);
        for(const other of top.slice(index+1)) {
          const b=footprint(other);
          expect(Math.abs(a.x-b.x)>(a.w+b.w)/2||Math.abs(a.y-b.y)>(a.h+b.h)/2).toBe(true);
        }
      }
      const tray=state.places.find(p=>p.key==='niche-tray')!, bowl=state.places.find(p=>p.key==='niche-bowl')!;
      expect(bowl.x).toBe(tray.x);expect(bowl.y).toBe(tray.y);
      expect(bowl.elevation-tray.elevation).toBeCloseTo(.9);
    }
  });
  it('allows shoes to project from each shallow rack and marks the occupied entrance at its true bottleneck',()=>{
    const choice=economicalSupper('used'),layout=layouts.find(l=>l.id===choice.layout)!;
    for(const id of ['shoe-iron-two','shoe-rusa']){
      const {places}=arrangement(layout,{...choice,changes:{...choice.changes,'entry-shoes':id}});
      const rack=places.find(p=>p.key==='entry-shoes')!;
      expect(rack.piece.depth+Math.abs(rack.pullY??0)).toBeCloseTo(30);
      expect(clashes(places,shell)).toEqual([]);
      expect(measureRoute(shell,places).at).toBe('дверь санузла');
      const guests=changingGuests(shell,places);
      expect(guests).toHaveLength(2);
      const route=measureRoute(shell,places,guests);
      expect(route.width).toBe(54);
      expect(route.at).toBe('у вешалок в тамбуре');expect(route.pinch).toEqual(route.path[0]);
    }
  });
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

  it('keeps the same twelve supper places and coffee service with either chair set',()=>{
    const layout=layouts.find(l=>l.id==='reception')!;
    for(const seating of ['new','used'] as const){
      const choice=economicalSupper(seating);
      expect(fitIssue(layout,choice,shell)).toBe('');
      const {places,seats}=arrangement(layout,choice);
      expect(seats).toHaveLength(12);
      expect(seats.filter(s=>s.bench)).toHaveLength(4);
      expect(places.filter(p=>p.role==='chair').map(p=>p.piece.id)).toEqual(Array(8).fill(seating==='used'?'vienna-used':'white4'));
      expect(places.find(p=>p.key==='niche-buffet')?.piece.id).toBe('gg120');
    }
  });

  it('fits a shared fourteen-person window banquet with two bench places',()=>{
    const choice=readPreset('banquet')!,layout=layouts.find(l=>l.id===choice.layout)!;
    expect(fitIssue(layout,choice,shell)).toBe('');
    const {seats,places}=arrangement(layout,choice);
    expect(seats).toHaveLength(14);
    expect(seats.filter(s=>s.bench)).toHaveLength(2);
    expect(places.filter(p=>p.role==='chair').map(p=>p.piece.id)).toEqual(Array(12).fill('vienna-used'));
    expect(places.find(p=>p.key==='cushion')?.piece.id).toBe('pad-budget');
    expect(places.find(p=>p.key==='entry-shoes')?.piece.id).toBe('shoe-iron-two');
  });

  it('counts the only available Ridberg across both the dining room and the host desk',()=>{
    const layout=layouts[0],changes={'chair-1-1':'ridberg-used'};
    const one=setup(layout,{niche:'work',changes});
    expect(arrangement(layout,one).issues).toEqual([]);
    expect(arrangement(layout,{...one,changes:{...changes,'niche-host':'ridberg-used'}}).issues.join(' ')).toMatch(/один стул Ridberg/);
    expect(fitIssue(layout,setup(layout,{changes:{chairs:'ridberg-used'}}),shell)).toMatch(/один стул Ridberg/);
  });

  it('keeps the dining, host and lounge seats distinct in the two furnished presets',()=>{
    for(const choice of [economicalWorkshop(),economicalLounge()]){
      const layout=layouts.find(l=>l.id===choice.layout)!;
      expect(fitIssue(layout,choice,shell)).toBe('');
      const {places,seats}=arrangement(layout,choice);
      expect(seats).toHaveLength(12);
      expect(places.filter(p=>p.key.startsWith('drink-'))).toHaveLength(12);
      expect(measureRoute(shell,places).width).toBe(66);
      const supplies=places.filter(p=>p.role==='niche').map(p=>p.piece.id);
      if(choice.layout==='salon')expect(supplies).toEqual(expect.arrayContaining(['moroko-used','nasteka-used']));
      else expect(supplies).toEqual(expect.arrayContaining(['chloe-used','credo110']));
    }
  });

  it('reserves the single resale table when it is on coffee service',()=>{
    const layout=layouts.find(l=>l.id==='reception')!,choice=economicalSupper();
    const changes={...choice.changes,'niche-buffet':'brown120-used'};
    expect(arrangement(layout,{...choice,changes}).issues).toEqual([]);
    expect(arrangement(layout,{...choice,changes:{...changes,'table-3':'brown120-used'}}).issues.join(' ')).toMatch(/один прямоугольный стол/);
  });

  it('opens the inner vestibule door on the photographed hinge and fits two people at the budget rack',()=>{
    const door=studioDoor(room.floors[0].doors.find(d=>d.id==='to-hall')!);
    expect(door.swingDirection).toBe('right');
    expect(room.floors[0].doors.find(d=>d.id==='to-hall')!.swingDirection).toBe('left');
    const config=economicalSupper('used'),layout=layouts.find(l=>l.id===config.layout)!;
    const {places}=arrangement(layout,config),guests=changingGuests(shell,places);
    expect(guests).toHaveLength(2);
    expect(measureRoute(shell,places,guests).width).toBe(54);
  });

  it('sets each oven on the existing counter, clear of the basin, kettle and serving pieces',()=>{
    const layout=layouts[0],counter=kitchenCounter;
    const left=counter.y-counter.width/2, rim=counter.y+counter.bowlOffset-counter.bowlWidth/2-counter.rim;
    for(const id of ['tesler-2035','microwave-white','microwave-green']){
      const {places}=arrangement(layout,setup(layout,{changes:{'kitchen-microwave':id,'kitchen-jug':'jug-archimed','kitchen-board':'board-vetta'}}));
      const oven=places.find(p=>p.key==='kitchen-microwave')!,body=footprint(oven);
      expect(places.some(p=>p.key==='kitchen-stand')).toBe(false);
      expect(oven.elevation).toBe(counter.top);
      expect(body.y-body.h/2).toBeCloseTo(left+2);
      expect(body.y+body.h/2).toBeLessThan(rim);
      expect(body.x-body.w/2).toBeGreaterThan(counter.x-counter.depth/2);
      expect(body.x+body.w/2).toBeLessThan(counter.x+counter.depth/2);
      const equipment=places.filter(p=>['kitchen-microwave','kitchen-board','kitchen-jug','kitchen-kettle'].includes(p.key)).map(footprint);
      equipment.forEach((a,i)=>equipment.slice(0,i).forEach(b=>expect(Math.abs(a.x-b.x)*2>=a.w+b.w||Math.abs(a.y-b.y)*2>=a.h+b.h).toBe(true)));
    }
  });

  it('ignores a retired shelf link and can hide the appliance independently',()=>{
    const layout=layouts[0],choice=setup(layout,{changes:{'kitchen-stand':'mw-stand','kitchen-microwave':'none','kitchen-plinth':'none'}});
    const corrected=validSelection(layout,choice,shell);
    expect(corrected.choice.changes).toEqual({'kitchen-microwave':'none','kitchen-plinth':'none'});
    const {places}=arrangement(layout,choice);
    expect(places.some(p=>p.key==='kitchen-stand')).toBe(false);
    expect(places.find(p=>p.key==='kitchen-microwave')?.hidden).toBe(true);
    expect(places.find(p=>p.key==='kitchen-kettle')?.hidden).toBe(false);
  });

  it('removes unknown share fields and preserves the other valid choices after a collision',()=>{
    const layout=layouts[0];
    const choice=setup(layout,{niche:'buffet',changes:{'entry-mirror':'mirror-niche','kitchen-kettle':'qcooker','unrecognised':'white4'}});
    const result=validSelection(layout,choice,shell);
    expect(result.choice.changes).toEqual({'kitchen-kettle':'qcooker'});
    expect(result.notice).toMatch(/зеркал/);
  });
});


it('clips the reflected room to the capsule glass and keeps right-hand storage separate',()=>{
  const changes={'wc-mirror':'capsule-4060','wc-side':'leron-30','wc-boiler':'boiler-shutters','wc-drain':'drain-short'};
  const places=arrangement(layouts[0],setup(layouts[0],{changes})).places;
  const mirror=places.find(p=>p.key==='wc-mirror')!,side=places.find(p=>p.key==='wc-side')!;
  expect(side.x+side.piece.width/2).toBeLessThan(mirror.x-mirror.piece.width/2);
  const surface=new StudioMirrors();
  try{
    surface.rebuild([{...room.floors[0].furniture[0],id:'option-wc-mirror',customModelId:'lc-capsule-4060',width:40,height:60,depth:1.6}]);
    const positions=(surface.group.children[0] as Mesh).geometry.getAttribute('position');
    for(let i=0;i<positions.count;i++){
      const capY=Math.max(0,Math.abs(positions.getY(i))-10);
      expect(Math.hypot(positions.getX(i),capY)).toBeLessThanOrEqual(19.501);
    }
  }finally{surface.dispose();}
});
