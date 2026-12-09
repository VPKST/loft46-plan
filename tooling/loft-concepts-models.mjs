/** Rebuild the self-contained furniture assets with Node 24 from the repository root. */
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { kitchenCounter } from '../src/lib/loft/concepts/roomFixtures.ts';
import { pieces } from '../src/lib/loft/concepts/pieces.ts';
import { embedFinishes, finishFor } from './loft-materials.mjs';
import { servingBoard, waterJug, napkinHolder } from './loft-serving-models.mjs';
import { crownMural, hallFinish } from './loft-hall-finishes.mjs';
import { loungeModel } from './loft-lounge-models.mjs';
import { bathVanity, vanityFeed, warmTileModel, washroomPiece } from './loft-washroom-models.mjs';

globalThis.FileReader ??= class {readAsArrayBuffer(blob){blob.arrayBuffer().then(buffer=>{this.result=buffer;this.onloadend?.();});}};
const out='static/loft/concepts/models';await mkdir(out,{recursive:true});
const wood='#b39a73', dark='#343830';
const defs=[];
const original=JSON.parse(await readFile('static/loft/loft46.openplan.json','utf8'));
const tiledSources={'existing-clay-end':'wc-end-tile.glb','existing-clay-side':'wc-side-tile.glb','existing-clay-door':'wc-door-tile.glb'};
for(const p of pieces) {
  const {width:w,depth:d,height:h,tone:c,frame:f=wood,kind,form}=p;
  const mats=new Map(), buckets=new Map();
  function add(geo,col,x,y,z,rot=[0,0,0],metal=false) {
    const key=col+metal;
    if(!mats.has(key)){
      const finish=finishFor(p,col,metal), material=new THREE.MeshStandardMaterial({
        color:col,roughness:metal?.32:finish==='woven'?.91:finish==='wood'?.62:.7,metalness:metal?.6:0
      });
      if(finish)material.name=finish;
      mats.set(key,material);
    }
    const m=mats.get(key);
    const mat=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),new THREE.Vector3(1,1,1));
    geo.applyMatrix4(mat);
    if(geo.index)geo=geo.toNonIndexed();
    const arr=buckets.get(m)??[];arr.push(geo);buckets.set(m,arr);
  }
  function box(col,x,y,z,W,H,D,r=0,rx=0,metal=false){
    if(W<=0||H<=0||D<=0)return;
    const geo=r?new RoundedBoxGeometry(W,H,D,1,Math.min(r,W*.45,H*.45,D*.45)):new THREE.BoxGeometry(W,H,D);
    add(geo,col,x,y,z,[rx,0,0],metal);
  }
  function post(col,x1,y1,z1,x2,y2,z2,a=1,b=a,metal=false){
    const from=new THREE.Vector3(x1,y1,z1),to=new THREE.Vector3(x2,y2,z2),delta=to.clone().sub(from);
    const g=new THREE.CylinderGeometry(b,a,delta.length(),12),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());g.applyQuaternion(q);
    add(g,col,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,[0,0,0],metal);
  }
  function legs(col,bottom,top,rx=.4,rz=.38,r=1.6){
    for(const a of [-1,1]) for(const b of [-1,1]) post(col,a*w*rx,bottom,b*d*rz,a*w*(rx-.035),top,b*d*(rz-.03),r*.78,r);
  }
  function metalShoeRack(){
    const tall=form==='five-tier', endX=w/2-.8, endZ=d/2-.85;
    const steel='#a6aaa9',dark='#343738';
    const levels=tall?[3.5,17.6,31.7,45.8,59.9]:[2.2,h-1.6];
    for(const side of [-1,1]){
      const x=side*endX;
      for(const front of [-1,1]){
        const z=front*endZ;
        post(tall?dark:steel,x,.8,z,x,tall?h-2:h-.7,z,.72,.72,!tall);
        disc(dark,x,.6,z,.82,1.2);
      }
      if(tall){
        post(dark,x,h-1,-endZ+1.1,x,h-1,endZ-1.1,.78);
        for(const sign of [-1,1])post(dark,x,h-2.2,sign*endZ,x,h-1,sign*(endZ-1.1),.78);
      }
      for(const y of levels)box(dark,x,y,0,1.65,1.95,d,.55);
    }
    for(const y of levels){
      for(const fraction of [-.42,-.14,.14,.42]){
        post(steel,-endX,y,fraction*d,endX,y,fraction*d,.48,.48,true);
      }
    }
  }

  function disc(col,x,y,z,r,thick,metal=false){add(new THREE.CylinderGeometry(r,r,thick,32),col,x,y,z,[0,0,0],metal);}
  function shade(x,y,z,top,bottom,H,col){const g=new THREE.CylinderGeometry(top,bottom,H,32,1,true);add(g,col,x,y,z);disc('#fff1cf',x,y-H/2+.24,z,bottom*.88,.45);}
  function boards(){
    const t=form==='trestle'?2.5:form==='oak-apron'?1.6:2, split=form==='extend'||p.lengthOpen;
    if(split){for(const sign of [-1,1])box(c,sign*w/4,h-t/2,0,w/2-.15,t,d,.65);}
    else box(c,0,h-t/2,0,w,t,d,.65);
    const rail='#524a3e';
    if(form==='oak-apron'){
      for(const x of [-1,1])for(const z of [-1,1])box(f,x*(w/2-4),(h-t)/2,z*(d/2-4),6,h-t,6,.16);
      for(const z of [-1,1])box(f,0,h-t-4,z*(d/2-4),w-10,8,1.6,.15);
      for(const x of [-1,1])box(f,x*(w/2-4),h-t-4,0,1.6,8,d-10,.15);
    }else if(form==='square-steel'){
      for(const x of [-1,1])for(const z of [-1,1])box(f,x*(w/2-3),h/2-1,z*(d/2-3),2.5,h-2,2.5,.18);
      for(const z of [-1,1])box(f,0,h-4,z*(d/2-3),w-6,3,2.5,.18);
      for(const x of [-1,1])box(f,x*(w/2-3),h-4,0,2.5,3,d-6,.18);
    }else if(form==='trestle'){
      for(const s of [-1,1]){
        for(const z of [-1,1])post(f,s*w*.397,1,z*d*.37,s*w*.348,h-t-1,z*d*.34,1.25,1.35,true);
        post(f,s*w*.39,13,-d*.37,s*w*.39,13,d*.37,1.0,1.0,true);
        for(const z of [-1,1])post(rail,s*w*.36,h*.51,z*d*.34,s*w*.18,h-t,z*d*.31,.63,.63,true);
      }
    } else if(form==='book'){
      box(f,0,(h-t)/2,0,16,h-t,d*.8,.5);
      for(const s of [-1,1])box(f,s*w*.35,(h-t)/2,0,3.8,h-t,d*.71,.4);
    } else {legs(f,0,h-t,.43,.42,2.4);for(const s of [-1,1])box(f,0,h-t-3,s*d*.37,w*.82,6,2.5,.4);}
  }
  function seat(){
    const sh=p.seatHeight??45, upholstery=form!=='wood'&&form!=='folding';
    if(form==='sled'){for(const k of [-1,1]){post(f,k*w*.39,2,-d*.38,k*w*.39,2,d*.4,1.2,1.2,true);post(f,k*w*.39,2,-d*.38,k*w*.39,sh-1,-d*.31,1.2,1.2,true);post(f,k*w*.39,2,d*.4,k*w*.39,sh-1,d*.33,1.2,1.2,true);}}
    else legs(f,0,sh-2,.425,.43,upholstery?1.9:1.55);
    box(c,0,sh-2.8,-d*.045,w*.96,5.6,d*.84,2.4);
    const start=sh+10, bh=h-start-1;
    for(const k of [-1,1]) post(f,k*w*.37,sh-4,d*.28,k*w*.34,start+2,d*.35,1.22,1.05);
    if(form==='spindle'){
      box(f,0,h-2,d*.416,w*.91,4,4,1.3,-.08);
      for(let j=-2;j<=2;j++)post(f,j*w*.15,sh+1,d*.29,j*w*.155,h-3,d*.40,.85,.85);
    } else box(c,0,h-bh/2-1.0,d*.37,w*.93,bh,upholstery?5.0:2.6,upholstery?2.45:1,-.12);
    if(form==='arms'||kind==='armchair'){for(const k of [-1,1]){post(f,k*w*.465,sh-3,-d*.18,k*w*.465,sh+17,-d*.16,1.4);box(f,k*w*.462,sh+17.5,0,w*.06,3,d*.58,1.3);}}
  }
  function lathe(col,profile,x=0,y=0,z=0,metal=false,segments=40) {
    add(new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),segments),col,x,y,z,[0,0,0],metal);
  }
  function ellipsoid(col,x,y,z,rx,ry,rz,tilt=0,metal=false) {
    const geometry=new THREE.SphereGeometry(1,20,12);geometry.scale(rx,ry,rz);add(geometry,col,x,y,z,[0,0,tilt],metal);
  }
  function crockery(){
    const profile=[[0,.22],[7,.22],[8.1,.42],[10.5,1.05],[12,1.75],[12.0,1.99],[11.68,2.1],[9.6,1.13],[7.3,.57],[0,.54]];
    const g=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),80);
    if(form==='scallop'){
      const v=g.attributes.position;
      for(let i=0;i<v.count;i++){
        const x=v.getX(i),z=v.getZ(i),rad=Math.hypot(x,z);
        const scale=1+Math.max(0,rad-9)*.0042*Math.cos(Math.atan2(z,x)*16);
        v.setXYZ(i,x*scale,v.getY(i),z*scale);
      }
      g.computeVertexNormals();
    }
    if(form==='porcelain')g.scale(20/24,1,20/24);
    add(g,c,-1.7,0,0);
    // Head of cutlery points towards the centre of the table (away from the guest).
    const steel='#a8aaa4';
    box(steel,-16,.32,1.3,1,.50,12,.24);
    box(steel,-16,.34,-6.2,2,.48,3,.18);
    for(let i=0;i<4;i++)box(steel,-16+(i-1.5)*.49,.38,-8.4,.23,.36,3,.105);
    box(steel,13.3,.4,4.0,1.0,.62,10,.29);
    box(steel,13.55,.37,-4.8,1.48,.46,9.3,.21);
    box(steel,16.3,.36,2.1,.9,.51,14,.22);
    ellipsoid(steel,16.3,.56,-6.6,1.55,.42,2.65,0,true);
  }
  function microwave(){
    const front=-d*.495, darkGlass='#333d36';
    box(c,0,h*.53,.45,w,h*.93,d*.95,form?.includes('retro')?2.8:1.55);
    for(const k of [-1,1]) for(const j of [-1,1])box('#494b40',k*w*.36,.8,j*d*.33,3,1.6,3,.45);
    box(f,-w*.086,h*.53,front,w*.77,h*.80,1.9,1.8);
    box(darkGlass,-w*.103,h*.535,front-1.0,w*.65,h*.607,.85,1.45);
    box('#48544b',-w*.108,h*.545,front-1.49,w*.56,h*.47,.22,.1);
    const handleX=w*.226;post('#bebdad',handleX,h*.31,front-1.2,handleX,h*.32,front-3.1,.50);
    post('#bebdad',handleX,h*.73,front-1.2,handleX,h*.70,front-3.1,.50);
    post('#c9c8b7',handleX,h*.31,front-3.1,handleX,h*.70,front-3.1,.71,.71,true);
    const digital = form === 'digital-retro';
    if (digital) {
      box('#333c32',w*.394,h*.78,front-1.08,w*.13,h*.11,.45,.6);
      for(let j=0;j<3;j++)for(const side of [-1,1])box('#bfbfaf',w*(.394+side*.033),h*(.43+j*.084),front-1.12,w*.054,1.1,.57,.40);
    }
    for(const sy of digital ? [.25] : [.38,.67]){
      const x=w*.394;post('#666b5c',x,h*sy,front,x,h*sy,front-1.25,2.35,2.25,true);
      post(c,x,h*sy,front-1.2,x,h*sy,front-1.62,1.70,1.70);
      box('#72796c',x+.19,h*sy+.72,front-1.66,.25,1.3,.16,.07);
    }
    for(let q=0;q<7;q++)box('#7d8776',w*.496,h*.66,(q-3)*d*.068,.12,h*.18,.32,.05);
  }
  function kettle(){
    const r=Math.min(w*.32,d*.485), bh=h*.86;
    if(form==='qcooker'){
      const steel='#b9b9a7';
      lathe(c,[[0,0],[r*.83,0],[r*.99,1.3],[r,h*.28],[r*.98,h*.55],[r*.84,h*.69],[r*.78,h*.74],[0,h*.74]]);
      lathe(steel,[[0,h*.71],[r*.80,h*.71],[r*.80,h*.91],[0,h*.91]]);
      lathe(c,[[0,h*.90],[r*.72,h*.90],[r*.70,h*.95],[0,h*.96]]);
      ellipsoid(steel,0,h*.98,0,r*.17,h*.025,r*.17);
      const spout=new THREE.CylinderGeometry(r*.30,r*.20,h*.20,20);
      spout.scale(1,1,.7);add(spout,steel,-r*.80,h*.80,0,[0,0,.62],true);
      bentTube(c,[[r*.70,h*.86,0],[r*1.35,h*.82,0],[r*1.60,h*.57,0],[r*1.52,h*.34,0],[r*.95,h*.30,0]],1.15);
      const display=new THREE.CylinderGeometry(1.7,1.7,.3,32);display.rotateX(Math.PI/2);
      add(display,'#363e34',0,h*.24,r+.02);
      for(const side of [-1,1])box(steel,side*3,h*.24,r*.92,.8,.9,.18,.22);
      return;
    }
    lathe(f,[[0,0],[r*.89,0],[r,.8],[r,2.15],[r*.86,2.45],[0,2.45]]);
    const body=form==='glass'?'#aec4b1':c;
    lathe(body,[[0,2.05],[r*.84,2.1],[r*.98,3.8],[r,bh*.45],[r*.86,bh*.75],[r*.68,bh],[0,bh]]);
    lathe(form==='steel'?'#789861':c,[[0,bh-.55],[r*.77,bh-.55],[r*.76,bh+.85],[r*.36,bh+1.6],[0,bh+1.65]]);
    ellipsoid(f,0,bh+2.2,0,r*.19,1.0,r*.19);
    const spout=new THREE.CylinderGeometry(r*.39,r*.46,h*.28,24);spout.scale(1,1,.77);add(spout,body,-r*.91,h*.66,0,[0,0,.70]);
    const pipe=new THREE.CatmullRomCurve3([
      new THREE.Vector3(r*.65,h*.75,0),new THREE.Vector3(r*1.41,h*.75,0),new THREE.Vector3(r*1.64,h*.54,0),new THREE.Vector3(r*1.42,h*.34,0),new THREE.Vector3(r*.9,h*.31,0)]);
    add(new THREE.TubeGeometry(pipe,22,r*.135,9,false),f,0,0,0);
  }
  function blind(){
    post(f,-w/2,h-2,0,w/2,h-2,0,1.9);
    const stripes=form==='zebra',n=stripes?18:1;
    for(let i=0;i<n;i++){
      const high=(h-4)/n;
      box(c,0,high*(i+.5),-.7,w-.7,high*(stripes?.58:1),.2,.06);
      if(stripes)box('#d9d4c2',0,high*(i+.79),.13,w-.8,high*.42,.10);
    }
    box(f,0,.4,-.7,w,.8,.65,.3);
  }

  function mug(){
    const r=d*.5;
    lathe(c,[[0,.15],[r*.71,.15],[r*.78,.5],[r*.99,h*.88],[r,h*.97],[r*.94,h],[r*.89,h*.97],[r*.73,1.3],[0,1.3]],-1.0,0,0);
    const curve=new THREE.CatmullRomCurve3([new THREE.Vector3(r*.61,h*.78,0),new THREE.Vector3(r*1.35,h*.78,0),new THREE.Vector3(r*1.5,h*.54,0),new THREE.Vector3(r*1.17,h*.35,0),new THREE.Vector3(r*.55,h*.29,0)]);
    add(new THREE.TubeGeometry(curve,22,.55,10,false),c,0,0,0);
  }
  function plant(){
    const rh=h*(form==='wood'?.38:.40),r=w*.35;
    if(form==='wood')box(f,0,rh/2,0,w*.71,rh,d*.71,.7);
    else lathe(f,[[0,.1],[r*.77,.1],[r*.81,.45],[r,rh-.5],[r,rh],[r*.87,rh],[r*.85,rh-1]]);
    disc('#594d3b',0,rh-.35,0,r*.85,.35);
    if(form==='spider'){
      const colors=[c,'#7c934e','#8b9b59','#66834a'];
      for(let i=0;i<32;i++){
        const tier=i%4,a=i*2.39996,reach=w*(.32+.045*tier),rise=h*(.38+.08*((i*3)%5));
        const vertices=[],uv=[],triangles=[];
        for(let seg=0;seg<=14;seg++){
          const t=seg/14,length=reach*Math.pow(t,1.22),side=(.11+.42*Math.sin(t*Math.PI))*(1-t*t);
          const y=rh+rise*(1.9*t-1.42*t*t);
          for(const k of [-1,0,1]){
            vertices.push(Math.cos(a)*length-Math.sin(a)*k*side,y-(k===0?0:.18),Math.sin(a)*length+Math.cos(a)*k*side);uv.push((k+1)/2,t);
          }
          if(seg<14)for(let k=0;k<2;k++){const v=seg*3+k;triangles.push(v,v+1,v+4,v,v+4,v+3);}
        }
        const blade=new THREE.BufferGeometry();blade.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
        blade.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));blade.setIndex(triangles);blade.computeVertexNormals();
        const color=colors[i%4];add(blade,color,0,0,0);mats.get(color+'false').side=THREE.DoubleSide;
      }
      return;
    }
    for(let i=0;i<24;i++){
      const n=i%8,tier=Math.floor(i/8),a=n*Math.PI/4+tier*.40,rad=w*(.23-.05*tier);
      const leaf=new THREE.SphereGeometry(1,12,8);leaf.scale(w*.09,h*(.18+tier*.032),d*.055);
      leaf.rotateZ(-.62+tier*.15);leaf.rotateY(-a);
      add(leaf,[c,'#8e9d82','#829777'][tier],Math.cos(a)*rad,rh+h*(.12+tier*.084),Math.sin(a)*rad);
    }
  }
  function tray(){
    box(c,0,.4,0,w,.8,d,.35);
    for(const a of [-1,1]){
      box(f,0,h/2,a*(d-.65)/2,w,h,.65,.3);
      box(f,a*(w-.65)/2,h/2,0,.65,h,d-.8,.29);
    }
  }
  function stool(){
    if(form==='box'){
      legs(f,0,4,.43,.40,1.45);box(c,0,(h+3)/2,0,w-1,h-8,d-1,2.4);
      box(c,0,h-2.6,0,w,5.2,d,2.1);
    }else if(form==='round'){
      legs(f,0,h-6,.37,.37,1.4);post(f,-w*.31,11,0,w*.31,11,0,.65);
      disc(c,0,h-3,0,w/2,6);disc(c,0,h-.3,0,w*.48,.6);
    }else{
      box(c,0,h-1.6,0,w,3.2,d,1.35);
      for(const x of [-1,1])for(const z of [-1,1])box(f,x*w*.38,(h-3)/2,z*d*.38,3.3,h-3,3.3,1.4);
    }
  }
  function shadeCurtain(){
    const n=28,amp=d*.4;
    for(let i=0;i<n;i++){
      const uu=i/(n-1),x=(uu-.5)*w;
      const z=amp*Math.cos(uu*Math.PI*14);
      const xx=(Math.min(1,(i+1)/(n-1))-.5)*w,zz=amp*Math.cos(Math.min(1,(i+1)/(n-1))*Math.PI*14);
      if(xx>x){const panel=new THREE.BoxGeometry(Math.hypot(xx-x,zz-z)+.06,h,.24);
        add(panel,i%4===0?'#ab9b80':c,(x+xx)/2,h/2,(z+zz)/2,[0,-Math.atan2(zz-z,xx-x),0]);}
    }
    post('#aaab9e',-w*.51,h,0,w*.51,h,0,.69);
  }
  function mirror(){
    if(form==='round-hung'||form==='frameless-round'){
      const rad=w/2;
      for(const [color,r,z,gauge] of [[f,rad,0,1.6],['#a8b8b2',rad-.55,-.84,.22]]){
        const face=new THREE.CylinderGeometry(r,r,gauge,64);face.rotateX(Math.PI/2);add(face,color,0,rad,z);
      }
      if(form==='round-hung'){post(f,-w*.43,rad*1.50,0,0,h,0,.27);post(f,0,h,0,w*.43,rad*1.50,0,.27);}
    }else{box(f,0,h/2,0,w,h,d,1.0);box('#b0bdb4',0,h/2,-d*.495,w-2.3,h-2.3,.22,.11);}
  }
  function shellChair(){
    const sh=p.seatHeight??45, pinched=form==='pinched-shell';
    if(pinched){
      for(const side of [-1,1]) for(const end of [-1,1]){
        post(f,side*w*.44,.65,end*d*.414,side*w*.291,sh-1,end*d*.26,.70,.82,true);
        disc('#63615a',side*w*.44,.40,end*d*.414,.81,.8);
      }
    }else legs(f,0,sh-2,.425,.43,form==='dsw'?2.15:1.7);
    // Moulded seat and back form a continuous, cupped surface.
    const verts=[],indices=[],uv=[],cols=16,rows=21;
    for(let j=0;j<=rows;j++){
      const t=j/rows,back=Math.max(0,(t-.52)/.48);
      const zz=t<.52?(-.46+t/.52*.64)*d:(.18+.26*Math.sin(back*Math.PI/2))*d;
      const yy=t<.52?sh-.8*Math.sin(t/.52*Math.PI):sh+(h-sh)*Math.pow(back,1.2);
      const waist=pinched?.15*Math.exp(-((t-.665)**2)/.013):0;
      const radius=w*(.47+.025*Math.sin(t*Math.PI)-.060*Math.pow(back,3)-waist);
      for(let k=0;k<=cols;k++){
        const s=k/cols*2-1;
        verts.push(s*radius,yy+(1-back)*Math.pow(s,2)*2.1-back**3*s**2*(pinched?9.8:4.4),zz-s*s*back*3.1+(1-t)**3*s*s*2.7);
        uv.push(k/cols,t);
        if(k<cols&&j<rows){const at=j*(cols+1)+k;indices.push(at,at+cols+1,at+1,at+1,at+cols+1,at+cols+2);}
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();add(g,c,0,0,0);
    mats.get(c+'false').side=THREE.DoubleSide;
    if(!pinched){
      const wire=form==='dsw'?'#3e403a':'#696958';
      for(const a of [-1,1]){post(wire,a*w*.40,sh*.56,-d*.36,-a*w*.34,sh-2,d*.31,.33,.33,true);post(wire,a*w*.40,sh*.55,d*.36,-a*w*.34,sh-2,-d*.31,.33,.33,true);}
    }
  }
  function bentTube(color,points,radius){
    const path=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)));
    add(new THREE.TubeGeometry(path,Math.max(14,points.length*5),radius,9,false),color,0,0,0,[0,0,0],true);
  }
  function roundSeat(color,y,z,rx,depth,thickness){
    const rim=new THREE.CylinderGeometry(1,.97,thickness,36);
    rim.scale(rx,1,depth);
    add(rim,color,0,y-thickness/2,z);
    ellipsoid(color,0,y-.3,z,rx,.68,depth);
  }
  function viennaChair(){
    const sh=p.seatHeight;
    for(const side of [-1,1]) for(const end of [-1,1])
      post(f,side*w*.389,.65,end*d*.36,side*w*.328,sh-4,end*d*.283,.92,1.04,true);
    const ring=new THREE.TorusGeometry(1,.045,10,52);
    ring.rotateX(Math.PI/2);ring.scale(w*.413,w*.4,d*.37);
    add(ring,f,0,sh-6,-d*.04,[0,0,0],true);
    roundSeat(c,sh,-d*.041,w*.487,d*.405,3.8);
    const crown=h-1.0,spoke=sh+10;
    bentTube(f,[[-w*.33,sh-5,d*.255],[-w*.39,spoke,d*.31],[-w*.45,crown-16,d*.39],
      [-w*.28,crown-3,d*.405],[0,crown,d*.41],[w*.28,crown-3,d*.405],[w*.45,crown-16,d*.39],
      [w*.39,spoke,d*.31],[w*.33,sh-5,d*.255]],.99);
    box(c,0,(crown+spoke)/2,d*.37,w*.207,crown-spoke-3,3.5,1.65,-.10);
  }
  function markusChair(){
    const sh=p.seatHeight;
    for(const side of [-1,1]){
      post(f,side*w*.44,.55,-d*.43,side*w*.413,sh-1,-d*.34,.83,.88,true);
      bentTube(f,[[side*w*.43,.5,d*.33],[side*w*.403,sh-9,d*.29],[side*w*.406,sh+3,d*.27],
        [side*w*.429,sh+16,d*.33],[side*w*.445,h-.7,d*.425]],.91);
    }
    box(c,0,sh-1.6,-d*.10,w*.97,3.2,d*.79,1.5);
    for(let i=0;i<4;i++){
      const y=h-2.0-i*4.4;
      bentTube(f,[[-w*.44,y,d*.406],[0,y-.85,d*.456],[w*.44,y,d*.406]],.62);
    }
  }
  function mareonChair(){
    const sh=p.seatHeight;
    for(const side of [-1,1]) for(const end of [-1,1])
      post(f,side*w*.407,.6,end*d*.408,side*w*.275,sh-3,end*d*.249,.89,1.03,true);
    for(const side of [-1,1]){
      bentTube(f,[[side*w*.263,sh-3,d*.102],[side*w*.266,sh-2,d*.27],
        [side*w*.258,sh+6,d*.345],[side*w*.244,h-9,d*.397]],.91);
    }
    roundSeat(c,sh,-d*.064,w*.484,d*.403,3.5);
    const back=new THREE.SphereGeometry(1,32,18);
    back.scale(w*.49,9.3,2.4);back.rotateX(.13);
    add(back,c,0,h-9.3,d*.376);
  }
  function foldingSeat(){
    const sh=p.seatHeight??42;
    for(const a of [-1,1]){
      post(f,a*w*.425,1,-d*.43,a*w*.425,h-3,d*.37,1.10,1.10,true);
      post(f,a*w*.425,1,d*.43,a*w*.425,sh+1,-d*.33,1.10,1.10,true);
    }
    post(f,-w*.425,7,d*.35,w*.425,7,d*.35,.85,.85,true);
    box(c,0,sh-1.55,-d*.07,w*.93,3.1,d*.77,1.45);
    box(c,0,h-8,d*.35,w*.93,15.2,3.1,1.45,-.09);
  }

  function existingSink(){
    const counter=kitchenCounter.top,front=d/2-2,thickness=3.8, cabinetTop=counter-thickness;
    for(const x of [-47,-1,45])for(const z of [-20,22]){
      post('#38392f',x,1.3,z,x,10.3,z,1.6);
      disc('#424238',x,.7,z,2.1,1.4);
    }
    box('#515641',0,(cabinetTop+10)/2,-1.7,w-2,cabinetTop-10,d-6,.3);
    function door(x,y,width,height,drawer){
      box(c,x,y,front,width,height,1.6,.24);
      const rail=3.2,face=front+1.02;
      for(const sign of [-1,1]){
        box(c,x+sign*(width-rail)/2,y,face,rail,height,.5,.14);
        box(c,x,y+sign*(height-rail)/2,face,width-2*rail,rail,.5,.14);
      }
      const handle='#37382d',hx=drawer?x:x+(x<0?1:-1)*width*.36,hy=drawer?y:y+height*.31;
      if(drawer||x<0){
        for(const sign of [-1,1])post(handle,hx+sign*5,hy,face,hx+sign*5,hy,face+1.6,.55);
        post(handle,hx-5,hy,face+1.7,hx+5,hy,face+1.7,.64);
      }else{
        for(const sign of [-1,1])post(handle,hx,hy+sign*5,face,hx,hy+sign*5,face+1.6,.55);
        post(handle,hx,hy-5,face+1.7,hx,hy+5,face+1.7,.64);
      }
    }
    const col=w/3,gap=.55,bodyH=cabinetTop-10;
    for(const x of [-col,0])door(x,10+bodyH/2,col-gap,bodyH-.6,false);
    const drawerHeights=[bodyH*.42,bodyH*.39,bodyH*.19];
    let above=10;
    for(const [index,dh] of drawerHeights.entries()){
      if(index===2){
        box(c,col,above+dh/2,front,col-gap,dh-.5,1.8,.24);
        post('#393a30',col,above+dh*.53,front+.7,col,above+dh*.53,front+2.6,.9);
      }else door(col,above+dh/2,col-gap,dh-.55,true);
      above+=dh;
    }
    const bowlW=kitchenCounter.bowlWidth,bowlD=28,bc=kitchenCounter.bowlOffset,bz=-3.3,ly=counter-thickness/2;
    const left=bc-bowlW/2,right=bc+bowlW/2,back=bz-bowlD/2,lip=bz+bowlD/2;
    box(f,(-w/2+left)/2,ly,0,left+w/2,thickness,d,.30);
    box(f,(w/2+right)/2,ly,0,w/2-right,thickness,d,.30);
    box(f,bc,ly,(-d/2+back)/2,bowlW,thickness,back+d/2,.20);
    box(f,bc,ly,(d/2+lip)/2,bowlW,thickness,d/2-lip,.20);
    const steel='#9c9b89';
    box('#797e75',bc,counter-10,bz,bowlW-2,1,bowlD-2,1);
    for(const sign of [-1,1]){
      box(steel,bc+sign*(bowlW/2-.4),counter-5,bz,.8,10,bowlD,.25);
      box(steel,bc,counter-5,bz+sign*(bowlD/2-.4),bowlW,10,.8,.25);
      box('#acaca0',bc+sign*bowlW/2,counter+.24,bz,1.6,.6,bowlD+2, .22);
      box('#acaca0',bc,counter+.24,bz+sign*bowlD/2,bowlW+1,.6,1.6,.22);
    }
    disc('#515650',bc+2,counter-9.4,bz,1.4,.28);
    const tapZ=back-3;
    post('#9d9985',bc,counter,tapZ,bc,h-1.6,tapZ,1.3);
    post('#9d9985',bc,h-1.6,tapZ,bc,h-1,tapZ+7,1);
    post('#9d9985',bc,h-1,tapZ+7,bc,h-3.1,tapZ+7,1);
    post('#797c70',bc+1.2,counter+7,tapZ,bc+5.0,counter+9,tapZ+1.2,.55);
  }
  function cabinetDoor(x, y, width, height, face, knob) {
    const rail=Math.min(4.2,width*.115);
    box(c,x,y,face,width,height,1.3,.24);
    const raised=face+.83;
    for(const sign of [-1,1]){
      box(c,x+sign*(width-rail)/2,y,raised,rail,height,.5,.18);
      box(c,x,y+sign*(height-rail)/2,raised,width-2*rail,rail,.5,.18);
    }
    const inset=width-2*rail-1;
    const grooves=Math.max(2,Math.round(inset/9));
    const shade=new THREE.Color(c).multiplyScalar(.82).getStyle();
    for(let i=1;i<grooves;i++)box(shade,x+inset*(i/grooves-.5),y,face+.68,.24,height-2*rail-.7,.12,.04);
    if(knob){
      const hx=x-width*.34,hy=y-height*.40;
      post('#454536',hx,hy,raised,hx,hy,raised+1.6,.68);
      ellipsoid('#424537',hx,hy,raised+1.9,1.0,1.0,.70);
    }
  }
  function kitchenUpper() {
    const face=d/2-2.0,base=4.8,bodyHeight=h-base;
    box(f,0,base+bodyHeight/2,-1.7,w,bodyHeight,d-3.4,.4);
    const width=(w-1.6)/3;
    for(let n=0;n<3;n++)cabinetDoor((n-1)*width,base+bodyHeight/2,width-.45,bodyHeight-.55,face,true);
    const railY=1.3,railZ=face-5.0;
    for(const side of [-1,1])post('#4e4938',side*w*.30,railY+2.6,railZ-1.7,side*w*.30,railY,railZ,.55);
    post('#484635',-w*.31,railY,railZ,w*.31,railY,railZ,.62,.62,true);
  }
  function kitchenTall() {
    const face=d/2-2.2;
    box(f,0,h/2,-2.0,w,h,d-4,.45);
    box('#545941',0,2.4,face-1.6,w-.6,4.8,2,.22);
    const limits=[4.9,h*.31,h*.79,h-.65];
    for(let n=0;n<3;n++){
      const lo=limits[n],hi=limits[n+1],cy=(lo+hi)/2;
      cabinetDoor(0,cy,w-.8,hi-lo-.55,face,false);
      const x=-w*.41;
      if(n===2){
        ellipsoid('#393b2f',x,lo+4.0,face+2.0,.95,.95,.75);
      }else{
        const y=n===0?hi-9.0:lo+12.0,dist=n===0?5.0:7.6;
        for(const sign of [-1,1])post('#4a493c',x,y+sign*dist,face+.8,x,y+sign*dist,face+2.4,.55);
        post('#363a2e',x,y-dist,face+2.4,x,y+dist,face+2.4,.82,.82,true);
      }
    }
  }
  function splash(){
    box('#737064',0,h/2,-.44,w,h,.55);
    const cols=3,rows=2,cw=w/cols,ch=h/rows;
    const colors=['#68675a','#676557','#605f54','#656256','#686659','#656456'];
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      box(colors[j*cols+i],(i+.5-cols/2)*cw,(j+.5)*ch,-.07,cw-.15,ch-.15,.42,.065);
    }
    const socketX=w*.26,socketY=h*.32;
    box('#e0dcd0',socketX,socketY,.38,10.0,5.7,.64,.31);
    for(const offset of [-2.2,2.2]){
      for(const pin of [-.68,.68])post('#777669',socketX+offset+pin,socketY,.64,socketX+offset+pin,socketY,.72,.24);
    }
  }
  function ovenShelf(){
    box(c,0,h-1.4,0,w,2.8,d,.38);
    const back=d/2-.65,front=back-49.4,under=h-3.3;
    for(const side of [-1,1]){
      const x=side*w*.335;
      box(f,x,under/2,back,2.9,under,1.25,.25);
      box(f,x,under,(front+back)/2,2.9,1.45,back-front,.22);
      post(f,x,2.0,back-.4,x,under-1.1,front+4.5,1.1,1.15,true);
      for(const y of [5.0,under-5.0])post('#b1b1a6',x,y,back+.20,x,y,back-1.0,.45,.45,true);
    }
  }

  if(form?.startsWith('bath-'))washroomPiece(p,{add,box,post});
  else if(form==='serving-board')servingBoard(p,{add});
  else if(kind==='napkins')napkinHolder(p,{add,box});
  else if(kind==='pitcher'){
    waterJug(p,{add,lathe,disc});
    const plastic=mats.get(c+'false');plastic.transparent=true;plastic.opacity=.42;plastic.roughness=.26;plastic.side=THREE.DoubleSide;plastic.depthWrite=false;
  }
  else if(kind==='glass'){
    const r=w/2,neck=form==='highball'?.81:1;
    lathe(c,[[0,.10],[r*.71,.10],[r*.76,.45],[r*.96,h*.49],[r,h*.64],[r*neck,h-.21],
      [r*neck,h],[r*neck-.20,h],[r*.96,h*.62],[r*.918,h*.49],[r*.70,.9],[0,.9]],0,0,0,false,form==='faceted'?12:48);
    const glass=mats.get(c+'false');glass.transparent=true;glass.opacity=.24;glass.roughness=.13;glass.side=THREE.DoubleSide;glass.depthWrite=false;
    const rim=new THREE.TorusGeometry(r*neck-.09,.105,8,form==='faceted'?12:48);rim.rotateX(Math.PI/2);add(rim,'#becbc4',0,h-.03,0);
    const foot=new THREE.TorusGeometry(r*.73,.13,7,32);foot.rotateX(Math.PI/2);add(foot,'#bbc7bd',0,.23,0);
  }
  else if(kind==='screen'&&form?.startsWith('corner-')){
    const solid=form==='corner-solid', t=1.6;
    // Both front sections lift off. The shorter return clears the toilet at shoulder level.
    for(const level of [0,1]){
      const cy=h*(level*.5+.25),face=-d/2+t/2,rh=h/2-.45;
      for(const sign of [-1,1])box(f,sign*(w-1.8)/2,cy,face,1.8,rh,t,.2);
      for(const s of [-1,1])box(f,0,cy+s*(rh-1.7)/2,face,w,1.7,t,.2);
      if(solid)box(c,0,cy,face-.13,w-2.8,rh-2.3,.55,.18);
      else for(let j=0;j<7;j++)box(c,(j-3)*(w-4)/7,cy,face-.13,3.8,rh-2.2,1.0,.18);
    }
    const sideH=h-57;
    if(solid)box(c,(w-t)/2,57+sideH/2,0,t,sideH,d,.23);
    else for(let j=0;j<8;j++)box(c,(w-t)/2,57+sideH/2,(j-3.5)*d/8,t,sideH,3.7,.18);
  }
  else if(kind==='screen'&&form==='pipe-cover'){
    box(c,0,h/2,-d/2+.5,w,h,1,.25);box(c,0,h-.55,0,w,1.1,d,.25);
    for(const sign of [-1,1])box(f,sign*(w-.6)/2,h/2,0,.65,h-.2,d-.3,.2);
  }
  else if(kind==='panel'&&form==='bench-birch'){
    for(const sign of [-1,1])box(c,sign*w/4,h/2,0,w/2-.23,h,d,.24);
  }
  else if(['stone-heater','window-convector','cut-vinyl','access-grille','guard-wire','guard-panel','niche-fittings'].includes(form))hallFinish(p,{box,add});
  else if(kind==='fixture'&&form==='vanity') bathVanity(p,{add,box,post,disc});
  else if(kind==='fixture'&&form==='vanity-feed') vanityFeed({add});
  else if(kind==='fixture'&&form==='sink') existingSink();
  else if(kind==='fixture'&&form==='olive-tiles'){
    box(f,0,h/2,-.18,w,h,.32);
    const cols=6,rows=10,cw=w/cols,ch=h/rows;
    const colors=[c,'#8e8969','#898366','#888266'];
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      box(colors[(i*3+j*5)%4],(i+.5-cols/2)*cw,(j+.5)*ch,.12,cw-.14,ch-.14,.39,.066);
    }
  }
  else if(kind==='fixture'&&form==='upper') kitchenUpper();
  else if(kind==='fixture'&&form==='tall') kitchenTall();
  else if(kind==='fixture'&&form==='splash') splash();
  else if(kind==='shelf'&&form==='oven-shelf') ovenShelf();
  else if(kind==='fixture'&&form==='feed'){
    const pipe='#c68750';
    post(pipe,-w/2+1,13,0,w/2-1,13,0,4.0);
    for(const x of [-w*.39,w*.37])post('#b47743',x-1,13,0,x+1,13,0,4.3);
    post('#706e5a',-w/2,3.8,1.2,w/2,3.8,1.2,.9);
  }
  else if(kind==='fixture'&&form==='vent'){
    box(c,0,h/2,.1,w,h,1.3,.6);
    const rosette=new THREE.CylinderGeometry(w*.34,w*.34,1.05,36);
    rosette.rotateX(Math.PI/2);add(rosette,'#55584a',0,h/2,-.8);
    for(let i=1;i<=5;i++)add(new THREE.TorusGeometry(w*.061*i,.32,7,44),'#aca58d',0,h/2,-1.24);
    for(const angle of [0,2.094,4.189])post('#8d8776',0,h/2,-1.08,Math.cos(angle)*w*.303,h/2+Math.sin(angle)*w*.303,-1.08,.29);
  }
  else if(kind==='toekick'){
    if(form==='joined'){
      const joint=w/2-14;
      box(c,(-w/2+joint)/2,h/2,0,joint+w/2-.12,h,d,.12);
      box(c,(joint+w/2)/2,h/2,0,w/2-joint-.12,h,d,.12);
    }else box(c,0,h/2,0,w,h,d,.12);
  }
  else if(kind==='table'||kind==='desk'||kind==='side') boards();
  else if(kind==='setting')crockery();
  else if(kind==='microwave')microwave();
  else if(kind==='kettle')kettle();
  else if (kind === 'mug') mug();
  else if (kind === 'plant') plant();
  else if (kind === 'tray') tray();
  else if (kind === 'stool') stool();
  else if (kind === 'bowl') {
    const radius = w / 2;
    lathe(c, [[0,.22],[.47*radius,.22],[.61*radius,.8],[.9*radius,.64*h],[radius,h-.25],
      [.99*radius,h],[.95*radius,h],[.86*radius,.67*h],[.52*radius,1.14],[0,1.05]]);
  }
  else if (kind === 'blind' && form === 'fabric') shadeCurtain();
  else if (kind === 'blind') blind();
  else if (kind === 'chair' && ['shell','pinched-shell','dsw'].includes(form)) shellChair();
  else if (form === 'vienna-loop') viennaChair();
  else if (form === 'four-bars') markusChair();
  else if (form === 'twin-oval') mareonChair();
  else if (kind === 'chair' && form === 'folding') foldingSeat();
  else if (kind === 'walllamp') {
    const plate = new THREE.CylinderGeometry(6,6,2,32);
    plate.rotateX(Math.PI/2);
    add(plate,c,0,h*.74,d*.44);
    post(f,0,h*.71,d*.4,0,h*.85,-d*.13,1.55);
    shade(0,h*.40,-d*.18,4,7,h*.72,c);
  }
  else if(kind==='chair'||kind==='armchair'&&form==='arms') seat();
  else if(kind==='sofa'||kind==='armchair') loungeModel(p,{add,box,post,ellipsoid,disc});
  else if(kind==='cushion'){const n=form==='segmented'?3:1;for(let j=0;j<n;j++){const x=(j+.5-n/2)*w/n;box(c,x,h/2,0,w/n-(n>1?.8:0),h,d,2.5);box(c,x,h*.55,0,w/n-.1,1.25,d+.25,.5);}}
  else if(kind==='skirt'){box(c,0,h/2,0,w,h,d*.45,.45);for(let i=0;i<42;i++)box(c,(-.49+i/41*.98)*w,h/2,-d*.23,1,h*.98,d*.54,.5);}
  else if(kind==='panel'||kind==='screen'){const frameW=Math.min(3,w/7);for(const k of [-1,1]){box(f,k*(w-frameW)/2,h/2,0,frameW,h,d,.4);box(f,0,k*(h-frameW)/2+h/2,0,w,frameW,d,.4);}
    if(form==='solid'||kind==='panel')box(c,0,h/2,0,w-frameW*2,h-frameW*2,d*.78,.5);
    else {const n=Math.max(4,Math.floor(w/4.5));for(let j=0;j<n;j++)box(c,(j+.5-n/2)*(w-frameW*2)/n,h/2,0,(w-frameW*2)/n*.58,h-frameW*2,d*.62,.3);}
  }
  else if(kind==='lamp'){
    const rad=Math.min(w,d)/2;
    if(form==='bar'){box(f,0,h*.93,0,w*.90,4,4,1);const n=3;for(let i=0;i<n;i++){const x=(i-1)*w*.36;post(f,x,h*.21,0,x,h*.94,0,.4);shade(x,h*.17,0,2.5,Math.min(d/2,w/8),h*.24,c);}}
    else if(form==='flush'){disc(c,0,h*.52,0,rad,h*.96);disc('#ffeec9',0,.4,0,rad*.93,.8);}
    else {disc(f,0,h-1,0,Math.min(5,rad*.34),2);post(f,0,Math.min(h*.42,rad*1.1),0,0,h-1,0,.34);shade(0,Math.min(h*.43,rad*1.05)/2,0,rad*.25,rad,Math.min(h*.43,rad*1.05),c);}
  }
  else if(kind==='floorlamp'){const r=Math.min(w,d)/2;disc(f,0,1.2,0,r*.59,2.4);post(f,0,2.4,0,0,h-r*.5,0,.83);shade(0,h-r*.63,0,r*.77,r,r*1.24,c);}
  else if(kind==='mat'){box(c,0,h/2,0,w,h,d,.4);const n=Math.floor(w/3);for(let j=0;j<n;j++)box(f,(j+.5-n/2)*w/n,h*.8,0,.3,h*.4,d*.97);}
  else if(kind==='hooks'){box(f,0,h*.54,d*.18,w,h*.64,d*.31,1);for(let i=0;i<5;i++){const n=5,x=(i+.5-n/2)*w/n;post(c,x,h*.42,d*.15,x,h*.52,-d*.40,.7);post(c,x,h*.52,-d*.40,x,h*.73,-d*.45,.7);}}
  else if (kind === 'mirror') mirror();
  else if (form==='ash-closed'||form==='ash-inside'||form==='maple-double') {
    const panel=1.8, front=-d/2, dual=form==='maple-double';
    const back=dual?'#c2a074':'#c6bdab', steel='#b4b3ad';
    box(back,0,h/2,d/2-.4,w-.8,h-.5,.8);
    for (const x of [-w/2+panel/2,w/2-panel/2]) box(c,x,h/2,.7,panel,h,d-1.4);
    for (const y of [2.4,h-panel/2,h-(dual?24:29)]) box(c,0,y,.7,w-panel*2,panel,d-1.4);
    if(!dual)box(c,0,43,.7,w-panel*2,2,d-1.6);
    if(dual)post(steel,-w/2+panel,h-32,0,w/2-panel,h-32,0,1.3,1.3,true);
    else post(steel,0,h-31,-d*.25,0,h-31,d*.36,.8,.8,true);
    if(form!=='ash-inside'){
      const count=dual?2:1,span=w/count;
      for(let i=0;i<count;i++){
        const x=(i+.5-count/2)*span;
        box(c,x,h/2+.5,front+.9,span-1,h-2.7,1.8,.22);
        const hx=dual?(i===0?-3:3):(-w/2+3.1),hy=h*.48;
        post(steel,hx,hy-4.2,front,hx,hy-3.8,front-1.8,.46,.56,true);
        post(steel,hx,hy-3.8,front-1.8,hx,hy+3.8,front-1.8,.56,.56,true);
        post(steel,hx,hy+3.8,front-1.8,hx,hy+4.2,front,.56,.46,true);
      }
    }
  }
  else if(form==='albert-four'||form==='albert-three'){
    const levels=form==='albert-four'?4:3;
    for(const x of [-w/2+1.6,w/2-1.6])for(const z of [-d/2+1.1,d/2-1.1])box(f,x,h/2,z,3.2,h,2.2,.12);
    for(let i=0;i<levels;i++){
      const y=9+i*(h-16)/(levels-1);
      for(const x of [-w/2+2.6,w/2-2.6])box(f,x,y-1.2,0,1.8,3.8,d-3);
      for(let slat=0;slat<6;slat++)box(c,0,y,(slat-2.5)*(d-1)/6,w-2,1.4,(d-1)/6-.45,.11);
    }
  }
  else if(form==='folded-seat'){
    const rail=w/2-1.3;
    for(const x of [-rail,rail]){
      post(f,x,1,-d*.37,x,h-5,d*.31,1,1,true);
      post(f,x,1,d*.39,x,h*.57,-d*.26,.95,.95,true);
      disc('#514f49',x,1.1,d*.39,1.05,2);
    }
    post(f,-rail,8,.35*d,rail,8,.35*d,.82,.82,true);
    box(c,0,h-12,d*.31,w-3,22,3.1,2.3);
    box(c,0,h*.53,-d*.17,w-3.4,39,4.7,1.9,-.055);
  }
  else if (form === 'triumph') {
    const foot = 9, panel = 1.6, third = w / 3, mid = (h + foot) / 2;
    for (const x of [-w / 2 + 3, w / 2 - 3]) for (const z of [-d / 2 + 3, d / 2 - 3]) {
      box(f,x,foot/2,z,2.1,foot,2.1,.2,0,true);
    }
    box('#635b4d',0,foot/2,d*.25,1.8,foot,1.8);
    for (const y of [foot + panel/2, h - panel/2]) box(c,0,y,0,w,panel,d,.15);
    box(c,0,mid,d/2-panel/2,w-panel*2,h-foot-panel*2,panel);
    for (const x of [-w/2+panel/2,-third/2,third/2,w/2-panel/2]) box(c,x,mid,0,panel,h-foot-panel*2,d);
    box(c,0,mid,0,third-panel,panel,d-1);
    for (const side of [-1,1]) {
      const x = side*third, face = -d/2;
      box(c,x,mid,face+.7,third-1,h-foot-panel*2-1,1.4,.15);
      for (let rib=0;rib<22;rib++) {
        const offset=(rib+.5)*third/22-third/2;
        if(Math.abs(offset)<5.4)continue;
        box(c,x+offset,mid,face-.15,1.5,h-foot-panel*2-1,.5,.13);
      }
      box(f,x,h-5,face-.8,4.4,1.1,1.5,.2,0,true);
    }
  }
  else if (form === 'walnut-cupboard') {
    const foot=3.7,top=2.5;
    for(const x of [-w/2+3.5,w/2-3.5])for(const z of [-d/2+3.2,d/2-3.2]){
      box('#76736a',x,foot/2,z,5.2,foot,5,.25,0,true);
    }
    box(f,0,(h+foot)/2,.7,w,h-foot,d-1.4,.2);
    box(f,0,h-top/2,0,w,top,d,.6);
    for (const side of [-1,1]) {
      box(c,side*(w/4-.4),(foot+h-top)/2,-d/2+.5,w/2-2.2,h-foot-top-2,1.3,.15);
      box('#b7b7b1',side*12,h-11,-d/2-.65,11,.95,1.7,.22,0,true);
    }
  }
  else if (kind === 'wardrobe' || kind === 'cabinet' && form === 'mirrored') {
    const mirrored = form === 'mirrored', base = mirrored ? 0 : 6;
    if(base) box(f,0,base/2,.4,w-2,base,d-1,.35);
    box(f,0,(h+base)/2,0,w,h-base,d,.7);
    box(mirrored ? '#b1c0b9' : c,0,(h+base)/2,-d/2,w-.9,h-base-1.0,.95,.25);
    box(f,w*.39,mirrored ? h*.23 : 98,-d/2-.8,1.2,mirrored ? 4 : 11,1.7,.45);
  }
  else if(kind==='shoerack'&&['two-tier','five-tier'].includes(form))metalShoeRack();
  else if(kind==='shoerack'&&form!=='closed'||kind==='shelf'){for(const k of [-1,1])for(const j of [-1,1])box(f,k*w*.47,h/2,j*d*.44,2,h,2,.4);const levels=kind==='shoerack'?3:2;
    for(let i=0;i<levels;i++)box(c,0,4+(h-5.3)*i/(levels-1),0,w,2,d,.7);}
  else if(kind==='sideboard'||kind==='cabinet'||kind==='shoerack'&&form==='closed'){const feet=kind==='sideboard'?8:0;if(feet)legs(f,0,feet,.43,.4,1.5);box(f,0,(h+feet)/2,0,w,h-feet,d,1.0);
    for(let i=0;i<2;i++){const x=(i-.5)*w/2;box(c,x,(h+feet)/2,-d*.49,w/2-.6,h-feet-1,1.8,.65);box(dark,x+(i===0?1:-1)*w*.185,h*.71,-d*.53,1.1,5,1.1,.4);}}
  else {box(c,0,h/2,0,w,h,d,1);}
  const group=new THREE.Group();
  for(const [m,gs] of buckets){const merged=mergeVertices(mergeGeometries(gs,false),0.00005);group.add(new THREE.Mesh(merged,m));}
  if(kind==='microwave'){
    // The control column and hinge follow the product as seen from its door.
    for(const mesh of group.children){
      const shape=mesh.geometry;shape.scale(-1,1,1);
      const ix=shape.getIndex();
      for(let i=0;i<ix.count;i+=3){const n=ix.getX(i+1);ix.setX(i+1,ix.getX(i+2));ix.setX(i+2,n);}
    }
  }
  const bounds=new THREE.Box3().setFromObject(group),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  const scale=new THREE.Vector3(w/size.x,h/size.y,d/size.z).multiplyScalar(.01);
  const rotate=new THREE.Matrix4().makeScale(scale.x,scale.y,scale.z).multiply(new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
  group.children.forEach(o=>o.geometry.applyMatrix4(rotate));group.name=p.name;
  const source=tiledSources[p.id];
  const data=form==='crowns'?crownMural(Buffer.from(original.projectPackage.assets['assets/painted-trees.glb'],'base64'),await readFile('tooling/loft-assets/painted-crowns.png')):
    source?warmTileModel(Buffer.from(original.projectPackage.assets['assets/'+source],'base64')):
    embedFinishes(Buffer.from(await new GLTFExporter().parseAsync(group,{binary:true})));
  const assetName='lc-'+p.id+'.glb';await writeFile(out+'/'+assetName,data);
  defs.push({id:'lc-'+p.id,name:p.name,assetName,sourceFilename:assetName,sha256:createHash('sha256').update(data).digest('hex'),byteLength:data.length,width:w,height:h,depth:d});
}
await writeFile(out+'/catalog.json',JSON.stringify(defs));console.log(defs.length+' models');
