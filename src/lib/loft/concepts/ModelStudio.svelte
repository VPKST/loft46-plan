<script lang="ts">
  import { onMount, tick, untrack, type Component } from 'svelte';
  import { asset, resolve } from '$app/paths';
  import { replaceState } from '$app/navigation';
  import { page } from '$app/state';
  import type { Project } from '$lib/models/types';
  import { loadProject } from '$lib/stores/project';
  import { layouts } from '$lib/loft/concepts/layouts';
  import { nicheNames, roomTitle, roomDescription, economicalSupper, economicalBanquet, economicalWorkshop, economicalLounge } from '$lib/loft/concepts/description';
  import { shots } from '$lib/loft/concepts/shots';
  import { pieceById } from '$lib/loft/concepts/pieces';
  import { arrangement } from '$lib/loft/concepts/zones';
  import { shellGeometry, measureRoute, changingGuests, storageApproach } from '$lib/loft/concepts/clearance';
  import { selectedStorage, storageChoices } from './wallStorage';
  import { itemOptions, fitIssue, validSelection } from '$lib/loft/concepts/selection';
  import { baseRoom, initialConfig, selectionParams, makeConcept, downloadProject } from '$lib/loft/concepts/project';
  import { previewForAngle,photoURL } from './photoAlbum';
  import type { Config, Niche } from '$lib/loft/concepts/types';
  import type { StudioView } from '$lib/loft/concepts/photographicView';
  import type { StudioCamera } from '$lib/loft/concepts/cameraLink';
  import InstallationDetails from '$lib/loft/concepts/InstallationDetails.svelte';
  import PlanComparison from '$lib/loft/concepts/PlanComparison.svelte';
  let { config, onPhoto }:{config:Config;onPhoto:(value:Config)=>void}=$props();
  let c=$state.raw<Config>(untrack(()=>config)), base=$state.raw<Project|null>(null), project=$state.raw<Project|null>(null);
  type ViewerExports={captureStudioPng:(maxEdge?:number)=>string|undefined;currentStudioCamera:()=>StudioCamera|undefined};
  let Viewer=$state<Component<{presentation?:boolean;studio?:StudioView},ViewerExports>|null>(null);
  let liveViewer=$state<ViewerExports>();
  let mounted=$state(false),loading=$state(true),error=$state(''),status=$state(''),slot=$state('table-1'),overview=$state(false);
  const layout=$derived(layouts.find(l=>l.id===c.layout)??layouts[0]),shot=$derived(shots.find(s=>s.id===c.angle)??shots[0]);
  const modelKey=$derived(JSON.stringify({layout:c.layout,extended:c.extended,shaded:Boolean(c.shaded),niche:c.niche,heatGuards:Boolean(c.heatGuards),nicheGrille:c.nicheGrille!==false,changes:c.changes}));
  const result=$derived(arrangement(layout,c)), shell=$derived(base?shellGeometry(base.floors[0]):null);
  const storageGap=$derived(shell?storageApproach(shell,result.places):null);
  const route=$derived(shell?measureRoute(shell,result.places):null);
  const guests=$derived(shell?changingGuests(shell,result.places):[]);
  const guestRoute=$derived(shell&&guests.length?measureRoute(shell,result.places,guests):route);
  const busyEntry=$derived(Boolean(c.entryGuests));
  let cameraReset=$state(0);
  const shownRoute=$derived(c.mode==='plan' && busyEntry ? guestRoute : route);
  const currentTitle=$derived(roomTitle(layout,c));
  const description=$derived(roomDescription(layout,c,result.places));
  let rail=$state<HTMLElement>();
  function itemImage(id:string) {
    const washroomImages:Record<string,string>={'capsule-4060':'ref-capsule','prostor-50':'ref-prostor','leron-30':'ref-leron','beech-39':'ref-shelf','boiler-shutters':'a-boiler','boiler-perf':'b-boiler','drain-short':'drain-open','drain-plinth':'b-basin','pipes-milk':'a-toilet','pipes-peach':'b-toilet','bath-sand':'ref-tech','bath-gunnar':'ref-gunnar'};
    if(washroomImages[id])return asset(('products/washroom-photos/'+washroomImages[id]+'.webp') as 'products/catalog.json');
    return asset(('loft/concepts/items/'+id+'.webp') as 'loft/concepts/items/credo110.webp');
  }
  function painted(value:string){frame=value;}
  async function stepShot(delta:number) {
    const index=shots.findIndex(s=>s.id===shot.id);
    chooseShot(shots[(index+delta+shots.length)%shots.length].id);
    await tick();
    const active=rail?.querySelector<HTMLElement>('[aria-pressed=true]');
    if(active && rail)rail.scrollTo({left:active.offsetLeft-rail.offsetLeft-rail.clientWidth/2+active.offsetWidth/2,behavior:'smooth'});
  }
  function openPreset(choice:Config,focus:string){
    choice={...choice,mode:c.mode};
    overview=false;slot=focus;
    cameraReset++;update({...choice,shaded:false,entryGuests:false,camera:undefined});
  }
  const extent=$derived(arrangement(layout,{...c,extended:!c.extended}).seats.length);
  const hasExtension=$derived(result.places.some(p=>p.role==='table'&&p.piece.lengthOpen));
  const chairs=$derived(result.places.filter(p=>p.role==='chair'));
  const allSlots=$derived.by(()=>{
    const seen=new Set<string>();
    const slots=result.places.filter(p=>p.role!=='chair'&&p.role!=='storage'&&(p.options?.length!==1)).flatMap(p=>{
      const key=p.choiceKey??p.key;
      if(seen.has(key))return [];
      seen.add(key);
      return [{...p,key}];
    });
    return [...slots,...(chairs.length?[{...chairs[0],key:'chairs',name:'Все обеденные стулья'}]:[]),...chairs];
  });
  const chosen=$derived(allSlots.find(p=>p.key===slot)??allSlots[0]);
  const options=$derived(chosen?itemOptions(chosen).map(id=>pieceById[id]).filter(Boolean):[]);
  const activeItem=$derived(chosen?.hidden?'none':chosen?.piece.id);
  const mayRemove=$derived(chosen?.options?.includes('none')??false);
  const thumbnail=(angle:string)=>photoURL(previewForAngle(angle,c),true);
  let frame=$state('');
  const ready=$derived(!loading && project && frame===[project.id,shot.id,c.mode==='photo',c.evening,overview&&c.mode==='3d'].join('/'));
  function pickFurnishing(key:string){
    const picked=result.places.find(p=>p.key===key);
    if(picked?.role==='storage'){document.getElementById('hall-storage')?.focus();return;}
    const target=picked?.choiceKey??picked?.key;
    if(target&&allSlots.some(p=>p.key===target)){slot=target;status='';}
  }
  const studio=$derived<StudioView>({shot,plate:'',photo:false,evening:c.evening,
    overview:overview&&c.mode==='3d',savedCamera:c.camera,reset:cameraReset,onPick:pickFurnishing,onReady:painted});
  const loose=$derived(result.places.filter(p=>p.role==='niche'&&(p.piece.kind==='armchair'||p.piece.kind==='sofa')).reduce((n,p)=>n+(p.piece.kind==='sofa'?2:1),0));
  const measurements=(id:string)=>{const a=pieceById[id];return a?((a.lengthOpen?a.width+'–'+a.lengthOpen:a.width)+' × '+a.depth+' × '+a.height+' см').replaceAll('.',','):'';};
  let memo=new Map<string,string>();
  function objection(next:Config){
    if(!shell)return '';
    const key=JSON.stringify([next.layout,next.extended,next.niche??null,Boolean(next.heatGuards),next.changes]);if(memo.has(key))return memo.get(key)!;
    const issue=fitIssue(layouts.find(l=>l.id===next.layout)!,next,shell);
    if(memo.size>180)memo.clear();memo.set(key,issue);return issue;
  }
  function update(part:Partial<Config>){
    if(c.mode==='3d'&&!Object.hasOwn(part,'camera')&&!part.mode&&!part.angle){
      const camera=liveViewer?.currentStudioCamera();if(camera)part={...part,camera};
    }
    c={...c,...part};status='';
    if(!mounted)return;
    const url=new URL(location.href);url.search=selectionParams(c).toString();replaceState(url,page.state);
  }
  function chooseLayout(id:string){
    if(!layouts.some(x=>x.id===id))return;
    const storage=selectedStorage(c);
    const changes:Config['changes']=storage==='none'?{}:{'hall-storage':storage};
    const next={...c,layout:id,changes,extended:false,niche:undefined,camera:undefined};
    const conflict=storage==='none'?'':objection(next);
    slot='table-1';overview=false;cameraReset++;
    update(conflict?{...next,changes:{}}:next);
    if(conflict)status='Для этой расстановки стена освобождена. '+conflict;
  }
  function selectItem(id:string){
    const k=chosen.key, changes={...c.changes,[k]:id};
    if(k==='chairs')for(const pk of Object.keys(changes))if(pk.startsWith('chair-'))delete changes[pk];
    const next={...c,changes};const why=objection(next);if(why){status=why;return;}update({changes});
  }
  function blocked(id:string){
    if(!chosen||!shell)return '';
    const changes={...c.changes,[chosen.key]:id};
    if(chosen.key==='chairs')for(const k of Object.keys(changes))if(k.startsWith('chair-'))delete changes[k];
    return objection({...c,changes});
  }
  function chooseShot(id:string){overview=false;cameraReset++;update({angle:id,camera:undefined});}
  function chooseStorage(select:HTMLSelectElement){
    const changes={...c.changes};
    if(select.value==='none')delete changes['hall-storage'];
    else changes['hall-storage']=select.value;
    const why=objection({...c,changes});
    if(why){status=why;select.value=selectedStorage(c);return;}
    overview=false;cameraReset++;
    update({changes,angle:'storage-wall',camera:undefined});
  }
  function switchMode(mode:Config['mode']){if(mode==='photo'){onPhoto(c);return;}overview=false;cameraReset++;update({mode,camera:undefined});}
  function toggleOverview(){overview=!overview;cameraReset++;update({camera:undefined});}
  async function share(){
    if(c.mode==='3d')update({camera:liveViewer?.currentStudioCamera()});
    try{await navigator.clipboard.writeText(location.href);status=c.mode==='3d'?'Ссылка на расстановку и выбранный 3D-ракурс скопирована.':'Ссылка на эту расстановку скопирована.';}
    catch{status=location.href;}
  }
  function snapshot(){
    if(!ready||c.mode==='plan')return;
    const url=liveViewer?.captureStudioPng();
    if(!url)return;
    const a=document.createElement('a');
    a.download='Лофт 46 — '+currentTitle+' — '+(overview?'Общий вид':shot.name)+'.png';
    a.href=url;
    a.click();
  }
  onMount(()=>{
    document.documentElement.lang='ru';mounted=true;
    overview=c.camera?.kind==='orbit'||c.camera?.kind==='walk';
    let active=true;
    void baseRoom().then(p=>{
      if(!active)return;
      const checked=validSelection(layouts.find(l=>l.id===c.layout)!,c,shellGeometry(p.floors[0]));
      if(checked.notice||JSON.stringify(checked.choice.changes)!==JSON.stringify(c.changes))update(checked.choice);
      if(checked.notice)status='Сочетание по ссылке скорректировано. '+checked.notice;
      base=p;memo.clear();
    }).catch(()=>{if(active)error='Не удалось загрузить помещение. Обновите страницу.';});
    return ()=>{active=false;};
  });
  async function exportCurrent(){
    try{downloadProject(c.mode==='3d'&&project?project:await makeConcept(layout,c,result.places));}
    catch{status='Не удалось подготовить файл. Повторите скачивание.';}
  }
  $effect(()=>{
    const key=modelKey;if(!mounted||!base||c.mode!=='3d')return;
    const choice:Config={...initialConfig(),...JSON.parse(key)};
    const l=layouts.find(l=>l.id===choice.layout)!;const a=arrangement(l,choice);let current=true;
    loading=true;error='';
    void Promise.all([makeConcept(l,choice,a.places),import('$lib/components/viewer3d/ThreeViewer.svelte')]).then(([p,m])=>{if(!current)return;Viewer=m.default;loadProject(p);project=p;loading=false;}).catch(e=>{if(current){error=e.message;loading=false;}});
    return ()=>{current=false;};
  });
</script>
<svelte:head><title>Студия расстановок — Лофт 46</title><meta name="description" content="Сравните расстановки лесного лофта, примерьте мебель на фотографии и в редактируемой трёхмерной модели."/></svelte:head>
<main lang="ru" class="studio">
<header><div class="wordmark"><span class="emblem" aria-hidden="true">⌂</span><strong>Лофт 46</strong><span class="studio-name"> / Студия расстановок</span></div><nav aria-label="Разделы лофта"><a href={asset('products/washroom.html')} data-sveltekit-reload>Санузел</a><a href={asset('products/entrance.html')} data-sveltekit-reload>Тамбур зимой</a><a href={asset('products/room.html')} data-sveltekit-reload>Варианты на фото</a><a href={asset('products/index.html')} data-sveltekit-reload>Фото товаров</a><a href={resolve('/view')} data-sveltekit-reload>Исходное помещение ↗</a></nav></header>
<div class="body">
 <section class="visual" aria-label="Примерка мебели">
  <div class="viewbar"><div class="modes" aria-label="Вид"><button class:on={c.mode==='photo'} aria-pressed={c.mode==='photo'} onclick={()=>switchMode('photo')}>Фото</button><button class:on={c.mode==='3d'} aria-pressed={c.mode==='3d'} onclick={()=>switchMode('3d')}>3D</button><button class:on={c.mode==='plan'} aria-pressed={c.mode==='plan'} onclick={()=>switchMode('plan')}>План</button></div><div class="lighttools"><button class="shade-control" aria-pressed={Boolean(c.shaded)} onclick={()=>update({shaded:!c.shaded})}>{c.shaded?'Открыть шторы':'Закрыть шторы'}</button><div class="day"><button class:on={!c.evening} aria-pressed={!c.evening} onclick={()=>update({evening:false})}>День</button><button class:on={c.evening} aria-pressed={c.evening} onclick={()=>update({evening:true})}>Вечер</button></div></div></div>
  <div class="stage" class:planview={c.mode==='plan'} >
   {#if error}<p role="alert">{error} <button onclick={()=>location.reload()}>Повторить</button></p>
   {:else if c.mode==='plan'&&shell&&route}<PlanComparison {shell} places={result.places} seats={result.seats} route={shownRoute??route} guests={busyEntry?guests:[]}/>
   {:else}
     <div class="viewport" class:free={overview&&c.mode==='3d'}>
       {#if c.mode==='3d'&&Viewer&&project}<Viewer presentation={true} {studio} bind:this={liveViewer}/>{/if}
       {#if loading}<span class="loading" role="status">Загружаем мебель…</span>{/if}
     </div>
   {/if}
  </div>
  <div class="caption"><div><strong>{c.mode==='plan'?'Посадка и проходы':overview&&c.mode==='3d'?'Общий вид':shot.name}</strong><small>{c.mode==='3d'?'Перетаскивание и масштабирование':'Предварительные обмеры · размеры в сантиметрах'}</small></div>
  {#if c.mode==='plan'}<button class:checked={busyEntry} aria-pressed={busyEntry} onclick={()=>update({entryGuests:!busyEntry})}>Гости у вешалки · {guests.length}</button>
  {:else if c.mode==='3d'}<button onclick={toggleOverview}>{overview?'К ракурсу':'Вид сверху и прогулка'}</button>{/if}</div>
  <div class="gallerybar"><label for="shot">Ракурс</label><select id="shot" value={shot.id} onchange={e=>chooseShot(e.currentTarget.value)}>{#each shots as s}<option value={s.id}>{s.name} · {s.source}</option>{/each}</select>
   <div class="step"><button aria-label="Предыдущий ракурс" onclick={()=>stepShot(-1)}>‹</button><button aria-label="Следующий ракурс" onclick={()=>stepShot(1)}>›</button></div>
  </div>
  <nav class="shots" aria-label="Ракурсы модели" bind:this={rail}>{#each shots as s}<button class:chosen={c.angle===s.id} aria-pressed={c.angle===s.id} title={s.name} onclick={()=>chooseShot(s.id)}><img src={thumbnail(s.id)} alt="" loading="lazy"/><span>{s.name}</span></button>{/each}</nav>
 </section>
 <aside>
  <label for="layout">Расстановка</label><select id="layout" value={layout.id} onchange={e=>chooseLayout(e.currentTarget.value)}>{#each layouts as l}<option value={l.id}>{l.id===layout.id?currentTitle:l.name}</option>{/each}</select>
  <details class="quick-layouts"><summary>Бюджетные сочетания</summary><div class="preset">
    <button onclick={()=>openPreset(economicalSupper('used'),'chairs')}>Ужин у лавки · стулья б/у</button>
    <button onclick={()=>openPreset(economicalSupper(),'chairs')}>Ужин у лавки · новые стулья</button>
    <button onclick={()=>openPreset(economicalBanquet(),'chairs')}>Банкет у окна · 14 мест</button>
    <button onclick={()=>openPreset(economicalWorkshop(),'niche-host')}>Мастер-класс · 12 участников и ведущий</button>
    <button onclick={()=>openPreset(economicalLounge(),'niche-sofa')}>Разговор · два стола и диван</button>
  </div></details>
  <h1>{currentTitle}</h1><p class="desc">{description}</p>
  <div class="stats"><div><b>{result.seats.length}</b><span>за столами</span></div><div><b>{shownRoute?.width??'…'} <small>см</small></b><span>узкий проход</span></div>{#if loose}<div><b>+{loose}</b><span>в нише</span></div>{/if}</div>
  <div class="doors"><b>{shownRoute?.at??'Проверяем маршрут'}</b><span>{c.mode==='plan'&&busyEntry?'Гости раздеваются у вешалки.':'Тамбур свободен.'} Расчёт до санузла через кухню. Стулья отодвинуты на 30 см, шаг сетки 3 см.</span></div>
  {#if hasExtension}<button class="extend" aria-pressed={c.extended} onclick={()=>{const why=objection({...c,extended:!c.extended});if(why)status=why;else update({extended:!c.extended});}}>{c.extended?'Сложить столы':'Разложить столы'} <span>{extent} мест</span></button>{:else}<p class="fixed-seats">Фиксированная длина столов · {result.seats.length} мест</p>{/if}
  <div class="rule"></div>
  <label for="corner">Назначение ниши</label>
  <select id="corner" class="corner-select" value={c.niche??layout.niche} onchange={e=>{
    const niche=e.currentTarget.value as Niche;
    const next={...c,niche};const why=objection(next);
    if(why){status=why;e.currentTarget.value=c.niche??layout.niche;}else update({niche});
  }}>{#each Object.entries(nicheNames) as [id,name]}<option value={id}>{name}</option>{/each}</select>
  <label for="hall-storage">Хранение между тамбуром и нишей</label>
  <select id="hall-storage" value={selectedStorage(c)} onchange={e=>chooseStorage(e.currentTarget)}>
    {#each ['ash198','ash198-inside','maple185','none'] as id}<option value={id}>{storageChoices[id as keyof typeof storageChoices]}</option>{/each}
    <optgroup label="Ранее — низкие тумбы"><option value="triumph-low">{storageChoices['triumph-low']}</option><option value="used-walnut80">{storageChoices['used-walnut80']}</option></optgroup>
  </select>
  {#if selectedStorage(c)==='ash198'||selectedStorage(c)==='ash198-inside'}
    <p class="storage-gap">Три секции занимают 185 см вдоль стены. Слева шкаф для трёх запасных стульев «Ника 2». Для примерки нужен чистый проём 43 × 108 см и глубина 35 см. Внутренние размеры предстоит снять у продавца.</p>
  {:else if selectedStorage(c)==='maple185'}
    <p class="storage-gap">Два шкафа занимают 160 × 58 см. В одном помещаются по расчёту четыре сложенных стула «Ника 2», если проём от 43 × 108 см и глубина от 46 см.</p>
  {/if}
  {#if storageGap}<p class="storage-gap">По плану перед фасадами свободно {storageGap.closed} см. С открытыми створками — {storageGap.open} см. Замер до ближайшего препятствия напротив с учётом отодвинутых стульев.</p>{/if}
  <div class="finish-toggles">
    <label><input type="checkbox" checked={Boolean(c.heatGuards)} onchange={e=>update({heatGuards:e.currentTarget.checked})}/> Примерить экраны на оба прибора отопления</label>
    <label><input type="checkbox" checked={c.nicheGrille!==false} onchange={e=>update({nicheGrille:e.currentTarget.checked})}/> Примерить съёмную решётку вверху ниши</label>
  </div>
  <label for="item">Что заменить</label>
  <select id="item" value={chosen?.key??slot} onchange={e=>{slot=e.currentTarget.value;status='';}}>{#each allSlots as p}<option value={p.key}>{p.name}</option>{/each}</select>
  <div class="picks">{#each options as o}{@const why=blocked(o.id)}<button class:selected={activeItem===o.id} aria-pressed={activeItem===o.id} disabled={Boolean(why)&&activeItem!==o.id} onclick={()=>selectItem(o.id)}><img class="itemphoto" src={itemImage(o.id)} alt="" loading="lazy"/><span><b>{o.name}</b><small>{measurements(o.id)}</small>{#if why}<em>{why}</em>{/if}</span><strong aria-hidden="true">{activeItem===o.id?'✓':''}</strong></button>{/each}
  {#if mayRemove}<button class:selected={activeItem==='none'} aria-pressed={activeItem==='none'} onclick={()=>selectItem('none')}><i class="empty"></i><span><b>{chosen.key==='drinkware'?'Убрать стаканы со столов':chosen.key==='window-treatment'?'Окно без штор':chosen.key==='kitchen-plinth'?'Открытые ножки':chosen.key==='kitchen-microwave'?'Убрать СВЧ':['kitchen-board','kitchen-jug','niche-jug','niche-napkins'].includes(chosen.key)?'Оставить поверхность свободной':chosen.key.startsWith('wc-')?'Открытый доступ':'Только существующий свет'}</b></span><strong aria-hidden="true">{activeItem==='none'?'✓':''}</strong></button>{/if}
  </div>
  {#if chosen?.piece.note&&!chosen.hidden}<p class="note">{chosen.piece.note}</p>{/if}
  <div class="actions"><a class="primary" data-sveltekit-reload href={resolve('/editor')+'?'+selectionParams(c)}>Открыть в редакторе ↗</a><button onclick={share}>Ссылка</button><button disabled={!ready||c.mode==='plan'} onclick={snapshot}>Снять PNG</button><button disabled={!base} onclick={exportCurrent}>Скачать проект</button></div>
  {#if status}<p class="status" role="status">{status}</p>{/if}
  <InstallationDetails places={result.places} guests={guests.length} guestRoute={guestRoute?.width??0}/>
 </aside>
</div></main>
<style>
@media(max-width:665px){.studio header .studio-name{display:none}}
header nav{display:flex;gap:clamp(10px,2vw,24px);align-items:center}
 .storage-gap{margin:4px 0 12px;color:#4f6053;font-size:13px;line-height:1.4}
.finish-toggles{display:grid;gap:6px;margin:.6rem 0}.finish-toggles label{display:flex;align-items:center;gap:7px;line-height:1.35}.finish-toggles input{flex:none}

.gallerybar{display:flex;align-items:center;gap:8px;margin:2px 0 5px}
.gallerybar label{margin:0}.gallerybar select{width:auto;max-width:calc(100% - 110px);padding:4px 20px 4px 8px;font-size:12px}
.step{display:flex;gap:4px;margin-left:auto}.step button{border:1px solid var(--line);border-radius:5px;width:32px;height:29px;font:21px/1 Georgia,serif;background:#fffef9}
.quick-layouts{margin-top:7px;color:#425945}.quick-layouts summary{width:fit-content;cursor:pointer;font-size:13px}.preset{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 10px;margin-top:5px}.preset button{text-align:left;border:1px solid #ced5c7;border-radius:4px;background:#f2f4ea;padding:5px 7px;font-size:12px;color:#425945}
.itemphoto{width:64px;height:46px;object-fit:contain;flex:none;border-radius:4px;background:#f4f3ec}
.caption button.checked{background:#e2eadb;border-color:#688267}
@media(max-width:780px){.itemphoto{width:50px;height:40px}.gallerybar{gap:5px}.gallerybar select{max-width:calc(100% - 109px)}}

.corner-select{margin-bottom:10px}.picks i.empty{background:linear-gradient(135deg,#faf9f2 47%,#a2ac9b 48% 52%,#faf9f2 53%)}
.lighttools{display:flex;align-items:center;gap:7px}.shade-control{padding:6px 9px;background:transparent;border:1px solid var(--line);border-radius:5px;font-size:12px}.fixed-seats{margin:6px 0;color:var(--muted);font-size:12px}
.studio{--ink:#293b30;--muted:#657065;--line:#d6daca;--paper:#f9f8f2;--pine:#334d3c;min-height:100dvh;background:var(--paper);color:var(--ink);font:14px/1.43 system-ui,-apple-system,Arial,sans-serif;color-scheme:light}header{height:63px;border-bottom:1px solid var(--line);display:flex;align-items:center;justify-content:space-between;padding:0 clamp(16px,3vw,48px);gap:10px;background:#fffef9}.wordmark{display:flex;align-items:center;gap:12px;font-size:15px}.wordmark strong{font:600 24px/1 Georgia,serif;letter-spacing:-.7px}.wordmark span:not(.emblem){color:#9ba38f}.emblem{display:grid;place-items:center;background:var(--pine);color:#fffce9;border-radius:6px;width:34px;height:34px;font:26px Georgia,serif}header a{color:var(--ink);text-decoration:none;font-size:13px;border-bottom:1px solid #9fa997}
.body{max-width:1510px;margin:auto;padding:20px clamp(14px,2.4vw,36px) 25px;display:grid;grid-template-columns:minmax(0,1.8fr) minmax(295px,.9fr);gap:clamp(20px,3vw,50px)}button,select{font:inherit;color:inherit}button{cursor:pointer}button:focus-visible,select:focus-visible,a:focus-visible{outline:2px solid #b06243;outline-offset:3px}button:disabled{cursor:default;opacity:.63}button:not(:disabled):hover{filter:brightness(.965)}.viewbar,.caption,.modes,.day{display:flex;align-items:center}.viewbar,.caption{justify-content:space-between;gap:12px}.modes,.day{border:1px solid var(--line);border-radius:8px;padding:2px;background:#eeefe6}.modes button,.day button{border:0;border-radius:5px;padding:7px 15px;background:transparent}.modes .on,.day .on{background:#fffef9;box-shadow:0 1px 3px #16281724;font-weight:650}.day button{font-size:12px;padding:7px 10px}.stage{margin-top:11px;min-height:290px;height:clamp(330px,64vh,750px);display:flex;gap:6px;align-items:center;justify-content:center;overflow:hidden;border:1px solid var(--line);border-radius:10px;background:radial-gradient(ellipse at 48% 35%,#e1e2d4,#c3c6b7);position:relative}.viewport{position:relative;height:100%;aspect-ratio:3/4;max-width:100%;min-width:0;background-size:100% 100%;background-position:center}.viewport.free{aspect-ratio:auto;width:100%}.viewport :global(canvas){display:block;width:100%;height:100%}.loading{position:absolute;bottom:10px;left:8px;padding:5px 9px;border-radius:5px;background:#f6f7e9ed;font-size:11px}.stage.planview{background:#edecdf;padding:12px}.caption{padding:9px 0}.caption strong,.caption small{display:block}.caption small,.note,.desc,.doors span,.picks small{color:var(--muted)}.caption small{font-size:11px}.caption button,.extend,.actions button{background:transparent;border:1px solid #b9c3b4;border-radius:6px;padding:7px 11px;font-size:12px}.shots{display:flex;gap:7px;overflow-x:auto;padding:3px 1px 7px;scrollbar-width:thin}.shots button{border:1px solid var(--line);border-radius:5px;flex:0 0 83px;background:#fdfcf8;overflow:hidden;padding:0;text-align:left}.shots img{height:48px;width:100%;object-fit:cover;object-position:center 55%;display:block}.shots span{display:block;padding:4px 5px;font-size:10px;line-height:1.15;min-height:30px}.shots button.chosen{outline:2px solid #48614b;outline-offset:0}aside{min-width:0;padding:2px 0 16px}label{display:block;margin-bottom:5px;font-size:12px;font-weight:650}select{max-width:100%;width:100%;border:1px solid #bdc5b7;padding:8px 26px 8px 9px;border-radius:6px;background:#fffef9}.rule{margin:13px 0;border-top:1px solid var(--line)}h1{font:normal clamp(27px,2.8vw,42px)/1.07 Georgia,serif;letter-spacing:-1.3px;margin:17px 0 6px}.desc{margin:0 0 12px}.stats{display:flex;gap:22px;border-block:1px solid var(--line);padding:11px 0}.stats b{font:normal 29px/1 Georgia,serif}.stats b small{font:13px system-ui}.stats span,.doors span,.doors b,.picks small,.picks em{display:block}.stats span,.doors span,.note{font-size:12px}.doors{margin:9px 0}.doors b{font-size:12px;line-height:1.35}.doors b::first-letter{text-transform:uppercase}.extend{display:flex;justify-content:space-between;width:100%;background:#eef1e7}.picks{display:grid;gap:5px;margin:8px 0}.picks button{display:flex;align-items:center;gap:10px;padding:8px 9px;text-align:left;border:1px solid var(--line);border-radius:7px;background:#fffefa}.picks button.selected{border-color:#688267;background:#eef2e7}.picks i{flex:none;width:24px;height:24px;border-radius:50%;border:1px solid #0002}.picks b{font-size:13px}.picks small,.picks em{font-size:11px}.picks em{color:#884e34;font-style:normal}.picks strong{margin-left:auto}.note{margin:5px 0 12px}.actions{display:flex;flex-wrap:wrap;gap:6px}.primary{background:var(--pine);color:white;padding:8px 11px;text-decoration:none;border-radius:6px;font-size:12px}.status{overflow-wrap:anywhere;font-size:12px}.visual{min-width:0}
@media(min-width:1000px){.visual{position:sticky;top:10px;align-self:start}}
@media(max-width:780px){header{height:51px}.wordmark{font-size:12px;gap:6px}.wordmark strong{font-size:21px}header a{font-size:11px}.body{display:flex;flex-direction:column;padding:11px 12px 24px;gap:8px}.stage{height:min(57dvh,130vw);min-height:240px}.shots button{flex-basis:71px}.shots img{height:34px}.shots span{min-height:27px}.stats{gap:30px}h1{margin-top:12px}.caption{padding:6px 0}.picks{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))}}
@media(max-width:400px){.wordmark{font-size:11px}.emblem{display:none}.modes button{padding:6px 12px}}
@media(max-width:780px){
  .gallerybar{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px}
  .gallerybar select{width:100%;min-width:0;max-width:none}
  .step{margin-left:0}
}
@media(max-width:480px){
  .emblem{display:none}
  .wordmark{font-size:11px;gap:5px}
  .wordmark strong{font-size:20px;white-space:nowrap}
  .picks{grid-template-columns:1fr}
}
.picks button>span{min-width:0;overflow-wrap:anywhere}
@media(max-width:440px){
  .viewbar{flex-wrap:wrap;gap:6px 8px}
  .modes button{padding:6px 9px}
  .lighttools{gap:4px}
  .shade-control{padding:6px;white-space:nowrap}
  .day button{padding:6px 7px}
}
</style>
