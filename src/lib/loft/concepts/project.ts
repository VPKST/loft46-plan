import { studioDoor, washbasin, sinkFeed, kitchenCounter } from './roomFixtures';
import { asset } from '$app/paths';
import { publishedLoft } from '$lib/loft/published';
import { readProject } from '$lib/utils/projectValidation';
import { webToNative } from '$lib/utils/projectPackageBridge';
import type { Project, CustomModelDef, FurnitureItem } from '$lib/models/types';
import type { Config, Layout, Placement } from './types';
import { roomTitle, roomDescription } from './description';
import { pieceById } from './pieces';

export { initialConfig, readSelection, selectionParams } from './configUrl';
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
  floor.furniture=floor.furniture.filter(item=>!['entry-slats-one','entry-slats-two','entry-mirror'].includes(item.id));
  const visible = places.filter(item => !item.hidden);
  const unique=new Set(visible.map(p=>'lc-'+p.piece.id));
  const fixedModels:Record<string,string>={'olive-sink':'existing-kitchen','upper-cupboard':'existing-upper','fridge':'existing-tall','kitchen-backsplash':'existing-splash',
    'bath-vanity':'existing-vanity','wc-west':'existing-clay-end','wc-east':'existing-clay-end','wc-south':'existing-clay-side','wc-door-lining':'existing-clay-door'};
  if(visible.some(p=>p.piece.id==='drain-short'||p.piece.id==='drain-plinth'))fixedModels['bath-vanity']='existing-vanity-photo';
  fixedModels['niche-floor']='niche-vinyl';
  fixedModels['tree-mural']='hall-crowns';
  const fittings:[string,number,number,number,number][]=[
    ['existing-wc-feed',853,459,1,90],['existing-wc-vent',858,504,227,270],
    ['existing-vanity-feed',sinkFeed.x,sinkFeed.y,sinkFeed.elevation,0],
    ['niche-fittings',855,188,183,90]
  ];
  if(c.nicheGrille!==false)fittings.push(['niche-access',851.4,188,180.7,90]);
  for(const id of [...Object.values(fixedModels),...fittings.map(f=>f[0])])unique.add('lc-'+id);
  const models=defs.filter(d=>unique.has(d.id));
  if(models.length!==unique.size)throw Error('Одной из моделей нет в каталоге');
  const sources=await Promise.all(models.map(d=>encodedAsset(d.assetName)));
  models.forEach((d,i)=>{project.customModels!.push(d);pkg.assets['assets/'+d.assetName]=sources[i];project.attachmentNames??={};project.attachmentNames[d.assetName]=d.name+'.glb';});
  for(const item of floor.furniture){
    if(item.id==='bath-vanity'){
      item.position={x:washbasin.x,y:washbasin.y};
      item.width=washbasin.width;item.depth=washbasin.depth;
    }
    if(item.id==='olive-sink'){
      item.position={x:kitchenCounter.x,y:kitchenCounter.y};
      item.width=kitchenCounter.width;
    }
    if(item.id==='wc-ceiling')item.color='#b87347';
    const fixed=fixedModels[item.id];
    if(fixed){
      item.customModelId='lc-'+fixed;
      if(item.id==='niche-floor'){
        delete item.color;
        item.elevation=1.8;
        item.sourceCategory='Моющееся ПВХ-покрытие в нише';
      }
      if(item.id==='tree-mural')item.sourceCategory='Три цветных пятна над лавкой';
      if(pieceById[fixed].note)item.details={...item.details,note:pieceById[fixed].note};
      item.height=pieceById[fixed].height;
      if(item.id==='upper-cupboard')item.elevation=kitchenCounter.upperBottom;
      if(item.id==='kitchen-backsplash')delete item.color;
    }
  }
  for(const [id,x,y,elevation,rotation] of fittings){
    const a=pieceById[id];
    floor.furniture.push({id,catalogId:'imported_object',customModelId:'lc-'+id,sourceCategory:a.name,
      position:{x,y},rotation,elevation,width:a.width,height:a.height,depth:a.depth,
      scale:{x:1,y:1,z:1},details:{note:a.note}});
  }
  for(const p of visible){const a=p.piece;
    const item:FurnitureItem={id:'option-'+p.key,catalogId:'imported_object',customModelId:'lc-'+a.id,sourceCategory:p.name+' · '+a.name,position:{x:p.x,y:p.y},rotation:p.angle,elevation:p.elevation,width:a.width,height:a.height,depth:a.depth,scale:{x:1,y:1,z:1},details:{note:a.note??a.name}};
    floor.furniture.push(item);
  }
  // Replacing fixtures can otherwise leave two definitions for every fitted appliance in the export.
  const usedModels=new Set(project.floors.flatMap(f=>f.furniture.map(item=>item.customModelId)));
  const definitionsBefore=project.customModels??[];
  project.customModels=definitionsBefore.filter(d=>usedModels.has(d.id));
  const retainedFiles=new Set(project.customModels.map(d=>d.assetName));
  for(const d of definitionsBefore){
    if(retainedFiles.has(d.assetName))continue;
    delete pkg.assets['assets/'+d.assetName];
    if(project.attachmentNames)delete project.attachmentNames[d.assetName];
  }
  // An editable copy is keyed by its furnishing choices. Lighting and camera are viewing preferences.
  const signature=JSON.stringify(['studio-7',layout.id,c.extended,Boolean(c.shaded),c.niche??layout.niche,Boolean(c.heatGuards),c.nicheGrille!==false,Object.entries(c.changes).sort()]);
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature));const short=Array.from(new Uint8Array(hash).slice(0,7),n=>n.toString(16).padStart(2,'0')).join('');
  project.id='loft46-concept-'+short;project.name='Лофт 46 · '+roomTitle(layout,c);project.description=roomDescription(layout,c,places)+' Габариты помещения предварительные. Геометрия предметов — размерная визуализация выбранных исполнений.';
  project.updatedAt=new Date();
  const rebuilt=webToNative(project,pkg.native,pkg.mapping);pkg.native=rebuilt.plan;pkg.mapping=rebuilt.mapping;
  return readProject(project);
}
export function downloadProject(p:Project){
  const url=URL.createObjectURL(new Blob([JSON.stringify(p,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=p.name+'.openplan.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
}
