import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { FurnitureItem } from '$lib/models/types';
import { placedFurnitureY } from '$lib/utils/furnitureElevation';
import { furnitureDepthOffsets } from '$lib/utils/depthOrder';

/** A continuous lighting map makes curved glass, brushed metal and varnish catch the window. */
function roomRadiance(evening:boolean) {
  const width=192,height=96,pixels=new Float32Array(width*height*4);
  const smooth=(value:number)=>THREE.MathUtils.smoothstep(value,0,1);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const latitude=((y+.5)/height-.5)*Math.PI;
    const longitude=((x+.5)/width-.5)*Math.PI*2;
    const west=Math.PI-Math.abs(longitude);
    const window=smooth((.94-west)/.18)*smooth((latitude+.14)/.11)*smooth((.96-latitude)/.13);
    const mullion=west<.022||Math.abs(west-.45)<.014||Math.abs(latitude-.56)<.018?.19:1;
    const wall=evening?.12:.30,ceiling=smooth((latitude-.27)/.54)*(evening?.23:.32);
    const floor=smooth((-latitude-.2)/.67);
    const light=evening?.15:3.4;
    const offset=(y*width+x)*4;
    pixels[offset]=wall+ceiling+floor*.09+window*mullion*light;
    pixels[offset+1]=wall*(evening?.76:.96)+ceiling*(evening?.70:.99)+floor*.035+window*mullion*light*1.04;
    pixels[offset+2]=wall*(evening?.50:.89)+ceiling*(evening?.44:.97)+floor*.01+window*mullion*light*1.12;
    pixels[offset+3]=1;
  }
  const map=new THREE.DataTexture(pixels,width,height,THREE.RGBAFormat,THREE.FloatType);
  map.mapping=THREE.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  return map;
}

export class StudioEnvironment {
  private maps:THREE.WebGLRenderTarget[]=[];
  constructor(renderer:THREE.WebGLRenderer) {
    const pmrem=new THREE.PMREMGenerator(renderer);
    for(const evening of [false,true]){
      const input=roomRadiance(evening);
      this.maps.push(pmrem.fromEquirectangular(input));
      input.dispose();
    }
    pmrem.dispose();
  }
  apply(scene:THREE.Scene,evening:boolean) {
    scene.environment=this.maps[evening?1:0].texture;
    scene.environmentIntensity=evening?.60:.68;
  }
  dispose(scene:THREE.Scene) {
    scene.environment=null;
    this.maps.forEach(map=>map.dispose());
  }
}

function roundedGlass(width:number,height:number,radius:number) {
  const x=width/2,y=height/2,r=Math.min(radius,x,y);
  const face=new THREE.Shape();
  face.moveTo(-x+r,-y);
  face.lineTo(x-r,-y);
  face.absarc(x-r,-y+r,r,-Math.PI/2,0,false);
  face.lineTo(x,y-r);
  face.absarc(x-r,y-r,r,0,Math.PI/2,false);
  face.lineTo(-x+r,y);
  face.absarc(-x+r,y-r,r,Math.PI/2,Math.PI,false);
  face.lineTo(-x,-y+r);
  face.absarc(-x+r,-y+r,r,Math.PI,1.5*Math.PI,false);
  return new THREE.ShapeGeometry(face,20);
}

interface MirrorSurface {mesh:Reflector;zone:'bath'|'entry';reflect:(r:THREE.WebGLRenderer,s:THREE.Scene,c:THREE.Camera)=>void}

/** Capture the furnished room before replacing its surfaces with photographic depth masks. */
export class StudioMirrors{
  readonly group=new THREE.Group();
  private faces:MirrorSurface[]=[];
  private frustum=new THREE.Frustum();
  private viewProjection=new THREE.Matrix4();

  rebuild(items:FurnitureItem[]) {
    this.clear();
    const depthOffsets = furnitureDepthOffsets(items);
    for(const [index,item] of items.entries()){
      if(!['option-wc-mirror','option-entry-mirror'].includes(item.id)||!item.width||!item.depth||!item.height)continue;
      const round=item.customModelId==='lc-mixline',capsule=item.customModelId==='lc-capsule-4060';
      const shallowCabinet=item.customModelId==='lc-prostor-50',cabinet=shallowCabinet||item.customModelId==='lc-argo';
      const geometry=capsule?roundedGlass(item.width-1,item.height-1,item.width/2):
        shallowCabinet?roundedGlass(item.width-1,item.height-1,1.7):
        round?new THREE.CircleGeometry(item.width/2-.65,64):
        new THREE.PlaneGeometry(item.width-(cabinet?1.45:2.6),item.height-(cabinet?1.3:2.6));
      const mesh=new Reflector(geometry,{color:0xb8c0bb,textureWidth:448,textureHeight:448,clipBias:.001,multisample:0});
      // The glass and its frame must use the same depth bias as the exported furniture.
      // Otherwise the grey backing can win the depth test in front of the reflection.
      Object.assign(mesh.material, depthOffsets[index]);
      const turn=item.rotation*Math.PI/180,offset=item.depth/2+(cabinet?.20:.13);
      mesh.rotation.y=Math.PI-turn;
      mesh.position.set(item.position.x+Math.sin(turn)*offset,placedFurnitureY(item)+(round?item.width:item.height)/2,item.position.y-Math.cos(turn)*offset);
      mesh.matrixAutoUpdate=false;
      mesh.updateMatrix();
      // Reflector accepts only the first three arguments, independently of the mesh render hook signature.
      const capture=mesh.onBeforeRender.bind(mesh) as MirrorSurface['reflect'];
      mesh.onBeforeRender=()=>{};
      this.faces.push({mesh,zone:item.id==='option-wc-mirror'?'bath':'entry',reflect:capture});
      this.group.add(mesh);
    }
  }

  update(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,photo:boolean,shotId:string,overview:boolean){
    this.group.visible=!overview;
    if(overview||!this.faces.length)return;
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    this.frustum.setFromProjectionMatrix(this.viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    // Mirrors are in separate rooms. Omit their faces during capture to avoid recursive passes.
    this.group.visible=false;
    try{
      for(const face of this.faces){
        const inBath=shotId==='bath'||shotId.startsWith('bath-');
        face.mesh.visible=(!photo||(inBath?face.zone==='bath':face.zone!=='bath'))&&this.frustum.intersectsObject(face.mesh);
        if(face.mesh.visible)face.reflect(renderer,scene,camera);
      }
    }finally{this.group.visible=true;}
  }

  private clear(){
    for(const {mesh} of this.faces){mesh.removeFromParent();mesh.geometry.dispose();mesh.dispose();}
    this.faces=[];
  }
  dispose(){this.clear();this.group.removeFromParent();}
}
