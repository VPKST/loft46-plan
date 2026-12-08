type Point = [number,number];

/** The photographed lower edge is visible from jamb to tall cabinet. Remap the chosen flat finish
 * into those four corners so a provisional carcass height cannot leave the original feet showing. */
export function fittedPlinth(image:HTMLImageElement, id:string) {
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
  if(!colors)return canvas;
  ctx.scale(canvas.width/300,canvas.height/400);
  const corners:Point[]=[[45.2,368.2],[247.6,348.8],[247.0,363.4],[45.3,383.8]];
  function point(u:number,v:number):Point{
    const top=corners[0].map((n,i)=>n+(corners[1][i]-n)*u);
    const bottom=corners[3].map((n,i)=>n+(corners[2][i]-n)*u);
    return [top[0]+(bottom[0]-top[0])*v,top[1]+(bottom[1]-top[1])*v];
  }
  ctx.beginPath();
  corners.forEach(([x,y],i)=>{if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});
  ctx.closePath();ctx.save();ctx.clip();
  const grad=ctx.createLinearGradient(147,358.3,148.5,373.7);
  grad.addColorStop(0,colors[0]);grad.addColorStop(.38,colors[1]);grad.addColorStop(1,colors[2]);
  ctx.fillStyle=grad;ctx.fillRect(40,342,216,49);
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
  if(id==='kick-jade')stroke(point(100/114,0),point(100/114,1),'rgba(38,50,37,.62)',.68);
  stroke(corners[0],corners[1],'rgba(32,32,21,.58)',1.55);
  stroke(corners[3],corners[2],'rgba(70,62,45,.60)',.65);
  ctx.restore();
  return canvas;
}
