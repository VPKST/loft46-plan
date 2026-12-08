import { studioDoor, washbasin, sinkFeed } from './roomFixtures';
import { asset } from '$app/paths';
import { publishedLoft } from '$lib/loft/published';
import { readProject } from '$lib/utils/projectValidation';
import { webToNative } from '$lib/utils/projectPackageBridge';
import type { Project, CustomModelDef, FurnitureItem } from '$lib/models/types';
import type { Config, Layout, Niche, Placement } from './types';
import { layouts } from './layouts';
import { roomTitle, roomDescription, readPreset } from './description';
import { shots } from './shots';
import { pieceById } from './pieces';
import { cameraParam, readCamera } from './cameraLink';

export const initialConfig = ():Config => ({layout:layouts[0].id,angle:'window-wide',mode:'photo',evening:false,extended:false,changes:{}});
export function readSelection(q:URLSearchParams):Config{
  const id=q.get('layout'),v=q.get('angle'),m=q.get('mode');
  const preset=readPreset(q.get('preset'));
  const c=preset&&(!id||id===preset.layout)?preset:initialConfig();
  if(layouts.some(l=>l.id===id)) c.layout=id!;
  if(shots.some(s=>s.id===v)) c.angle=v!;
  if(m==='photo'||m==='3d'||m==='plan')c.mode=m;
  if(c.mode==='3d')c.camera=readCamera(q.get('cam'));
  if(c.mode==='plan' && q.get('guests')==='2')c.entryGuests=true;
  c.evening=q.get('light')==='evening';c.extended=q.get('open')==='1';c.shaded=q.get('shade')==='1';
  const niche=q.get('corner');
  if(niche && ['lounge','buffet','portrait','work'].includes(niche))c.niche=niche as Niche;
  for(const [key,val] of q) if(key.startsWith('p.') && /^[a-z0-9-]{1,35}$/.test(key.slice(2)) && (Object.hasOwn(pieceById,val)||val==='none')) c.changes[key.slice(2)]=val;
  return c;
}
export function selectionParams(c:Config){
  const q=new URLSearchParams({layout:c.layout,angle:c.angle,mode:c.mode});
  if(c.evening)q.set('light','evening');if(c.extended)q.set('open','1');if(c.shaded)q.set('shade','1');
  if(c.niche)q.set('corner',c.niche);
  if(c.mode==='plan' && c.entryGuests)q.set('guests','2');
  const camera=c.mode==='3d'&&c.camera?cameraParam(c.camera):undefined;
  if(camera)q.set('cam',camera);
  Object.keys(c.changes).sort().forEach(k=>q.set('p.'+k,c.changes[k]));return q;
}
let room:Promise<Project>|undefined, catalog:Promise<CustomModelDef[]>|undefined;
const bytes=new Map<string,Promise<string>>();
export function baseRoom(){return room??=publishedLoft().catch(e=>{room=undefined;throw e;});}
async function definitions(){return catalog??=fetch(asset('loft/concepts/models/catalog.json')).then(async r=>{if(!r.ok)throw Error('Не удалось загрузить каталог моделей');return await r.json() as CustomModelDef[];}).catch(e=>{catalog=undefined;throw e;});}
async function encodedAsset(name:string){
  let pending=bytes.get(name);
  if(!pending){
    pending=fetch(asset(('loft/concepts/models/'+name) as 'loft/concepts/models/catalog.json')).then(async r=>{
      if(!r.ok)throw Error('Не удалось загрузить '+name);
      const data=new Uint8Array(await r.arrayBuffer());let binary='';
      for(let i=0;i<data.length;i+=16000)binary+=String.fromCharCode(...data.subarray(i,i+16000));
      return btoa(binary);
    }).catch(e=>{bytes.delete(name);throw e;});bytes.set(name,pending);
  }
  return pending;
}
export async function makeConcept(layout:Layout,c:Config,places:Placement[]){
  const [base,defs]=await Promise.all([baseRoom(),definitions()]);const project:Project=structuredClone(base);
  const pkg=project.projectPackage!;
  const floor=project.floors[0];
  floor.doors=floor.doors.map(studioDoor);
  floor.furniture=floor.furniture.filter(item=>!['entry-slats-two','entry-mirror'].includes(item.id));
  const visible = places.filter(item => !item.hidden);
  const unique=new Set(visible.map(p=>'lc-'+p.piece.id));
  const fixedModels:Record<string,string>={'olive-sink':'existing-kitchen','upper-cupboard':'existing-upper','fridge':'existing-tall','kitchen-backsplash':'existing-splash',
    'bath-vanity':'existing-vanity','wc-west':'existing-clay-end','wc-east':'existing-clay-end','wc-south':'existing-clay-side','wc-door-lining':'existing-clay-door'};
  for(const id of [...Object.values(fixedModels),'existing-service-tile','existing-wc-feed','existing-wc-vent','existing-vanity-feed'])unique.add('lc-'+id);
  const models=defs.filter(d=>unique.has(d.id));
  if(models.length!==unique.size)throw Error('Одной из моделей нет в каталоге');
  const sources=await Promise.all(models.map(d=>encodedAsset(d.assetName)));
  models.forEach((d,i)=>{project.customModels!.push(d);pkg.assets['assets/'+d.assetName]=sources[i];project.attachmentNames??={};project.attachmentNames[d.assetName]=d.name+'.glb';});
  for(const item of floor.furniture){
    if(item.id==='bath-vanity'){
      item.position={x:washbasin.x,y:washbasin.y};
      item.width=washbasin.width;item.depth=washbasin.depth;
    }
    if(item.id==='wc-ceiling')item.color='#b87347';
    const fixed=fixedModels[item.id];
    if(fixed){
      item.customModelId='lc-'+fixed;
      if(pieceById[fixed].note)item.details={...item.details,note:pieceById[fixed].note};
      item.height=pieceById[fixed].height;
      if(item.id==='upper-cupboard')item.elevation=125;
      if(item.id==='kitchen-backsplash')delete item.color;
    }
  }
  for(const [id,x,y,width,rotation] of [
    ['kitchen-east-tiles',859.3,320.5,191,90],
    ['kitchen-north-tiles',762,225.7,196,0]
  ] as const){
    floor.furniture.push({id,catalogId:'imported_object',customModelId:'lc-existing-service-tile',sourceCategory:'Оливковая облицовка кухни',
      position:{x,y},width,depth:.8,height:312,rotation,elevation:0,scale:{x:1,y:1,z:1},
      details:{note:pieceById['existing-service-tile'].note}});
  }
  for(const [id,x,y,elevation] of [
    ['existing-wc-feed',853,459,1],
    ['existing-wc-vent',858,504,227],
    ['existing-vanity-feed',sinkFeed.x,sinkFeed.y,sinkFeed.elevation]
  ] as const){
    const a=pieceById[id];
    floor.furniture.push({id,catalogId:'imported_object',customModelId:'lc-'+id,sourceCategory:a.name,
      position:{x,y},rotation:id==='existing-vanity-feed'?0:id==='existing-wc-vent'?270:90,elevation,width:a.width,height:a.height,depth:a.depth,
      scale:{x:1,y:1,z:1},details:{note:a.note}});
  }
  for(const p of visible){const a=p.piece;
    const item:FurnitureItem={id:'option-'+p.key,catalogId:'imported_object',customModelId:'lc-'+a.id,sourceCategory:p.name+' · '+a.name,position:{x:p.x,y:p.y},rotation:p.angle,elevation:p.elevation,width:a.width,height:a.height,depth:a.depth,scale:{x:1,y:1,z:1},details:{note:a.note??a.name}};
    floor.furniture.push(item);
  }
  // An editable copy is keyed by its furnishing choices. Lighting and camera are viewing preferences.
  const signature=JSON.stringify(['studio-3',layout.id,c.extended,Boolean(c.shaded),c.niche??layout.niche,Object.entries(c.changes).sort()]);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature));const short=Array.from(new Uint8Array(hash).slice(0,7),n=>n.toString(16).padStart(2,'0')).join('');
  project.id='loft46-concept-'+short;project.name='Лофт 46 · '+roomTitle(layout,c);project.description=roomDescription(layout,c,places)+' Габариты помещения предварительные. Геометрия предметов — размерная визуализация выбранных исполнений.';
  project.updatedAt=new Date();
  const rebuilt=webToNative(project,pkg.native,pkg.mapping);pkg.native=rebuilt.plan;pkg.mapping=rebuilt.mapping;
  return readProject(project);
}
export function downloadProject(p:Project){
  const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=p.name+'.openplan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
