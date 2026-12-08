import data from './photofits.json';
import { economicalBanquet, economicalLounge, economicalSupper, economicalWorkshop } from './description';
import { layouts } from './layouts';
import { arrangement } from './zones';
import type { Config } from './types';

export type PhotoFit = (typeof data.photos)[number];
export const photographs = data.photos;
export const products: Record<string,{name:string;size:string;url:string}> = data.products;

export function photoConfig(photo:PhotoFit, current:Config):Config {
  let proposed:Config;
  switch(photo.program){
    case 'long': proposed={layout:'long-supper',mode:'photo',angle:photo.angle,evening:false,extended:false,changes:{}};break;
    case 'dinner-new': proposed=economicalSupper('new');break;
    case 'dinner':
    case 'mixed':
      proposed=economicalSupper('used');
      if(photo.program==='mixed')proposed.changes['chair-1-3']='ridberg-used';
      break;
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
  return {...proposed,mode:'photo',angle:photo.angle,evening:false,camera:undefined};
}

// Match what can be seen in this photograph. An edit in a different room has no effect on a kitchen close-up.
function matches(photo:PhotoFit,c:Config):boolean {
  if(c.angle!==photo.angle||c.evening)return false;
  const layout=layouts.find(l=>l.id===c.layout);
  if(!layout)return false;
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
