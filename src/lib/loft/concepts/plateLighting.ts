type Pane = [number, number][];

// Glazing only, in the 300 × 400 reference photographs. The frames, walls and entrance box retain the interior lighting.
const glazing: Record<string, Pane[]> = {
  'window-wide': [
    [[155,118],[173,114],[173,150],[155,153]], [[177,113],[220,104],[220,142],[177,149]],
    [[156,156],[205,150],[205,218],[156,217]], [[208,149],[220,147],[220,148],[208,151]],
    [[264,101],[299,94],[299,143],[264,146]]
  ],
  'window-close': [
    [[69,56],[96,53],[97,116],[69,119]], [[102,52],[167,44],[168,112],[102,115]],
    [[174,44],[205,41],[206,110],[175,112]], [[69,124],[131,120],[132,230],[69,229]],
    [[137,120],[208,116],[209,230],[137,230]], [[247,46],[294,40],[294,86],[247,89]]
  ],
  'window-table': [
    [[68,26],[99,26],[99,95],[68,95]], [[106,26],[179,26],[179,95],[106,95]],
    [[185,26],[215,26],[215,95],[185,95]], [[69,103],[142,103],[142,216],[69,216]],
    [[149,103],[216,103],[216,216],[149,216]], [[262,34],[299,31],[299,76],[262,105]]
  ],
  'foyer-side': [
    [[0,47],[18,52],[19,116],[0,113]], [[0,120],[19,123],[21,230],[0,234]],
    [[55,70],[91,82],[91,119],[81,118],[55,131]], [[97,83],[131,90],[131,125],[97,120]],
    [[136,92],[154,96],[155,128],[136,125]]
  ]
};

export function eveningPlate(image:HTMLImageElement|HTMLCanvasElement, shot:string) {
  const canvas=document.createElement('canvas');
  canvas.width=image instanceof HTMLImageElement?image.naturalWidth:image.width;
  canvas.height=image instanceof HTMLImageElement?image.naturalHeight:image.height;
  const ctx=canvas.getContext('2d')!;
  ctx.drawImage(image,0,0);
  ctx.scale(canvas.width/300,canvas.height/400);
  ctx.globalCompositeOperation='multiply';
  ctx.fillStyle='#bba994';
  ctx.fillRect(0,0,300,400);
  ctx.globalCompositeOperation='soft-light';
  const glow=ctx.createRadialGradient(161,134,3,161,134,305);
  glow.addColorStop(0,'rgba(255,215,155,.69)');
  glow.addColorStop(1,'rgba(61,74,95,.43)');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,300,400);
  const panes=glazing[shot];
  if(panes){
    ctx.save();
    ctx.beginPath();
    for(const [first,...rest] of panes){
      ctx.moveTo(first[0],first[1]);
      for(const point of rest)ctx.lineTo(point[0],point[1]);
      ctx.closePath();
    }
    ctx.clip();
    ctx.globalCompositeOperation='multiply';
    const sky=ctx.createLinearGradient(0,30,0,245);
    sky.addColorStop(0,'#364c6e');
    sky.addColorStop(.65,'#394e64');
    sky.addColorStop(1,'#243545');
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,300,400);
    ctx.globalCompositeOperation='screen';
    ctx.fillStyle='rgba(54,73,102,.44)';
    ctx.fillRect(0,0,300,400);
    ctx.restore();
  }
  return canvas;
}
