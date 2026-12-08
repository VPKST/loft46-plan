import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { Shot } from './types';
import type { FurnitureItem } from '$lib/models/types';
import { StudioEnvironment, StudioMirrors } from './studioLighting';
import { eveningPlate } from './plateLighting';
import { fittedPlinth, kitchenApertures } from './kitchenPlate';
import type { StudioCamera } from './cameraLink';

export interface StudioView {
  shot:Shot; plate:string; photo:boolean; evening:boolean; overview:boolean;
  savedCamera?:StudioCamera; reset?:number;
  onPick?:(id:string)=>void;
  onReady?:(frame:string)=>void;
}
type Polygon = [number,number][];

export function matchCamera(camera:THREE.PerspectiveCamera,controls:OrbitControls,shot:Shot) {
  controls.enableDamping=false;
  controls.update();
  controls.maxPolarAngle=Math.PI-.001;
  camera.near=1.5;
  camera.fov=shot.fov;
  camera.up.set(0,1,0);
  camera.position.fromArray(shot.position);
  controls.target.fromArray(shot.target);
  const forward=controls.target.clone().sub(camera.position).normalize();
  camera.up.applyAxisAngle(forward,-(shot.roll??0)*Math.PI/180);
  camera.clearViewOffset();
  if(shot.shift)camera.setViewOffset(300,400,-shot.shift[0],-shot.shift[1],300,400);
  camera.lookAt(controls.target);
  camera.updateProjectionMatrix();
  controls.update();
  controls.enableDamping=true;
}

// These are the near jambs actually visible on the registered photographs.
// Coordinates are on the same 300 × 400 reference as the camera control points.
const foregroundEdges:Record<string,Polygon[]>={
  'from-entry':[
    [[0,0],[300,0],[300,15],[244,61],[48,62],[13,15],[0,15]],
    [[0,0],[12,14],[48,62],[59.9,65.8],[62.7,400],[0,400]],
    [[300,0],[300,400],[242.5,400],[243.7,61],[278,15]]
  ],
  'window-wide':[[[0,0],[41,0],[40,383],[0,363]]]
};
const fixedMasks=new Set(['hall-bench','brick-end','brick-jamb-a','brick-jamb-b','brick-lintel','olive-sink',
  'upper-cupboard','bath-vanity','bath-toilet','fridge','boiler','hall-mural-wall','niche-back','niche-east','niche-ceiling']);
const isBath=(shot:string)=>shot==='bath'||shot.startsWith('bath-');
const enclosed=(id:string)=>id.startsWith('option-wc-')?'bath':id.startsWith('option-kitchen-')?'kitchen':'';
const fixedBath=new Set(['bath-vanity','bath-toilet','boiler']);
const fixedKitchen=new Set(['olive-sink','fridge','upper-cupboard']);

export class PhotographicView {
  private maps=new Map<string,THREE.Texture>();
  private pending=new Set<string>();
  private recent:string[]=[];
  private activePlate='';
  private plinth='';
  private microwaveInNiche=false;
  private mask=new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:true,side:THREE.DoubleSide});
  private overlays=new Map<string,THREE.Group>();
  private edgeMaterial=new THREE.ShaderMaterial({
    vertexShader:'void main(){gl_Position=vec4(position.xy,-0.9999,1.0);}',
    fragmentShader:'void main(){gl_FragColor=vec4(0.0);}',
    colorWrite:false,depthTest:true,depthWrite:true,side:THREE.DoubleSide
  });
  private shadows=new THREE.Group();
  private feet=new THREE.Group();
  private texture:THREE.CanvasTexture;
  private softShadow:THREE.MeshBasicMaterial;
  private quad=new THREE.PlaneGeometry(1,1);
  private plane=new THREE.PlaneGeometry(870,575.52);
  private receiver=new THREE.ShadowMaterial({opacity:.085,transparent:true,depthWrite:false});
  private exterior?:THREE.Mesh<THREE.PlaneGeometry,THREE.MeshBasicMaterial>;
  private environment?:StudioEnvironment;
  private mirrors=new StudioMirrors();
  private alive=true;

  constructor(private redraw:()=>void) {
    const canvas=document.createElement('canvas');
    canvas.width=canvas.height=96;
    const ctx=canvas.getContext('2d')!,gradient=ctx.createRadialGradient(48,48,2,48,48,47);
    gradient.addColorStop(0,'rgba(39,30,17,.51)');
    gradient.addColorStop(.4,'rgba(39,30,17,.20)');
    gradient.addColorStop(1,'rgba(39,30,17,0)');
    ctx.fillStyle=gradient;
    ctx.fillRect(0,0,96,96);
    this.texture=new THREE.CanvasTexture(canvas);
    this.softShadow=new THREE.MeshBasicMaterial({map:this.texture,transparent:true,depthWrite:false,toneMapped:false});
    const floor=new THREE.Mesh(this.plane,this.receiver);
    floor.receiveShadow=true;
    floor.rotation.x=-Math.PI/2;
    floor.position.set(435,2.1,575.52/2);
    this.shadows.add(floor,this.feet);
    this.shadows.visible=false;
  }

  addExterior(scene:THREE.Scene,renderer:THREE.WebGLRenderer,url:string) {
    this.environment=new StudioEnvironment(renderer);
    const texture=new THREE.TextureLoader().load(url,()=>{if(this.alive)this.redraw();});
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=THREE.MirroredRepeatWrapping;
    texture.repeat.set(4.5,1);
    const material=new THREE.MeshBasicMaterial({map:texture,color:0xffffff,toneMapped:false});
    this.exterior=new THREE.Mesh(new THREE.PlaneGeometry(3000,890),material);
    this.exterior.rotation.y=Math.PI/2;
    this.exterior.position.set(-510,360,360);
    scene.add(this.exterior,this.mirrors.group);
  }

  load(url:string) {
    this.activePlate=url;
    this.recent=[url,...this.recent.filter(key=>key!==url)].slice(0,3);
    this.releaseOldPlates();
    if(this.maps.has(url)||this.pending.has(url))return;
    this.pending.add(url);
    const img=new Image();
    img.onload=()=>{
      this.pending.delete(url);
      if(!this.alive||!this.recent.includes(url))return;
      const day=new THREE.Texture(img);
      day.colorSpace=THREE.SRGBColorSpace;
      day.needsUpdate=true;
      this.maps.set(url,day);
      if(url===this.activePlate)this.redraw();
    };
    img.onerror=()=>{this.pending.delete(url);};
    img.src=url;
  }

  private releaseOldPlates(){
    for(const [key,texture] of this.maps){
      if(this.recent.includes(key.split('#')[0]))continue;
      texture.dispose();
      this.maps.delete(key);
    }
  }

  ready(view:StudioView){
    return !view.photo||this.maps.has(view.plate);
  }

  private textureFor(view:StudioView){
    const day=this.maps.get(view.plate);
    if(!day||!(day.image instanceof HTMLImageElement))return day;
    let baseKey=view.plate;
    let source:HTMLImageElement|HTMLCanvasElement=day.image;
    if((view.shot.id==='kitchen'||kitchenApertures[view.shot.id])&&this.plinth){
      baseKey+='#'+this.plinth;
      let fabric=this.maps.get(baseKey);
      if(!fabric){
        fabric=new THREE.CanvasTexture(fittedPlinth(day.image,this.plinth,view.shot.id));
        fabric.colorSpace=THREE.SRGBColorSpace;
        this.maps.set(baseKey,fabric);
      }
      if(!view.evening)return fabric;
      if(fabric.image instanceof HTMLCanvasElement)source=fabric.image;
    }else if(!view.evening)return day;
    const key=baseKey+'#night';
    let night=this.maps.get(key);
    if(!night){
      night=new THREE.CanvasTexture(eveningPlate(source,view.shot.id));
      night.colorSpace=THREE.SRGBColorSpace;
      this.maps.set(key,night);
    }
    return night;
  }

  canPickAt(shot:string, x:number, y:number){
    const point=new THREE.Vector2(x*300,y*400);
    return !(foregroundEdges[shot]??[]).some(poly=>{
      let inside=false;
      for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const [ax,ay]=poly[i],[bx,by]=poly[j];
        if((ay>point.y)!==(by>point.y) && point.x<(bx-ax)*(point.y-ay)/(by-ay)+ax)inside=!inside;
      }
      return inside;
    });
  }

  private shadowPatch(x:number,z:number,width:number,depth:number,angle:number){
    const patch=new THREE.Mesh(this.quad,this.softShadow);
    patch.rotation.set(-Math.PI/2,-angle,0,'YXZ');
    patch.scale.set(width,depth,1);
    patch.position.set(x,2.35,z);
    patch.renderOrder=1;
    this.feet.add(patch);
  }

  contacts(scene:THREE.Object3D,items:FurnitureItem[]) {
    this.plinth=items.find(i=>i.id==='option-kitchen-plinth')?.customModelId?.replace(/^lc-/,'')??'';
    this.microwaveInNiche=items.find(i=>i.id==='option-kitchen-stand')?.customModelId==='lc-mw-stand';
    this.mirrors.rebuild(items);
    this.feet.clear();
    for(const o of items){
      if(!o.id.startsWith('option-')||(o.elevation??0)>8||!o.width||!o.depth||/mat|base|cushion/.test(o.id))continue;
      const angle=o.rotation*Math.PI/180;
      this.shadowPatch(o.position.x,o.position.y,o.width*1.2,o.depth*1.17,angle);
      if(!/option-(chair-|table-)/.test(o.id))continue;
      const c=Math.cos(angle),s=Math.sin(angle);
      for(const u of [-.40,.40])for(const v of [-.37,.37]){
        const x=u*o.width,z=v*o.depth;
        this.shadowPatch(o.position.x+c*x-s*z,o.position.y+s*x+c*z,9,10,angle);
      }
    }
    scene.add(this.shadows);
  }

  private foreground(shot:string):THREE.Group|undefined {
    const polys=foregroundEdges[shot];
    if(!polys)return;
    const existing=this.overlays.get(shot);
    if(existing)return existing;
    const group=new THREE.Group();
    for(const points of polys){
      const shape=new THREE.Shape(points.map(([x,y])=>new THREE.Vector2(x/150-1,1-y/200)));
      const mesh=new THREE.Mesh(new THREE.ShapeGeometry(shape),this.edgeMaterial);
      mesh.frustumCulled=false;
      mesh.renderOrder=-15;
      group.add(mesh);
    }
    this.overlays.set(shot,group);
    return group;
  }

  draw(renderer:THREE.WebGLRenderer,scene:THREE.Scene,camera:THREE.PerspectiveCamera,group:THREE.Group,view:StudioView) {
    this.environment?.apply(scene,view.evening);
    if(this.exterior){
      this.exterior.visible=!view.overview;
      this.exterior.material.color.setHex(view.evening?0x394659:0xf2f5f2);
    }
    this.mirrors.update(renderer,scene,camera,view.photo,view.shot.id,view.overview);
    const tex=view.photo?this.textureFor(view):undefined;
    if(!tex){renderer.render(scene,camera);return;}
    const background=scene.background,fog=scene.fog,restores:(()=>void)[]=[];
    const near=view.shot.id,service=isBath(near)?'bath':near==='kitchen'?'kitchen':'';
    const opening=kitchenApertures[near];
    const localClipping=renderer.localClippingEnabled;
    const edited=new Set<THREE.Material>();
    let aperturePlanes:THREE.Plane[]|undefined;
    function behindJamb(obj:THREE.Object3D){
      if(!opening)return;
      if(!aperturePlanes){
        camera.updateMatrixWorld();
        const rays=opening.map(([x,y])=>new THREE.Vector3(x/150-1,1-y/200,.5).unproject(camera));
        const mid=rays.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).multiplyScalar(.25);
        aperturePlanes=rays.map((a,i)=>{
          const plane=new THREE.Plane().setFromCoplanarPoints(camera.position,a,rays[(i+1)%4]);
          return plane.distanceToPoint(mid)<0?plane.negate():plane;
        });
      }
      renderer.localClippingEnabled=true;
      obj.traverse(child=>{
        if(!(child instanceof THREE.Mesh))return;
        for(const m of Array.isArray(child.material)?child.material:[child.material]){
          if(edited.has(m))continue;
          edited.add(m);
          const prev=m.clippingPlanes,color=m.color?.clone();
          m.clippingPlanes=aperturePlanes;
          m.color?.multiplyScalar(.28);
          restores.push(()=>{m.clippingPlanes=prev;if(color)m.color.copy(color);});
        }
      });
    }
    const hide=(o:THREE.Object3D)=>{
      if(!o.visible)return;
      o.visible=false;
      restores.push(()=>{o.visible=true;});
    };
    const maskObject=(root:THREE.Object3D)=>{
      root.traverse(obj=>{
        if(!(obj instanceof THREE.Mesh))return;
        const material=obj.material,order=obj.renderOrder,cast=obj.castShadow;
        obj.material=this.mask;
        obj.castShadow=false;
        obj.renderOrder=-5;
        restores.push(()=>{obj.material=material;obj.renderOrder=order;obj.castShadow=cast;});
      });
    };
    const front=this.foreground(near);
    try{
      scene.background=tex;
      scene.fog=null;
      for(const obj of scene.children){
        if(obj!==group&&obj!==this.shadows&&obj!==this.mirrors.group&&!(obj instanceof THREE.Light)&&obj.type!=='Camera'
          &&obj.children.every(child=>!(child instanceof THREE.Light)))hide(obj);
      }
      this.shadows.visible=!service;
      for(const obj of group.children){
        const id:string|undefined=obj.userData.pick?.id;
        if(id?.startsWith('option-')){
          if(id==='option-kitchen-plinth'){hide(obj);continue;}
          const zone=this.microwaveInNiche&&(id==='option-kitchen-stand'||id==='option-kitchen-microwave')?'':enclosed(id);
          if(service&&zone!==service || !service&&(zone==='bath'||zone==='kitchen'&&!opening))hide(obj);
          else if(!service&&zone==='kitchen')behindJamb(obj);
          continue;
        }
        if(near==='from-entry'&&(obj.userData.studioWall==='entry-side'||id?.startsWith('brick-'))){
          // The photographic jamb is closer than any hall furnishing. Its traced opening supplies this mask.
          hide(obj);continue;
        }
        if(obj.userData.studioWall){maskObject(obj);continue;}
        if(id && fixedMasks.has(id)){
          if(service==='bath'&&!fixedBath.has(id)||service==='kitchen'&&!fixedKitchen.has(id))hide(obj);
          else maskObject(obj);
        }else hide(obj);
      }
      if(front)scene.add(front);
      renderer.render(scene,camera);
    }finally{
      front?.removeFromParent();
      this.shadows.visible=false;
      for(const restore of restores)restore();
      renderer.localClippingEnabled=localClipping;
      scene.background=background;
      scene.fog=fog;
    }
  }

  dispose(scene:THREE.Scene) {
    this.alive=false;
    this.environment?.dispose(scene);
    this.mirrors.dispose();
    if(this.exterior){
      this.exterior.removeFromParent();
      this.exterior.geometry.dispose();
      this.exterior.material.map?.dispose();
      this.exterior.material.dispose();
    }
    this.shadows.removeFromParent();
    this.shadows.clear();
    this.feet.clear();
    this.maps.forEach(t=>t.dispose());
    this.overlays.forEach(group=>group.traverse(o=>{if(o instanceof THREE.Mesh)o.geometry.dispose();}));
    this.mask.dispose();this.edgeMaterial.dispose();this.quad.dispose();this.plane.dispose();
    this.receiver.dispose();this.softShadow.dispose();this.texture.dispose();
  }
}
