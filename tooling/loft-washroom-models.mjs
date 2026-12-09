import * as THREE from 'three';

/** Preserve the published tiled door cut-out and grid while matching the owner's terracotta finish. */
export function warmTileModel(source) {
  const size=source.readUInt32LE(12),doc=JSON.parse(source.subarray(20,20+size));
  for(const material of doc.materials){
    const c=material.pbrMetallicRoughness.baseColorFactor;
    c[0]*=.86;c[1]*=.54;c[2]*=.31;
    material.pbrMetallicRoughness.roughnessFactor=.67;
  }
  const bytes=Buffer.from(JSON.stringify(doc)),padding=Buffer.alloc((4-bytes.length%4)%4,32);
  const originalBinary=source.subarray(20+size),json=Buffer.concat([bytes,padding]),out=Buffer.concat([source.subarray(0,20),json,originalBinary]);
  out.writeUInt32LE(out.length,8);out.writeUInt32LE(json.length,12);return out;
}

/** One suspended, oak-fronted door. The exposed vertical element below it is the drain. */
export function bathVanity(piece,{add,box,post,disc}) {
  const {width:w,depth:d,tone,frame}=piece,top=84,front=d/2;
  const bottom=piece.id==='existing-vanity-photo'?14:30;
  const extra=30-bottom;
  const light='#e1ddd2',white='#f3f0e5',metal='#969c99',pipeX=-w*.3;
  post('#6e675c',pipeX,.4,-d*.24,pipeX,2.1,-d*.24,2.75,2.55);
  post('#dedacb',pipeX,1.9,-d*.24,pipeX,bottom+1.7,-d*.24,2.08,2.15);
  for(const side of [-1,1])box(light,side*(w*.464-.7),53.2-extra/2,-.8,1.4,46.6+extra,d-4.1,.22);
  box(frame,0,bottom+.5,-1,w*.922,1.6,d-4.4,.22);
  box(frame,0,76.4,-1,w*.922,1.6,d-4.4,.2);
  box(frame,0,53.4-extra/2,-d*.439,w*.91,45.6+extra,1.1,.2);
  box(tone,0,53.6-extra/2,front-2.85,w*.883,45.6+extra,1.8,.29);
  for(const end of [-1,1])post(metal,end*14.5,73.4,front-1.95,end*14.5,73.4,front-.22,.48,.48,true);
  box('#bfc0b6',0,73.41,front-.23,32,.90,1.0,.22,0,true);

  // Equal-length rounded-rectangle rings form the rim, bowl, and slope to the drain.
  const sections=[
    [w/2-1.3,d/2-1.25,1.9,0,77.4],[w/2-.28,d/2-.32,2.1,0,78.0],[w/2,d/2,2.2,0,82.6],
    [w/2-.32,d/2-.35,2.15,0,top],[w*.427,d*.326,2.7,1.15,top],
    [w*.413,d*.31,2.6,1.15,82.9],[w*.352,d*.249,3.8,1.05,78.0],
    [w*.22,d*.132,2.2,.30,75.2],[1.54,1.52,1.48,-.5,73.9]
  ];
  const verts=[],uv=[],indices=[],n=28;
  for(const [j,[hw,hd,r,cz,y]] of sections.entries()){
    for(let i=0;i<n;i++){
      const side=Math.floor(i/7),t=(i%7)/6,sgx=side===0||side===3?1:-1,sgz=side<2?1:-1;
      const a=(side+t)*Math.PI/2;
      const x=sgx*(hw-r)+r*Math.cos(a),z=cz+sgz*(hd-r)+r*Math.sin(a);
      verts.push(x,y,z);uv.push(x/w+.5,z/d+.5);
      if(j<sections.length-1){const next=(i+1)%n,k=j*n;indices.push(k+i,k+i+n,k+next,k+next,k+i+n,k+next+n);}
    }
  }
  const basin=new THREE.BufferGeometry();basin.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));basin.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));basin.setIndex(indices);basin.computeVertexNormals();add(basin,white,0,0,0);
  disc('#7d7e72',0,73.9,-.5,1.43,.30,true);disc('#43453c',0,74.06,-.5,.63,.1);
  post('#66675d',0,81.7,-d*.275,0,81.7,-d*.261,.68,.68);
  const tapZ=-d*.377;
  disc('#bcc0b9',0,84.22,tapZ,2.15,.50,true);
  post(metal,0,84.4,tapZ,0,92.9,tapZ,1.70,1.38,true);
  box('#a2a7a4',0,91.4,tapZ+3.0,2.58,2.0,7.5,.36,.065,true);
  post('#777d78',0,90.34,tapZ+6.05,0,89.95,tapZ+6.20,.95,.94,true);
  box(metal,0,94.0,tapZ+.25,2.9,1.4,3.6,.38,0,true);
  box('#adb2ab',0,94.51,tapZ+2.42,2.14,.77,5.1,.28,.085,true);
}

export function vanityFeed({add}) {
  for(const dy of [0,5]){
    const path=new THREE.CatmullRomCurve3([
      [-27,13+dy,.5],[-18,9+dy,1.4],[-8,4.0+dy,2.1],[4,2.0+dy,2.5],[16,5.5+dy,1.5],[27,12+dy,0]
    ].map(p=>new THREE.Vector3(...p)));
    add(new THREE.TubeGeometry(path,34,.48,8,false),'#858883',0,0,0,[0,0,0],true);
  }
}

/** Geometry in centimetres, with independent service panels facing the room. */
export function washroomPiece(p,{add,box,post}) {
  const {width:w,depth:d,height:h,tone:c,frame:f,form}=p;
  const front=-d/2;
  if(form==='bath-capsule'){
    const radius=w/2, shape=new THREE.Shape();
    shape.moveTo(radius,radius);
    shape.lineTo(radius,h-radius);
    shape.absarc(0,h-radius,radius,0,Math.PI,false);
    shape.lineTo(-radius,radius);
    shape.absarc(0,radius,radius,Math.PI,2*Math.PI,false);
    const edge=new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:false,curveSegments:20});
    add(edge,f,0,0,front);
    add(new THREE.ShapeGeometry(shape,20),c,0,h,front-.05,[Math.PI,0,0],true);
    return;
  }
  if(form==='bath-side-door'||form==='bath-mirror-door'){
    const mirrored=form==='bath-mirror-door';
    box(f,0,h/2,.8,w-1,h-1,d-1.6,.3);
    box(c,0,h/2,front+.7,w,h,1.4,mirrored?2:.3,0,mirrored);
    if(!mirrored)post('#bcbcb1',-w*.38,5,front+.2,-w*.38,5,front-1.3,1,.95,true);
    return;
  }
  if(form==='bath-beech'){
    box(c,0,1.1,0,w,2.2,d,.35);
    box(c,0,h/2,d/2-.6,w,h,1.2,.25);
    box(f,0,1.9,front+.55,w,3.8,1.1,.3);
    return;
  }
  if(form==='bath-tile'){
    // Clip the last tiles at the walls. The dots are batched into one mesh.
    box(f,0,.03,0,w,.06,d);
    for(let x=0;x<w;x+=30)for(let z=0;z<d;z+=30){
      const tw=Math.min(30,w-x),td=Math.min(30,d-z);
      box(c,x+(tw-w)/2,h/2,z+(td-d)/2,tw-.18,h-.04,td-.18);
    }
    const vertices=[],dark=p.id==='bath-gunnar';
    let seed=341;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    for(let n=0;n<2300;n++){
      const tx=random()*w,tz=random()*d;
      if(tx%30<.4||tz%30<.4)continue;
      const x=tx-w/2,z=tz-d/2,r=.035+random()*(dark?.18:.10);
      vertices.push(x-r,h,z+r,x+r,h,z+r,x+r*.23,h,z-r);
    }
    const dots=new THREE.BufferGeometry();dots.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    dots.computeVertexNormals();add(dots,dark?'#9a9488':'#af9f89',0,0,0);
    return;
  }
  // Both screens have a fully open underside. The controls and inlet remain reachable.
  for(const s of [-1,1])box(f,s*(w-1.2)/2,h/2,0,1.2,h,d,.3);
  if(form==='bath-louvers'){
    const leaf=w/2;
    for(const s of [-1,1]){
      const mid=s*leaf/2;
      for(const edge of [-1,1]){
        box(f,mid+edge*(leaf-2.8)/2,h/2,front+1,2.5,h,2,.25);
        box(f,mid,h/2+edge*(h-5)/2,front+1,leaf-.25,5,2,.25);
      }
      for(let y=6;y<h-5;y+=3.2)box(c,mid,y,front+1.6,leaf-4.9,2.95,1.4,.15,-.34);
    }
    post('#9d9787',1.8,h*.5,front+.3,1.8,h*.5,front-.8,.9,.9,true);
  }else{
    box(c,0,h/2,front+.65,w-.4,h-.5,1.3,.3);
    // At room scale these dark marks depict the staggered perforation without thousands of separate meshes.
    const marks=[];
    for(let row=0;row<(h-6)/.87;row++)for(let col=0;col<(w-7);col++){
      const x=3.5-w/2+col+(row%2)*.5,y=3+row*.87,r=.18,z=front-.025;
      marks.push(x-r,y-r,z,x,y+r,z,x+r,y-r,z);
    }
    const mesh=new THREE.BufferGeometry();mesh.setAttribute('position',new THREE.Float32BufferAttribute(marks,3));
    mesh.computeVertexNormals();add(mesh,'#8e624e',0,0,0);
    for(const x of [-w/2+2,w/2-2])for(const y of [2,h-2])post(f,x,y,front+.15,x,y,front-.35,.65,.65,true);
  }
}
