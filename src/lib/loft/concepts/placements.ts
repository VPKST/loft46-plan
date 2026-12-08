import { pieceById } from './pieces';
import type { Config, Layout, Piece, Placement, Rect, Seating } from './types';

export function footprint(p: Pick<Placement,'x'|'y'|'angle'|'piece'>): Rect {
  const turn = Math.abs(p.angle % 180) === 90;
  return {x:p.x,y:p.y,w:turn?p.piece.depth:p.piece.width,h:turn?p.piece.width:p.piece.depth};
}
export function dining(layout: Layout, config: Pick<Config,'changes'|'extended'>) {
  const serviceIds=['dulevo20','trianon','everyday'];
  const service=pieceById[serviceIds.includes(config.changes.settings)?config.changes.settings:'dulevo20'];
  const drinkIds=['glass-allegra','glass-acrylic','ami-mugs','none'];
  const drinkId=drinkIds.includes(config.changes.drinkware)?config.changes.drinkware:'glass-allegra';
  const drink=pieceById[drinkId==='none'?'glass-allegra':drinkId];
  const places: Placement[] = [], seats: Seating[] = [], issues: string[] = [];
  layout.tables.forEach((s,t) => {
    const key = 'table-'+(t+1), original = pieceById[s.model];
    const chosen = pieceById[config.changes[key]]?.kind === 'table' ? pieceById[config.changes[key]] : original;
    const table = {...chosen, width:config.extended && chosen.lengthOpen ? chosen.lengthOpen : chosen.width};
    const rad = s.angle*Math.PI/180, cos = Math.round(Math.cos(rad)), sin = Math.round(Math.sin(rad));
    // Keep the table edge next to the fixed bench when a narrower table is selected.
    const cx = s.bench && s.angle===90 ? 605-table.depth/2 : s.x, cy=s.y;
    const world = (u:number,v:number) => ({x:cx+u*cos-v*sin, y:cy+u*sin+v*cos});
    places.push({key,name:'Стол '+(t+1),piece:table,x:cx,y:cy,angle:s.angle,elevation:0,role:'table'});
    const covers:{u:number;v:number;du:number;dv:number;n:number;rotation:number}[]=[];
    const occupied:{u:number;v:number;r:number}[]=[];
    const sides = config.extended && chosen.lengthOpen && s.openSides ? s.openSides : s.sides;
    const ends = config.extended && chosen.lengthOpen && s.openEnds ? s.openEnds : s.ends;
    let n=0;
    function seat(u:number,v:number,du:number,dv:number,rotation:number,bench:boolean) {
      n++;
      const ck='chair-'+(t+1)+'-'+n;
      const chairId=config.changes[ck] || config.changes.chairs || layout.chair || 'chill4';
      const chair=pieceById[chairId]?.kind==='chair'?pieceById[chairId]:pieceById.chill4;
      const plateRadius=service.depth/2,plateInset=plateRadius+1.5;
      let centreU=u-du*plateInset;
      // Nearest side covers move in slightly to leave the end guest's plate its own corner.
      if(dv&&ends[u<0?0:1])centreU-=Math.sign(u)*2.8;
      const centreV=v-dv*plateInset,at=world(centreU,centreV);
      places.push({key:'setting-'+(t+1)+'-'+n,choiceKey:'settings',options:serviceIds,name:'Сервировка всех мест',piece:service,...at,angle:(s.angle+rotation)%360,elevation:table.height+.18,role:'finish'});
      occupied.push({u:centreU,v:centreV,r:plateRadius+.3});
      const acrossU=dv,acrossV=-du;
      for(const sign of [-1,1])for(const offset of [-6.5,0,6.5]){
        const side=sign*(service.width/2-2);
        occupied.push({u:centreU+acrossU*side+du*offset,v:centreV+acrossV*side+dv*offset,r:2.4});
      }
      covers.push({u,v,du,dv,n,rotation});
      if (bench) {
        const p=world(u+du*30,v+dv*30);
        if(p.y<336+21 || p.y>554-21) issues.push('Место на краю лавки выходит за опорную поверхность.');
        seats.push({...p,table:t,bench:true}); return;
      }
      const offset=chair.depth/2-8, p=world(u+du*offset,v+dv*offset);
      seats.push({...p,table:t,bench:false});
      places.push({key:ck,name:'Стул '+(t+1)+'.'+n,piece:chair,...p,angle:(s.angle+rotation+360)%360,elevation:0,role:'chair',table:t,pullX:(du*cos-dv*sin)*30,pullY:(du*sin+dv*cos)*30});
    }
    sides.forEach((count, side) => {
      const sign=side===0?-1:1, onBench = s.bench===(side===0?'minus':'plus');
      if(count && table.width/count < 54) issues.push('Для '+count+' взрослых вдоль кромки '+table.width+' см приходится меньше 54 см на человека.');
      for(let j=0;j<count;j++) seat((j+.5-count/2)*(table.width/count),sign*table.depth/2,0,sign,side===0?180:0,onBench);
    });
    if(ends[0]) seat(-table.width/2,0,-1,0,90,false);
    if(ends[1]) seat( table.width/2,0, 1,0,270,false);
    // Choose the closest clear spot to the upper-right of each setting within its actual tabletop.
    const glassRadius=Math.max(drink.width,drink.depth)/2,edge=glassRadius+1.0;
    for(const cover of covers){
      const idealU=cover.u-cover.du*24+cover.dv*19,idealV=cover.v-cover.dv*24-cover.du*19;
      let best:{u:number;v:number}|undefined,score=Infinity;
      for(let u=-table.width/2+edge;u<=table.width/2-edge;u+=2.5){
        for(let v=-table.depth/2+edge;v<=table.depth/2-edge;v+=2.5){
          const distance=(u-idealU)**2+(v-idealV)**2;
          if(distance>=score||occupied.some(p=>(u-p.u)**2+(v-p.v)**2<(glassRadius+p.r+.25)**2))continue;
          best={u,v};score=distance;
        }
      }
      if(!best)continue;
      occupied.push({...best,r:glassRadius});
      places.push({key:'drink-'+(t+1)+'-'+cover.n,choiceKey:'drinkware',options:drinkIds,
        name:'Стаканы или кружки за столами',piece:drink,...world(best.u,best.v),angle:(s.angle+cover.rotation)%360,
        elevation:table.height+.18,role:'finish',hidden:drinkId==='none'});
    }
  });
  const cushion=pieceById[config.changes.cushion]?.kind==='cushion'?pieceById[config.changes.cushion]:pieceById['pad-three'];
  const base=['base-birch','base-linen'].includes(config.changes.base)?pieceById[config.changes.base]:pieceById['base-linen'];
  places.push({key:'cushion',name:'Подушка лавки',piece:cushion,x:632,y:445,angle:90,elevation:37.6,role:'bench'},
    {key:'base',name:'Основание лавки',piece:base,x:612.8,y:445,angle:90,elevation:4,role:'bench'});
  return {places,seats,issues};
}
