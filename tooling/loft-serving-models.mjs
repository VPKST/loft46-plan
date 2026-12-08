import * as THREE from 'three';

function roundedPath(path,x,y,w,h,r) {
  path.moveTo(x+r,y);path.lineTo(x+w-r,y);path.quadraticCurveTo(x+w,y,x+w,y+r);
  path.lineTo(x+w,y+h-r);path.quadraticCurveTo(x+w,y+h,x+w-r,y+h);
  path.lineTo(x+r,y+h);path.quadraticCurveTo(x,y+h,x,y+h-r);
  path.lineTo(x,y+r);path.quadraticCurveTo(x,y,x+r,y);
  path.closePath();
  return path;
}

export function servingBoard(piece,{add}) {
  const {width:w,depth:d,height:h,tone}=piece;
  const outline=roundedPath(new THREE.Shape(),-w/2,-d/2,w,d,.85);
  outline.holes.push(roundedPath(new THREE.Path(),-w/2+2.25,-4.2,2.2,8.4,.99));
  const slab=new THREE.ExtrudeGeometry(outline,{depth:h-.10,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2,curveSegments:8});
  const positions=slab.attributes.position,uv=slab.attributes.uv;
  for(let i=0;i<positions.count;i++)uv.setXY(i,positions.getX(i)/w+.5,positions.getY(i)/d+.5);
  slab.rotateX(-Math.PI/2);add(slab,tone,0,.05,0);
}

export function waterJug(piece,{add,lathe,disc}) {
  const {tone,frame:f,height:h,depth:d}=piece,r=d*.48,cx=1.0;
  lathe(tone,[[0,.15],[r*.78,.15],[r*.83,.45],[r*.9,h*.31],[r,h*.82],[r*.99,h*.94],
    [r*.965,h*.94],[r*.955,h*.82],[r*.85,h*.30],[r*.79,.64],[0,.64]],cx,0,0,false,32);
  const lip=new THREE.Shape();
  lip.moveTo(0,0);lip.lineTo(1.7,-.85);lip.lineTo(0,-1.15);lip.closePath();
  const spout=new THREE.ExtrudeGeometry(lip,{depth:2.1,bevelEnabled:false});
  add(spout,tone,cx+r-.44,h*.93,-1.05);
  const handle=new THREE.CatmullRomCurve3([
    [cx-r*.89,h*.87,.2],[cx-r-2.3,h*.82,0],[cx-r-3.6,h*.64,0],
    [cx-r-3.6,h*.49,0],[cx-r-3.2,h*.45,0],[cx-r-3.0,h*.48,0]
  ].map(p=>new THREE.Vector3(...p)));
  add(new THREE.TubeGeometry(handle,28,.68,9,false),tone,0,0,0);
  lathe(f,[[0,h*.905],[r*.91,h*.905],[r*.97,h*.928],[r*.96,h*.97],[r*.85,h*.986],
    [r*.65,h*.986],[r*.55,h*.979],[0,h*.979]],cx,0,0);
  disc('#c5a254',cx,h*.989,0,r*.48,h*.012);
  for(const z of [-1,1]) {
    const rim=new THREE.TorusGeometry(z>0?r*.94:r*.8,.065,6,40);
    rim.rotateX(Math.PI/2);add(rim,'#afbaad',cx,z>0?h*.90:.33,0);
  }
}

export function napkinHolder(piece,{add,box}) {
  const {width:w,depth:d,height:h,tone}=piece;
  box(tone,0,.44,0,w,.88,d,.24);
  const shape=new THREE.Shape(),half=w*.46;
  if(piece.form==='diamond-holder') {
    shape.moveTo(-half,h*.52);shape.lineTo(-half*.42,h*.94);
    shape.lineTo(half*.26,h);shape.lineTo(half,h*.70);
    shape.lineTo(half*.13,.82);shape.lineTo(-half*.10,.82);
  } else {
    shape.moveTo(-half,.84);shape.lineTo(-half,h);shape.lineTo(-w*.22,h);
    shape.bezierCurveTo(-w*.12,h*.96,-w*.16,h*.69,0,h*.69);
    shape.bezierCurveTo(w*.16,h*.69,w*.12,h*.96,w*.22,h);
    shape.lineTo(half,h);shape.lineTo(half,.84);
  }
  shape.closePath();
  for(const z of [-(d/2-.47),d/2-.90]){
    const face=new THREE.ExtrudeGeometry(shape,{depth:.42,bevelEnabled:true,bevelSize:.08,bevelThickness:.08,bevelSegments:1,curveSegments:9});
    const v=face.attributes.position,uv=face.attributes.uv;
    for(let i=0;i<v.count;i++)uv.setXY(i,v.getX(i)/w+.5,v.getY(i)/h);
    add(face,tone,0,0,z);
  }
}
