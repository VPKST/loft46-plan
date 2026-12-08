import { studioDoor, washbasin, kitchenCounter } from './roomFixtures';
import type { Floor } from '$lib/models/types';
import { doorSymbol } from '$lib/utils/doorSymbol';
import { footprint } from './placements';
import type { Placement, Rect } from './types';

type Point = { x:number; y:number };
export type Box = Rect & { id:string; name:string };
type Arc = { x:number;y:number;r:number;from:number;to:number };
const GRID=3;
const bounding=(x1:number,y1:number,x2:number,y2:number,margin=0):Rect=>({x:(x1+x2)/2,y:(y1+y2)/2,w:Math.abs(x2-x1)+margin*2,h:Math.abs(y2-y1)+margin*2});
const intersection=(a:Rect,b:Rect,tol=0)=>Math.abs(a.x-b.x)*2<a.w+b.w-2*tol && Math.abs(a.y-b.y)*2<a.h+b.h-2*tol;
const wallNames:Record<string,string>={'top':'стена','bottom':'стена с арками','facade':'фасад','right':'наружная стена','entry-end':'стена тамбура','entry-side':'стена тамбура','service-side':'стена кухни и санузла','service-front':'стена ниши','wc-divider':'стена санузла'};
export function shellGeometry(floor:Floor) {
  const solids:Box[]=[],walls:Box[]=[],leaves:Box[]=[],arcs:Arc[]=[];
  for(const wall of floor.walls) {
    const {start:a,end:b}=wall,dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
    const doors=floor.doors.filter(d=>d.wallId===wall.id).map(studioDoor).sort((a,b)=>a.position-b.position);
    let at=0;
    function segment(end:number) {
      if(end<=at) return;
      const r=bounding(a.x+ux*at,a.y+uy*at,a.x+ux*end,a.y+uy*end);
      r.w+=Math.abs(uy)*wall.thickness; r.h+=Math.abs(ux)*wall.thickness;
      walls.push({...r,id:wall.id,name:wallNames[wall.id]??'стена'});
    }
    for(const door of doors) {
      segment(door.position*len-door.width/2);
      at=door.position*len+door.width/2;
      for(const symbol of doorSymbol(wall,door)){
        if(symbol.role==='swing') arcs.push({x:symbol.cx,y:symbol.cy,r:symbol.r,from:symbol.from,to:symbol.to});
        if(symbol.role==='leaf' && door.type!=='opening') {
          const [a,b]=symbol.points;
          leaves.push({...bounding(a.x,a.y,b.x,b.y,1.8),id:door.id,name:'открытая дверь'});
        }
      }
    }
    segment(len);
  }
  for(const [id,name] of Object.entries({'hall-bench':'лавка','radiator-window':'конвектор под окном','radiator-end':'боковой прибор отопления','olive-sink':'кухонные шкафы','fridge':'холодильник','bath-toilet':'унитаз','bath-vanity':'тумба раковины','hall-mural-wall':'выступ стены'})){
    const o=floor.furniture.find(f=>f.id===id); if(!o || !o.width || !o.depth) continue;
    if(id==='olive-sink'){
      solids.push({id,name,x:kitchenCounter.x,y:kitchenCounter.y,w:kitchenCounter.depth,h:kitchenCounter.width});
      continue;
    }
    if(id==='bath-vanity'){
      solids.push({id,name,x:washbasin.x,y:washbasin.y,w:washbasin.width,h:washbasin.depth});
      continue;
    }
    const quarter=Math.abs(o.rotation%180)===90;
    solids.push({id,name,x:o.position.x,y:o.position.y,w:quarter?o.depth:o.width,h:quarter?o.width:o.depth});
  }
  return {walls,leaves,arcs,solids};
}
export function swept(p:Placement):Rect {
  const r=footprint(p), dx=p.pullX??0,dy=p.pullY??0;
  return {x:r.x+dx/2,y:r.y+dy/2,w:r.w+Math.abs(dx),h:r.h+Math.abs(dy)};
}
export type Shell = ReturnType<typeof shellGeometry>;
export function obstacles(places:Placement[]):Box[] {
  return places.filter(p=>!p.hidden&&p.elevation<115 && !['bench','mat','wall','finish'].includes(p.role)).map(p=>({...swept(p),id:p.key,name:p.name}));
}

/** Free depth perpendicular to the cabinet fronts, over the whole width of the run. */
export function storageApproach(shell:Shell,places:Placement[]) {
  const units=places.filter(p=>p.role==='storage'&&!p.hidden);
  if(!units.length)return null;
  const keys=new Set(units.map(p=>p.key));
  const obstaclesAhead=[...shell.walls,...shell.leaves,...shell.solids,...obstacles(places)].filter(r=>!keys.has(r.id));
  let closed=Infinity,open=Infinity;
  for(const p of units){
    const r=footprint(p),face=r.y+r.h/2;
    for(const a of obstaclesAhead){
      if(a.x+a.w/2<=r.x-r.w/2||a.x-a.w/2>=r.x+r.w/2||a.y+a.h/2<=face)continue;
      const gap=a.y-a.h/2-face;
      closed=Math.min(closed,gap);open=Math.min(open,gap-(p.pullY??0));
    }
  }
  return Number.isFinite(closed)?{closed:Math.floor(Math.max(0,closed)),open:Math.floor(Math.max(0,open))}:null;
}
function intersectsDoorSweep(rect:Rect, arcs:Arc[]):boolean {
  return arcs.some(arc => {
    for(let step=0; step<=48; step++){
      const angle = arc.from + (arc.to-arc.from)*step/48;
      const dx = Math.cos(angle), dy = Math.sin(angle);
      // Slab intersection with the entire rotating leaf, including its thickness.
      let begin=0, end=arc.r;
      for(const [center, length, origin, direction] of [[rect.x,rect.w,arc.x,dx],[rect.y,rect.h,arc.y,dy]]) {
        const a = center - length/2 - 1.8 - origin, b = center + length/2 + 1.8 - origin;
        if(Math.abs(direction)<1e-8) {
          if(a>0 || b<0){end=-1;break;}
        } else {
          begin=Math.max(begin, Math.min(a/direction,b/direction));
          end=Math.min(end, Math.max(a/direction,b/direction));
        }
      }
      if(end>=begin)return true;
    }
    return false;
  });
}

/** Space occupied by two guests at the rails, including their coats. Dimensions are a planning allowance. */
export function changingGuests(shell:Shell, places:Placement[]): Box[] {
  const fixtures=[...shell.walls,...shell.solids,...obstacles(places)];
  const guests:Box[]=[];
  for(const hookX of [65,155]){
    // A guest can step slightly to either side of the hook while hanging a coat.
    // Keep each shoulder envelope within reach and clear the whole swing of the door.
    let found=false;
    for(const x of [hookX,hookX-13,hookX+13]){
      for(const y of [211,202,192,181,168,155]){
        const guest:Box={x,y,w:50,h:48,id:'guest-'+guests.length,name:'Гость в тамбуре'};
        if([...fixtures,...guests].some(o=>intersection(guest,o)) || intersectsDoorSweep(guest,shell.arcs))continue;
        guests.push(guest);
        found=true;
        break;
      }
      if(found)break;
    }
  }
  return guests;
}

export function clashes(places:Placement[], shell:Shell):string[] {
  const results=new Set<string>(),rects=obstacles(places);
  for(let i=0;i<rects.length;i++){
    const r=rects[i],p=places.find(o=>o.key===r.id)!;
    for(const s of [...shell.walls,...shell.leaves,...shell.solids]){
      if((p.key==='guard-window'&&s.id==='radiator-window')||(p.key==='guard-side'&&s.id==='radiator-end'))continue;
      if(intersection(r,s,0.8))results.add(p.name+' пересекает '+s.name+'.');
    }
    if(intersectsDoorSweep(r,shell.arcs))results.add('Открывающееся полотно задевает '+p.name.toLowerCase()+'.');
    for(let j=0;j<i;j++){
      const other=rects[j];
      if(p.role==='chair' && other.id==='table-'+((p.table??0)+1))continue;
      if(intersection(r,other,1)) results.add(p.name+' и '+other.name.toLowerCase()+' пересекаются при отодвигании.');
    }
  }
  return [...results];
}
const NX=291, NY=193;
function fillDistances(rectangles:Box[],grid:Float32Array) {
  const span=90; // Distances over 90 cm cannot limit this route through a 70 cm door.
  for(const r of rectangles){
    const l=r.x-r.w/2,t=r.y-r.h/2,rr=r.x+r.w/2,bb=r.y+r.h/2;
    const x0=Math.max(0,Math.floor((l-span)/GRID)), x1=Math.min(NX-1,Math.ceil((rr+span)/GRID));
    const y0=Math.max(0,Math.floor((t-span)/GRID)), y1=Math.min(NY-1,Math.ceil((bb+span)/GRID));
    for(let y=y0;y<=y1;y++) {
      const dy=Math.max(t-y*GRID,0,y*GRID-bb);
      for(let x=x0;x<=x1;x++){
        const dx=Math.max(l-x*GRID,0,x*GRID-rr), n=y*NX+x;
        grid[n]=Math.min(grid[n],dx*dx+dy*dy);
      }
    }
  }
}
const cached=new WeakMap<Shell,Float32Array>();
export function measureRoute(shell:Shell,places:Placement[],guests:Box[]=[]) {
  let base=cached.get(shell);
  if(!base){base=new Float32Array(NX*NY).fill(8100);fillDistances([...shell.walls,...shell.leaves,...shell.solids],base);cached.set(shell,base);}
  const grid=base.slice();fillDistances([...obstacles(places),...guests],grid);
  const ix=(x:number,y:number)=>Math.round(y/GRID)*NX+Math.round(x/GRID),start=ix(115,155),end=ix(746,468);
  const visits=new Uint16Array(grid.length), prior=new Int32Array(grid.length),queue=new Int32Array(grid.length);
  let generation=0;
  function reachable(width:number){
    const min=(width/2)**2;
    if(grid[start]<min||grid[end]<min)return false;
    generation++;let front=0,back=1;queue[0]=start;visits[start]=generation;prior[start]=-1;
    while(front<back){
      const k=queue[front++];if(k===end)return true;
      for(const delta of [1,NX,-1,-NX]){
        const v=k+delta;
        if(v<0||v>=grid.length||visits[v]===generation||grid[v]<min)continue;
        if(delta===1&&v%NX===0||delta===-1&&k%NX===0)continue;
        prior[v]=k;visits[v]=generation;queue[back++]=v;
      }
    }
    return false;
  }
  let lo=0,hi=72;
  while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(reachable(mid))lo=mid;else hi=mid;}
  if(lo<2||!reachable(lo))return {width:0,path:[] as Point[],pinch:{x:0,y:0},at:'маршрут перекрыт'};
  const raw:Point[]=[];let min=Infinity,pinch={x:0,y:0};
  for(let k=end;k!==-1;k=prior[k]){
    const p={x:k%NX*GRID,y:Math.floor(k/NX)*GRID};
    raw.push(p);if(grid[k]<min){min=grid[k];pinch=p;}
  }
  raw.reverse();
  const path=raw.filter((p,i)=>!i||i===raw.length-1||((p.x-raw[i-1].x)!==(raw[i+1].x-p.x)));
  // A fixed endpoint that cannot admit the next centimetre limits every possible route.
  // A shortest route at this width may also brush a wall elsewhere in a wider doorway.
  const nextRadiusSquared=((lo+1)/2)**2;
  const startLimits=grid[start]<nextRadiusSquared;
  if(startLimits)pinch=raw[0];
  else if(grid[end]<nextRadiusSquared)pinch=raw[raw.length-1];
  const at=startLimits&&guests.length?'у вешалок в тамбуре':pinch.x>650&&pinch.y>385?'дверь санузла':pinch.x>640?'вход в кухню':pinch.x<305?'выход из тамбура':'между мебелью в зале';
  return {width:lo,path,pinch,at};
}
