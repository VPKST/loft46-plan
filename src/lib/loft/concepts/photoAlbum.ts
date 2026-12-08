import { asset } from '$app/paths';
import data from './photofits.json';
import { economicalBanquet, economicalLounge, economicalSupper, economicalWorkshop } from './description';
import { layouts } from './layouts';
import { arrangement } from './zones';
import { selectedStorage, storagePhotoForeground } from './wallStorage';
import type { Config, TreePaint } from './types';

export type PhotoFit = (typeof data.photos)[number];
export const photographs = data.photos;
export const products: Record<string,{name:string;size:string;url:string}> = data.products;

export function photoURL(photo:PhotoFit,thumb=false){
  const filename='loft/concepts/photos/'+(thumb?'thumbs/':'')+photo.id+'.webp';
  return asset(filename as 'loft/concepts/photos/kitchen.webp')+'?v='+data.revision;
}

export function photoConfig(photo:PhotoFit, current:Config):Config {
  let proposed:Config;
  switch(photo.program){
    case 'storage': {
      const currentLayout=layouts.find(item=>item.id===current.layout)!;
      proposed=storagePhotoForeground(currentLayout)?{...current,layout:'extend-bench',extended:false,changes:{}}:{...current,changes:{...current.changes}};
      break;
    }
    case 'long': proposed={layout:'long-supper',mode:'photo',angle:photo.angle,evening:false,extended:false,changes:{}};break;
    case 'dinner-new': proposed=economicalSupper('new');break;
    case 'dinner':
    case 'mixed':
      proposed=economicalSupper('used');
      if(photo.program==='mixed')proposed.changes['chair-1-3']='ridberg-used';
      break;
    case 'heat':
    case 'banquet': proposed=economicalBanquet();break;
    case 'lounge': proposed=economicalLounge();break;
    case 'work': proposed=economicalWorkshop();break;
    default: {
      const changes={...current.changes};
      proposed={...current,changes};
      if(photo.program==='buffet'){
        proposed.niche='buffet';
        Object.assign(changes,{'niche-buffet':'credo110','niche-jug':'none','niche-napkins':'none'});
        if(changes['entry-mirror']==='mirror-niche'||(!changes['entry-mirror']&&layouts.find(l=>l.id===current.layout)?.entry==='niche'))changes['entry-mirror']='mirror-vertical';
      }
      if(photo.program==='kitchen'||photo.program==='buffet')Object.assign(changes,{'kitchen-microwave':'tesler-2035','kitchen-kettle':'qcooker','kitchen-board':'none','kitchen-jug':'none','kitchen-plinth':'kick-pine'});
      if(photo.program==='entry')Object.assign(changes,{'entry-shoes':'shoe-iron-two','entry-mirror':'mirror-vertical','entry-hooks':'hooks5'});
      if(photo.program==='wash')Object.assign(changes,{'wc-mirror':'mixline','wc-pipes':'screen-pipes','wc-drain':'screen-drain','wc-supply':'screen-supply','wc-boiler':'screen-boiler'});
    }
  }
  const showTrees=treeAngles.has(photo.angle);
  const trees=showTrees?(photo.trees??'full') as TreePaint:current.trees;
  const heatGuards=heatAngles.has(photo.angle)?Boolean(photo.guards):current.heatGuards;
  const nicheGrille=nicheAngles.has(photo.angle)?photo.grille!==false:current.nicheGrille;
  const storage=photo.program==='storage'?photo.storage:selectedStorage(current);
  if(storage && storage!=='none')proposed.changes['hall-storage']=storage;
  else delete proposed.changes['hall-storage'];
  return {...proposed,trees,heatGuards,nicheGrille,mode:'photo',angle:photo.angle,evening:false,camera:undefined};
}

const treeAngles=new Set(['bench-front','bench-wide','kitchen-wide','tree-door','from-entry','entry']);
const heatAngles=new Set(['heaters','window-table','window-close','window-wide']);
const nicheAngles=new Set(['niche','kitchen-wide','from-entry']);

// The angle rail is a lightweight navigation aid. A room-specific finish takes precedence.
export function previewForAngle(angle:string,c:Config):PhotoFit {
  const options=photographs.filter(p=>p.angle===angle);
  if(angle==='storage-wall')return options.find(p=>p.storage===selectedStorage(c))??options[0];
  const matching=options.filter(p=>(!treeAngles.has(angle)||(p.trees??'full')===(c.trees??'full'))
    &&(!heatAngles.has(angle)||Boolean(p.guards)===Boolean(c.heatGuards))
    &&(!nicheAngles.has(angle)||(p.grille!==false)===(c.nicheGrille!==false)));
  return matching.find(p=>angle==='kitchen-wide'&&p.program===(c.niche??layouts.find(l=>l.id===c.layout)?.niche))??matching[0]??options[0];
}

// Match what can be seen in this photograph. An edit in a different room has no effect on a kitchen close-up.
function matches(photo:PhotoFit,c:Config):boolean {
  if(c.angle!==photo.angle||c.evening)return false;
  if(treeAngles.has(c.angle)&&(photo.trees??'full')!==(c.trees??'full'))return false;
  if(heatAngles.has(c.angle)&&Boolean(photo.guards)!==Boolean(c.heatGuards))return false;
  if(nicheAngles.has(c.angle)&&(photo.grille!==false)!==(c.nicheGrille!==false))return false;
  if(photo.program==='heat')return !c.shaded;
  const layout=layouts.find(l=>l.id===c.layout);
  if(!layout)return false;
  if(photo.program==='storage')return photo.storage===selectedStorage(c)&&!storagePhotoForeground(layout);
  const program=photo.program;
  const dining=['dinner','dinner-new','mixed','banquet','work','long'].includes(program);
  const target=photoConfig(photo,c);
  if(dining&&(target.layout!==c.layout||c.extended))return false;
  if((program==='banquet'||program==='long')&&c.shaded)return false;
  if(['lounge','buffet','work'].includes(program)&&(c.niche??layout.niche)!==(target.niche??layout.niche))return false;
  const visible=(key:string)=>{
    if(program==='kitchen')return key.startsWith('kitchen-');
    if(program==='buffet')return key.startsWith('niche-')||key.startsWith('kitchen-');
    if(program==='lounge')return key==='niche-sofa'||key==='niche-chair';
    if(program==='wash')return photo.angle==='bath'?['wc-mirror','wc-drain','wc-supply'].includes(key):key===(photo.angle==='bath-boiler'?'wc-boiler':'wc-pipes');
    if(program==='entry')return key.startsWith('entry-');
    if(program==='work')return /^(chair-|table-|niche-host|niche-desk)/.test(key);
    if(program==='banquet'||program==='long')return /^(chair-|table-|window-)/.test(key)||key==='cushion'||key==='settings'||key==='drinkware';
    return /^(chair-[12]-|table-[12]$)/.test(key)||key==='base'||key==='cushion'||key.startsWith('setting-')||key.startsWith('drink-');
  };
  const expectedLayout=layouts.find(l=>l.id===target.layout)!;
  const selected=(l:typeof layout,choice:Config)=>new Map(arrangement(l,choice).places.filter(p=>visible(p.key)).map(p=>[p.key,p.hidden?'none':p.piece.id]));
  const a=selected(layout,c),b=selected(expectedLayout,target);
  return a.size===b.size&&Array.from(a).every(([key,id])=>b.get(key)===id);
}

export function matchingPhoto(c:Config,id:string|null) {
  const preferred=photographs.find(p=>p.id===id);
  if(preferred&&matches(preferred,c))return preferred;
  return photographs.find(p=>p.angle===c.angle&&matches(p,c))??null;
}
