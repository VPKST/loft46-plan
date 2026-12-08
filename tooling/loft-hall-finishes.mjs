import * as THREE from 'three';

/** Keep the original mural's UVs, scale and mounting height when swapping its paint layer. */
export function crownMural(source, texture) {
  const size=source.readUInt32LE(12);
  const doc=JSON.parse(source.subarray(20,20+size));
  const binary=source.subarray(28+size);
  const view=doc.bufferViews[doc.images[0].bufferView];
  const offset=view.byteOffset??0;
  if(doc.bufferViews.some(v=>(v.byteOffset??0)>offset))throw Error('The mural image must be the last buffer view');
  const data=Buffer.concat([binary.subarray(0,offset),texture]);
  view.byteLength=texture.length;
  doc.buffers[0].byteLength=data.length;
  const json=Buffer.from(JSON.stringify(doc));
  const padded=(b,byte)=>Buffer.concat([b,Buffer.alloc((4-b.length%4)%4,byte)]);
  const j=padded(json,32),bin=padded(data,0),header=Buffer.from(source.subarray(0,20)),chunk=Buffer.alloc(8);
  header.writeUInt32LE(28+j.length+bin.length,8);header.writeUInt32LE(j.length,12);
  chunk.writeUInt32LE(bin.length);chunk.write('BIN\0',4,'ascii');
  return Buffer.concat([header,j,chunk,bin]);
}

export function hallFinish(p,{box,add}) {
  const {width:w,depth:d,height:h,tone:c,form}=p;
  if(form==='stone-heater'){
    box('#999c98',0,h*.48,-d*.24,w*.95,h*.90,d*.45,.8);
    box(c,0,h*.48,d*.11,w,h*.93,d*.72,1.3);
    box('#515450',0,h-.65,-1,4,1.3,1.5,.18);
    // Fine flecks on the light panel seen on the return wall.
    let seed=729;
    const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<160;i++)box(i%3?'#a1a39e':'#d0cdc1',(random()-.5)*(w-4),2+random()*(h-5),d*.474,.2+random()*.48,.18+random()*.38,.1);
  }else if(form==='window-convector'){
    box(c,0,h/2,-.4,w,h,d-1,.8);
    box('#434a48',0,h*.76,d/2-.45,w*.88,h*.24,.65,.16);
    for(let i=1;i<34;i++)box('#a6a8a2',(i/34-.5)*w*.88,h*.76,d/2,w*.004,h*.24,.48,.1);
    for(const y of [.72,.80])box('#a5a8a2',0,h*y,d/2,w*.88,.45,.46,.1);
  }else if(form==='cut-vinyl'){
    const shape=new THREE.Shape();
    const outline=[[-.50,-.43],[-.47,-.43],[-.47,-.50],[.50,-.50],[.50,.50],[-.39,.50],[-.39,.46],[-.50,.46]];
    outline.forEach(([x,z],i)=>{if(i===0)shape.moveTo(x*w,-z*d);else shape.lineTo(x*w,-z*d);});
    shape.closePath();
    const slab=new THREE.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});
    slab.rotateX(-Math.PI/2);add(slab,c,0,0,0);
  }else if(form==='access-grille'){
    for(const s of [-1,1]){
      box(c,s*(w-1.6)/2,h/2,0,1.6,h,d,.12);
      box(c,0,h/2+s*(h-1.6)/2,0,w-3.2,1.6,d,.12);
    }
    for(let i=1;i<=9;i++)box(c,0,1.2+i*(h-3)/10,d*.15,w-3,1.1,d*.6,.08,-.32);
  }else if(form==='guard-panel'){
    // The retail shield is perforated sheet metal with short horizontal openings.
    const z=d/2-.15;
    for(const side of [-1,1]){
      box(c,side*(w-1.6)/2,h/2,0,1.6,h,d);
      box(c,0,h/2+side*(h-1.5)/2,z,w,1.5,.3);
    }
    for(let x=-w/2+1.6;x<w/2-1.6;x+=1.55)box(c,x,h/2,z,.49,h-3,.29);
    for(let y=1.5;y<h-1.5;y+=.9)box(c,0,y,z,w-3.2,.53,.30);
  }else if(form==='guard-wire'){
    const rail=.28,front=d/2-rail/2;
    for(let x=-w/2+rail/2;x<=w/2;x+=2.5)box(c,x,h/2,front,rail,h,rail);
    for(let y=.4;y<h;y+=2.5){
      box(c,0,y,front,w,rail,rail);
      for(const s of [-1,1])box(c,s*(w-rail)/2,y,0,rail,rail,d);
    }
    for(const s of [-1,1]){
      box(c,s*(w-rail)/2,h/2,-front,rail,h,rail);
      box(c,0,h/2+s*(h-rail)/2,front,w,rail,rail);
    }
  }else if(form==='niche-fittings'){
    for(const x of [-w*.24,w*.24]){
      const head=new THREE.CylinderGeometry(4.4,4.4,d,20);
      head.rotateX(Math.PI/2);add(head,'#c7c6ba',x,h*.62,0);
      box('#ccc6b6',x+1,2.4,.15,1.5,4.8,1,.2,-.20);
    }
  }
}
