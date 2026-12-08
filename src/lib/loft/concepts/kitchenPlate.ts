type Point = [number,number];
type Quad = [Point,Point,Point,Point];

/** Clear aperture and visible cabinet feet in each photographic plate, on a 300 × 400 grid. */
export const kitchenApertures:Record<string,Quad>={
  'from-entry':[[174.5,179.1],[201.9,179.2],[201.7,264.5],[174.1,264.2]],
  'tree-door':[[79.6,145.9],[141.4,148.4],[141.5,329.4],[79.7,335.5]],
  'kitchen-wide':[[182.5,176.8],[216.7,176.2],[218.8,287.0],[184.3,286.7]],
  'niche':[[286.0,117.7],[300,116.2],[300,306.2],[284.1,300.6]],
  'bench-front':[[6.2,128.6],[59.0,128.1],[59.4,299.8],[6.3,299.7]]
};
const plinthFaces:Record<string,Quad>={
  kitchen:[[45.2,368.2],[247.6,348.8],[247.0,363.4],[45.3,383.8]],
  'from-entry':[[174.5,247.9],[201.4,247.9],[201.4,252.5],[174.5,252.8]],
  'tree-door':[[79.8,283.4],[141.3,278.5],[141.3,285.5],[79.8,291.5]],
  'kitchen-wide':[[184.4,264.1],[217.9,263.9],[217.9,271.0],[184.4,270.8]],
  'niche':[[284.8,256.5],[300,258.4],[300,266.4],[284.8,264.3]],
  'bench-front':[[6.5,261.3],[59.3,260.8],[59.3,268.9],[6.5,269.1]]
};

/** The photographed lower edge is visible from jamb to tall cabinet. Remap the chosen flat finish
 * into those four corners so a provisional carcass height cannot leave the original feet showing. */
export function fittedPlinth(image:HTMLImageElement, id:string, shot:string) {
  const tones:Record<string,[string,string,string]>={
    'kick-pine':['#3f4030','#5b5c43','#69694f'],
    'kick-jade':['#37463c','#4f5c4d','#5f6b58'],
    'kick-oak':['#635139','#8a7353','#a28a69']
  };
  const colors=tones[id];
  const canvas=document.createElement('canvas');
  canvas.width=image.naturalWidth;
  canvas.height=image.naturalHeight;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0);
  const corners=plinthFaces[shot];
  if(!colors||!corners)return canvas;
  ctx.scale(canvas.width/300,canvas.height/400);
  const direct=shot==='kitchen';
  function point(u:number,v:number):Point{
    const top=corners[0].map((n,i)=>n+(corners[1][i]-n)*u);
    const bottom=corners[3].map((n,i)=>n+(corners[2][i]-n)*u);
    return [top[0]+(bottom[0]-top[0])*v,top[1]+(bottom[1]-top[1])*v];
  }
  ctx.beginPath();
  corners.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
  ctx.closePath();ctx.save();ctx.clip();
  const grad=ctx.createLinearGradient(...point(.5,0),...point(.5,1));
  grad.addColorStop(0,colors[0]);grad.addColorStop(.38,colors[1]);grad.addColorStop(1,colors[2]);
  ctx.fillStyle=grad;ctx.fillRect(0,0,300,400);
  function stroke(a:Point,b:Point,color:string,width:number){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  }
  if(id==='kick-oak'){
    for(let i=1;i<42;i++){
      const v=i/43;
      const start=(Math.sin(i*4.631)+1)*.32,end=Math.min(1,start+.25+.35*(Math.cos(i*2.52)+1));
      stroke(point(start,v),point(end,v+.007*Math.sin(i)),'rgba(61,43,23,.18)',.19);
    }
  }
  if(id==='kick-jade'&&direct)stroke(point(100/114,0),point(100/114,1),'rgba(38,50,37,.62)',.68);
  stroke(corners[0],corners[1],'rgba(32,32,21,.58)',direct?1.55:.55);
  stroke(corners[3],corners[2],'rgba(70,62,45,.60)',direct?.65:.3);
  if(!direct){
    ctx.fillStyle='rgba(6,9,6,.47)';
    ctx.fillRect(0,0,300,400);
  }
  ctx.restore();
  return canvas;
}
