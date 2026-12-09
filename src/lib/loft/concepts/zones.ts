import { kitchenCounter, washbasin, sinkFeed } from './roomFixtures';
import { dining, footprint } from './placements';
import { pieceById } from './pieces';
import { storageChoices } from './wallStorage';
import type { Config, Layout, Placement } from './types';

const coatHooks = ['hooks5', 'hooks-lemer'];
const entryMirrors = ['mirror-vertical','mirror-horizontal','mirror-niche'];
const hallLights = ['artlight','iwatt24','tdm-warm','alvar24'];


export function arrangement(layout:Layout,choice:Config) {
  const result = dining(layout,choice);
  const niche = choice.niche ?? layout.niche;
  function put(key:string, name:string, options:string[], defaultId:string, x:number,y:number,angle:number,elevation:number,role:string,choiceKey=key) {
    const chosen=choice.changes[choiceKey];
    const selected=options.includes(chosen)?chosen:defaultId;
    const hidden=selected==='none';
    const piece=pieceById[hidden?(defaultId==='none'?options[0]:defaultId):selected];
    const placed:Placement={key,choiceKey,options,name,piece,x,y,angle,elevation,role,hidden};
    result.places.push(placed);
    return placed;
  }
  // Existing entrance trim is on the right as a guest walks in from the façade.
  const mirror=put('entry-mirror','Большое зеркало',entryMirrors,'mirror-'+layout.entry,13.4,222,90,4,'wall');
  if(mirror.piece.id==='mirror-horizontal')Object.assign(mirror,{x:107.5,y:13.6,angle:180,elevation:104});
  if(mirror.piece.id==='mirror-niche')Object.assign(mirror,{x:855.3,y:111,angle:270,elevation:7});
  for(const [i,x] of [74,146].entries()){
    put('entry-hook-'+i,'Вешалки на правой стене',coatHooks,'hooks5',x,270,0,124,'wall','entry-hooks');
  }
  const rack=put('entry-shoes','Обувница или пенал', ['shoe-metal','shoe-iron-two','shoe-rusa','shoe-closed','shoe-budget','arnika'],'shoe-metal',103,252,0,0,'entry');
  rack.y=270-rack.piece.depth/2;
  if(rack.piece.form==='two-tier')rack.pullY=-(30-rack.piece.depth);
  if(rack.piece.form==='five-tier'){
    Object.assign(rack,{x:112,y:13.6+rack.piece.depth/2,angle:180,pullY:30-rack.piece.depth});
  }
  if(rack.piece.form==='closed')rack.pullY=-25;
  if(rack.piece.kind==='wardrobe'){
    Object.assign(rack,{x:180,y:31,angle:180,pullY:40});
    put('entry-shoes-spare','Полки под крючками',['shoe-metal'],'shoe-metal',99,253,0,0,'entry');
    if(mirror.piece.id==='mirror-horizontal')result.issues.push('Пенал закрывает край горизонтального зеркала на северной стене тамбура.');
  }
  const changing=put('entry-stool','Место для переобувания',['stool-jer','saleev'],'stool-jer',175,248,0,0,'entry');
  changing.x=201-changing.piece.width/2;
  // North wall facing the hall, with the entrance return on the left and the clay alcove on the right.
  const storage = put('hall-storage','Хранение между тамбуром и нишей',Object.keys(storageChoices),'none',431,0,180,0,'storage');
  if (!storage.hidden) {
    const id=storage.piece.id, stepped=id==='ash198'||id==='ash198-inside';
    const secondaries=stepped?['albert159','albert115']:['used-walnut80','maple185'].includes(id)?[id]:[];
    const width=storage.piece.width+secondaries.reduce((w,s)=>w+pieceById[s].width,0);
    let left=431-width/2;
    for(const [index,part] of [id,...secondaries].entries()){
      const piece=pieceById[part];
      const unit=index===0?storage:{...storage,key:index===1?'hall-storage-right':'hall-storage-end',name:piece.name,piece};
      unit.x=left+piece.width/2;unit.y=12+piece.depth/2;left+=piece.width;
      unit.pullY=piece.kind==='shelf'?0:stepped?piece.width:id==='triumph-low'?36:piece.width/2;
      if(index)result.places.push(unit);
    }
    if(id==='ash198-inside'){
      const chair=pieceById['nika-folded'];
      for(let index=0;index<3;index++)put('stored-chair-'+index,'Запасной складной стул '+(index+1),[chair.id],chair.id,storage.x,
        15+chair.depth/2+index*(chair.depth+.7),180,44,'finish');
    }
  }
  if(niche==='lounge'){
    const sofa=put('niche-sofa','Диван в нише',['sofa-rimus','nasteka-used','favorit-used','sofa-hippo','sofa-mix'],'sofa-rimus',815,85,270,2,'niche');
    sofa.x=852-sofa.piece.depth/2;
    const arm=put('niche-chair','Кресло в нише',['lounge-chenille','moroko-used','lounge-sibir','arm-smart'],'lounge-chenille',708,53,180,2,'niche');
    arm.y=15+arm.piece.depth/2;
  } else if(niche==='buffet'){
    const cart=put('niche-buffet','Стол для подачи',['credo110','gg120','brown120-used','bari'],'credo110',815,110,270,2,'niche');
    cart.x=852-cart.piece.depth/2;
    const level=cart.piece.height+2.2;
    const tray=put('niche-tray','Поднос или доска для подачи',['tray-bamboo','board-vetta'],'tray-bamboo',cart.x-6,cart.y-19,270,level,'finish');
    put('niche-bowl','Салатник на буфете',['diwali'],'diwali',cart.x-6,cart.y-19,270,level+(tray.piece.id==='board-vetta'?.9:.81),'finish');
    put('niche-jug','Кувшин на буфете',['jug-archimed','none'],'none',cart.x+13,cart.y-22,90,level,'finish');
    put('niche-napkins','Салфетница на буфете',['napkin-compact','napkin-diamond','none'],'none',cart.x,cart.y+Math.min(41,cart.piece.width/2-5),0,level,'finish');
    for(const [i,y] of [3,17].entries()){
      put('niche-cup-'+i,'Чашки на кофейном столе',['ami-mugs'],'ami-mugs',cart.x-14,cart.y+y,270,level,'finish');
    }
    put('niche-plant','Зелень на буфете',['plant-wood','pot-carol'],'pot-carol',cart.x+6,cart.y+17,0,level,'finish');
  } else if(niche==='work'){
    const desk=put('niche-desk','Стол ведущего',['traversi','credo110'],'traversi',801,83,270,2,'niche');
    desk.x=852-desk.piece.depth/2;
    const chair=put('niche-host','Стул ведущего',['white4','gemlux2','dial2','astrea2','chill4','monti-used','markus-used','vienna-used','ridberg-used','chloe-used','mareon-mint'],'white4',0,desk.y,270,2,'niche');
    chair.x=desk.x-desk.piece.depth/2-chair.piece.depth/2-2;
  } else {
    const base=put('niche-plinth','Подставка для растения',['low-plant'],'low-plant',822,36,0,2,'niche');
    put('niche-plant','Зелень в фотонише',['plant-wood','pot-carol'],'plant-wood',base.x,base.y,0,base.piece.height+2,'finish');
  }
  const nicheLight = put('niche-lamp','Дополнительный свет в нише',
    ['floor-sand','maple-wall','none'], niche==='lounge'||niche==='portrait'?'floor-sand':'maple-wall', 824,181,0,2,'niche');
  if (nicheLight.piece.kind === 'walllamp') {
    Object.assign(nicheLight, { x:858-nicheLight.piece.depth/2, y:176, angle:270, elevation:168, role:'wall' });
  }
  if(mirror.piece.id==='mirror-niche'){
    for(const obj of result.places.filter(p=>!p.hidden&&p.role==='niche')){
      const f=footprint(obj);
      if(f.x+f.w/2>773&&f.y+f.h/2>76&&f.y-f.h/2<146) {
        result.issues.push('Перед ростовым зеркалом в нише стоит '+obj.name.toLowerCase()+'. Для фотографии нужен свободный подход.');
        break;
      }
    }
  }
  const leftEdge=kitchenCounter.y-kitchenCounter.width/2;
  const microwave=put('kitchen-microwave','СВЧ слева от мойки',['tesler-2035','microwave-green','microwave-white','none'],
    'tesler-2035',829,leftEdge,270,kitchenCounter.top,'finish');
  microwave.y=leftEdge+2+microwave.piece.width/2;
  put('kitchen-board','Разделочная доска на кухне',['board-vetta','none'],'none',846,328,90,kitchenCounter.top,'finish');
  put('kitchen-jug','Кувшин на кухне',['jug-archimed','none'],'none',817,339,0,kitchenCounter.top,'finish');
  put('kitchen-kettle','Чайник у оливковых фасадов',['qcooker','matrena','kettle-sakura','kettle-olive'],'qcooker',813,320,180,kitchenCounter.top,'finish');
  put('kitchen-plinth','Цоколь под кухонными фасадами',['kick-pine','kick-jade','kick-oak','none'],'kick-pine',803,283,90,0,'finish');

  const boiler=put('wc-boiler','Фасад перед бойлером',['screen-boiler','screen-boiler-slat','boiler-shutters','boiler-perf','none'],'screen-boiler',834,541,270,65,'wall');
  if(['boiler-shutters','boiler-perf'].includes(boiler.piece.id))Object.assign(boiler,{x:828.7,y:540.3,angle:0,elevation:126});
  put('wc-pipes','Панель труб слева от унитаза',['screen-pipes','pipes-milk','pipes-peach','none'],'screen-pipes',851,455.5,270,1.5,'wall');
  const drain=put('wc-drain','Панель под раковиной',['screen-drain','drain-short','drain-plinth','none'],'screen-drain',washbasin.x,535,0,4,'wall');
  if(drain.piece.id==='drain-short')Object.assign(drain,{x:washbasin.x+13.8,y:551,elevation:.3});
  if(drain.piece.id==='drain-plinth')Object.assign(drain,{y:543,elevation:.3});
  put('wc-supply','Подводки сбоку от умывальника',['screen-supply','none'],'screen-supply',sinkFeed.x,559.8,0,sinkFeed.elevation-1,'wall');
  const wallY=563;
  const glass=put('wc-mirror','Над умывальником',['capsule-4060','prostor-50','none'],'none',washbasin.x,wallY,0,114,'wall');
  glass.y=wallY-glass.piece.depth/2;
  const side=put('wc-side','Хранение справа от умывальника',['leron-30','beech-39','none'],'none',694,wallY,0,85,'wall');
  side.y=wallY-side.piece.depth/2;
  if(side.piece.id==='beech-39')side.elevation=118;
  put('wc-floor','Плитка на полу санузла',['bath-sand','bath-gunnar','none'],'none',762,495.3,0,.2,'finish');

  // The approximate ceiling slopes from 400 cm by the glass to 320 cm toward the kitchen.
  const trackX=20;
  const trackHeight=400-80*trackX/659-2;
  for(let i=0;i<2;i++){
    const panel=put('window-'+i,'Полноразмерные шторы',['drape-tailored','none'],
      'drape-tailored',trackX,choice.shaded?(i?484.6:365.4):(i?530:320),90,2,'wall','window-treatment');
    panel.piece={...panel.piece,width:choice.shaded?119.2:28,height:trackHeight-panel.elevation};
  }
  const lights = [[243,352],[435,344],[340,487],[551,475]];
  for(const [i,[x,y]] of lights.entries()){
    const top=400-80*x/659;
    const lamp=put('light-'+(i+1),'Свет над залом '+(i+1),hallLights,layout.hallLamp??(i<2?'iwatt24':'artlight'),x,y,0,0,'wall');
    // Reduce suspension length, retaining the fitting dimensions. Lower rim clears adult height.
    const hang=Math.min(lamp.piece.height,top-221);
    lamp.piece={...lamp.piece,height:hang};
    lamp.elevation=top-hang-1;
  }
  if(choice.heatGuards){
    put('guard-window','Ограждение под окном',['guard-window'],'guard-window',21.5,422,270,5,'guard');
    put('guard-side','Экран на левой стене',['guard-side'],'guard-side',77,548,180,13.5,'guard');
  }
  const singleItems=new Set<string>();
  for(const {piece,hidden} of result.places){
    if(hidden||piece.available!==1)continue;
    if(singleItems.has(piece.id)){
      const label=piece.kind==='chair'?'стул '+piece.name.split(' · ')[0]:'прямоугольный стол 120 × 78 см';
      result.issues.push('У продавца один '+label+'. Выберите для него одно место в этой расстановке.');
      break;
    }
    singleItems.add(piece.id);
  }
  return result;
}
