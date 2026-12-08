import * as THREE from 'three';

/** Reconstruct the visible upholstery and frames of the specific lounge pieces, in centimetres. */
export function loungeModel(piece, { add, box, post, ellipsoid, disc }) {
  const { width:w, height:h, depth:d, seatHeight:sh, tone, frame, form } = piece;
  function sideRail(x, y0, z0, y1, z1, thickness, broad, colour=frame) {
    const rail = new THREE.BoxGeometry(thickness, Math.hypot(y1-y0,z1-z0), broad);
    add(rail,colour,x,(y1+y0)/2,(z1+z0)/2,[Math.atan2(z1-z0,y1-y0),0,0]);
  }
  function feet(height, chrome) {
    for(const side of [-1,1]) for(const end of [-1,1]) {
      const x=side*w*.423,z=end*d*.374;
      post(frame,x,.7,z,x-(chrome?0:side*.8),height,z-(chrome?0:end*1.6),chrome?1.65:1.55,chrome?1.65:2.45,chrome);
      if(chrome)disc('#747872',x,.45,z,1.67,.9);
    }
  }
  function piping(points, radius, colour, closed=false) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),closed);
    add(new THREE.TubeGeometry(curve,Math.max(14,points.length*5),radius,7,closed),colour,0,0,0);
  }
  function welt(width, height, y, z, colour, tilt=0) {
    const radius=2.1, x=width/2, tip=height/2, points=[];
    for(const [centerX,centerY,from] of [[x-radius,tip-radius,0],[-x+radius,tip-radius,90],[-x+radius,-tip+radius,180],[x-radius,-tip+radius,270]]) {
      for(let j=0;j<=4;j++){
        const a=(from+j*22.5)*Math.PI/180,py=centerY+Math.sin(a)*radius;
        points.push([centerX+Math.cos(a)*radius,y+py*Math.cos(tilt),z+py*Math.sin(tilt)]);
      }
    }
    piping(points,.32,colour,true);
  }
  function backZ(y,centerY,centerZ,thickness,angle) {
    return centerZ+Math.tan(angle)*(y-centerY)-thickness/(2*Math.cos(angle));
  }
  if(form==='split-bucket') {
    const verts=[],uv=[],faces=[],rings=14,slices=112,layerSize=(rings+1)*(slices+1);
    for(let skin=0;skin<2;skin++)for(let row=0;row<=rings;row++)for(let i=0;i<=slices;i++){
      const theta=2*Math.PI*i/slices,x=Math.cos(theta),z=Math.sin(theta);
      const notched=z>0?Math.abs(Math.atan2(x,z)):Math.PI;
      const taper=Math.max(0,Math.min(1,(notched-.042)/.053));
      const rim=.748+.252*taper*taper*(3-2*taper);
      const r=(.008+.992*row/rings)*rim,edge=3+(h-sh-3)*((z+1)/2)**.80;
      verts.push(x*r*(w/2-skin*.47),sh+edge*r**2.5-skin*.58,(z*r*.5-.07*(1-r))*d);
      uv.push(i/slices,row/rings);
      const at=skin*layerSize+row*(slices+1)+i;
      if(i<slices&&row<rings){
        const q=at+slices+1;
        if(skin===0)faces.push(at,at+1,q,at+1,q+1,q);
        else faces.push(at,q,at+1,at+1,q,q+1);
      }
      if(!skin&&row===rings&&i<slices)faces.push(at,at+layerSize,at+1,at+1,at+layerSize,at+layerSize+1);
    }
    const shell=new THREE.BufferGeometry();shell.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
    shell.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));shell.setIndex(faces);shell.computeVertexNormals();add(shell,tone,0,0,0);
    for(const side of [-1,1])for(const end of [-1,1]){
      post(frame,side*w*.338,.55,end*d*.411,side*w*.255,sh+.58,end*d*.239,.67,.82,true);
      disc('#525851',side*w*.338,.35,end*d*.411,.72,.7);
    }
  } else if(form==='wrap-back') {
    for(const side of [-1,1]) {
      sideRail(side*w*.404,1,-d*.40,sh-1,-d*.31,3.8,4.0);
      sideRail(side*w*.397,1,d*.38,h-9.2,d*.267,3.8,4.6);
      sideRail(side*w*.415,sh-3,-d*.24,sh+16,-d*.14,3.2,3.6);
      sideRail(side*w*.40,sh-6,-d*.32,sh-6,d*.32,3.6,4.1);
    }
    box(tone,0,sh-3.1,-.8,w*.89,6.6,d*.84,3.0,.047);
    const path=new THREE.CatmullRomCurve3([
      [-w*.421,sh+14,-d*.24],[-w*.445,sh+18,d*.005],[-w*.427,sh+24,d*.197],
      [-w*.315,h-7,d*.354],[0,h-6.1,d*.388],[w*.315,h-7,d*.354],[w*.427,sh+24,d*.197],
      [w*.445,sh+18,d*.005],[w*.421,sh+14,-d*.24]
    ].map(p=>new THREE.Vector3(...p)));
    const vert=[],uv=[],tri=[],steps=44,around=14;
    for(let i=0;i<=steps;i++){
      const progress=i/steps,pt=path.getPointAt(progress),t=path.getTangentAt(progress);
      const n=new THREE.Vector3(-t.z,0,t.x).normalize();
      const b=new THREE.Vector3().crossVectors(n,t).normalize();
      const end=Math.min(1,Math.min(i,steps-i)/2.3),taper=.20+.80*Math.sin(end*Math.PI/2);
      const thick=5.75-1.6*(Math.abs(progress-.5)*2)**1.4;
      for(let j=0;j<=around;j++){
        const a=2*Math.PI*j/around;
        const v=pt.clone().addScaledVector(n,Math.cos(a)*3.25*taper).addScaledVector(b,Math.sin(a)*thick*taper);
        vert.push(v.x,v.y,v.z);uv.push(progress,j/around);
        if(i<steps&&j<around){const k=i*(around+1)+j;tri.push(k,k+around+1,k+1,k+1,k+around+1,k+around+2);}
      }
    }
    const back=new THREE.BufferGeometry();
    back.setAttribute('position',new THREE.Float32BufferAttribute(vert,3));back.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    back.setIndex(tri);back.computeVertexNormals();add(back,tone,0,0,0);
    for(const side of [-1,1])post('#91836f',side*(w*.416+1.6),sh+6,-d*.187,side*(w*.416+1.95),sh+6,-d*.187,.39,.39,true);
  } else if(form==='tall-tilt') {
    const a=20*Math.PI/180,backH=(h-sh+8)/Math.cos(a),yc=(h+sh-8)/2,zc=d*.26;
    box(tone,0,sh-5,-d*.105,w*.814,10,d*.652,4.1,.09);
    box(tone,0,yc,zc,w*.806,backH,9.3,4.5,a);
    for(const side of [-1,1]){
      const x=side*w*.453;
      sideRail(x,1,-d*.401,sh+13,-d*.236,4.1,4.45);
      sideRail(x,1,d*.413,sh+12,-d*.155,4.3,4.4);
      sideRail(x,sh-7,-d*.28,sh+23,d*.248,3.7,3.6);
      sideRail(x,sh+14,-d*.282,sh+18,d*.286,5.5,2.7);
      const y=h-21,z=backZ(y,yc,zc,9.3,a);
      ellipsoid('#ab9c8b',side*w*.174,y,z-.19,.76,.76,.36);
    }
  } else if(form==='smart-cradle') {
    const bottom=sh-7;
    box(tone,0,sh-5,-d*.120,w*.936,10.2,d*.646,4.75,.12);
    box(tone,0,(h+sh+3)/2,d*.282,w*.92,h-sh+4,10.4,4.8,.33);
    for(const side of [-1,1]) {
      const x=side*w*.397;
      sideRail(x,1,-d*.401,bottom,-d*.219,3.5,5.2);
      sideRail(x,1,d*.41,sh-8,-d*.208,3.5,5.3);
      sideRail(x,sh-8,-d*.219,sh-11,d*.142,3.5,5.5);
      sideRail(x,sh-10,d*.139,h-11,d*.328,3.5,5.8);
    }
  } else if(form==='buttoned-vinyl'||form==='favour-square') {
    const quilt=form==='buttoned-vinyl', tilt=quilt?.135:.065, thick=quilt?12:11;
    const cy=(h+sh-4)/2,cz=d*.339, bh=(h-sh+4)/Math.cos(tilt);
    box(frame,0,(sh-8)/2,2.1,w*.946,sh-8,d*.884,quilt?3.5:2.1);
    box(tone,0,sh-5.7,-d*.081,w,11.4,d*.809,quilt?5:3.3,.018);
    box(tone,0,cy,cz,w*.984,bh,thick,quilt?5:2.8,tilt);
    if(quilt){
      const stitch='#bbbfba',bottom=sh+2,top=h-4;
      const toZ=y=>backZ(y,cy,cz,thick,tilt)-.09;
      for(let i=1;i<=5;i++){
        const x=(i/6-.5)*w*.973;
        post(stitch,x,bottom,toZ(bottom),x,top,toZ(top),.22);
      }
      for(let j=1;j<=2;j++){
        const y=bottom+(top-bottom)*j/3,z=toZ(y);
        post(stitch,-w*.461,y,z,w*.461,y,z,.22);
        for(let i=1;i<=5;i++)ellipsoid('#b6bab4',(i/6-.5)*w*.973,y,z-.17,.79,.79,.42);
      }
    }
  } else {
    const hippo=form==='hippo-box', mix=form==='piped-box';
    const footH=hippo?10:mix?9:13,seatH=hippo?7:mix?12:8;
    feet(footH,hippo||mix);
    const baseTop=sh-seatH-.52;
    box(tone,0,(baseTop+footH)/2,d*.016,w*(mix?.945:.98),baseTop-footH,d*(mix?.829:.936),1.5);
    const seatZ=hippo?-.4:mix?-d*.095:-d*.087,seatD=d*(hippo?.97:mix?.807:.813);
    box(tone,0,sh-seatH/2,seatZ,w,seatH,seatD,mix?4.6:hippo?2.1:3.2);
    const below=hippo?sh+8:sh-3,cy=(h+below)/2,tilt=hippo?.048:mix?.128:.108;
    const thick=hippo?6.6:mix?12:12.3,cz=hippo?d*.414:d*.348;
    if(hippo)for(const x of [-w*.382,0,w*.382])post(frame,x,sh-1,d*.391,x,below+2,d*.411,1.12,1.12,true);
    box(tone,0,cy,cz,w*(mix?.985:.996),(h-below)/Math.cos(tilt),thick,mix?4.2:hippo?1.9:3.5,tilt);
    if(mix){
      const cord='#d3c7b1';
      welt(w*.961,seatH*.77,sh-seatH/2,seatZ-seatD/2+.24,cord);
      welt(w*.949,h-below-3.9,cy,backZ(cy,cy,cz,thick,tilt)+.19,cord,tilt);
    }
  }
}
