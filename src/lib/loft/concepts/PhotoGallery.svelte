<script lang="ts">
  import { asset, resolve } from '$app/paths';
  import { products, photoURL, type PhotoFit } from './photoAlbum';
  import { storageChoices } from './wallStorage';
  let {selected,photographs,choose,openModel}:{
    selected:PhotoFit|null;photographs:PhotoFit[];choose:(p:PhotoFit)=>void;openModel:(mode:'3d'|'plan')=>void;
  }=$props();
  let pinned=$state.raw<PhotoFit|null>(null),message=$state(''),photoElement=$state<HTMLImageElement>();
  const zones=$derived([...new Set(photographs.map(p=>p.zone))]);
  const paired=$derived(selected?.family?photographs.filter(p=>p.family===selected?.family):[]);
  const position=$derived(selected?photographs.findIndex(p=>p.id===selected?.id):-1);
  const related=$derived(selected?photographs.filter(p=>p.zone===selected?.zone&&(p.angle!=='storage-wall'||p.family===selected?.family)):photographs);
  function select(photo:PhotoFit){message='';choose(photo);}
  function variation(p:PhotoFit){
    if(p.angle==='storage-wall')return storageChoices[p.storage as keyof typeof storageChoices];
    if(p.family==='heat-detail')return p.guards?'С экранами':'Открытые приборы';
    if(p.family==='niche-detail')return p.grille?'С решёткой':'Открытые узлы';
    return p.name;
  }
  function step(n:number){select(photographs[(position+n+photographs.length)%photographs.length]);}
  async function share(){try{await navigator.clipboard.writeText(location.href);message='Ссылка на этот кадр скопирована.';}catch{message=location.href;}}
  async function save(){
    const img=photoElement,p=selected;if(!img||!p)return;
    try{
      await img.decode();const bitmap=document.createElement('canvas');
      bitmap.width=img.naturalWidth;bitmap.height=img.naturalHeight;
      const ctx=bitmap.getContext('2d');if(!ctx)throw Error();
      ctx.drawImage(img,0,0);
      const blob=await new Promise<Blob|null>(resolve=>bitmap.toBlob(resolve,'image/png'));
      bitmap.width=bitmap.height=0;if(!blob)throw Error();
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      a.href=url;a.download='Лофт 46 — '+p.name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(url),4000);
    }catch{message='Не удалось скачать изображение. Откройте кадр ещё раз.';}
  }
</script>

<main class="album" lang="ru">
  <header><span class="brand">Лофт 46</span><span class="crumb">Студия расстановок</span><nav aria-label="Разделы лофта"><a href={asset('products/washroom.html')} data-sveltekit-reload>Санузел</a><a href={asset('products/entrance.html')} data-sveltekit-reload>Тамбур зимой</a><a href={asset('products/room.html')} data-sveltekit-reload>Варианты на фото</a><a href={asset('products/index.html')} data-sveltekit-reload>Фото товаров</a><a href={resolve('/view')} data-sveltekit-reload>Исходное помещение ↗</a></nav></header>
  <div class="workspace">
    <section class="visual" aria-label="Фотопримерки">
      <div class="toolbar">
        <nav class="modes" aria-label="Вид"><button class="active" aria-pressed="true">Фото</button><button onclick={()=>openModel('3d')}>3D</button><button onclick={()=>openModel('plan')}>План</button></nav>
        {#if selected}<div class="counter"><button aria-label="Предыдущий кадр" onclick={()=>step(-1)}>‹</button><span>{position+1} / {photographs.length}</span><button aria-label="Следующий кадр" onclick={()=>step(1)}>›</button></div>{/if}
      </div>
      {#if selected}
        <div class="stage" class:pair={Boolean(pinned&&pinned.id!==selected.id)}>
          {#if pinned&&pinned.id!==selected.id}<figure><img src={photoURL(pinned)} alt={pinned.name}/><figcaption>{pinned.name}</figcaption></figure>{/if}
          <figure><img data-photo-fit={selected.id} bind:this={photoElement} src={photoURL(selected)} alt={selected.name+'. '+selected.description} width="1080" height="1440" decoding="async" fetchpriority="high"/>
          {#if pinned&&pinned.id!==selected.id}<figcaption>{selected.name}</figcaption>{/if}</figure>
        </div>
        <div class="photo-tools"><span>Фотопримерка · ImageGen</span><button aria-pressed={Boolean(pinned)} onclick={()=>{pinned=pinned?null:selected;message=pinned?'Первый кадр закреплён. Выберите второй.':'';}}>{pinned?'Закончить сравнение':'Сравнить кадры'}</button><button onclick={save}>Скачать PNG</button></div>
      {:else}
        <div class="empty"><h1>Для этой комбинации пока нет фотопримерки</h1><p>Выбранные предметы и освещение доступны в модели. Ниже можно открыть готовый кадр со своим набором товаров.</p><button class="primary" onclick={()=>openModel('3d')}>Посмотреть выбранное в 3D</button></div>
      {/if}
      <nav class="zones" aria-label="Зоны лофта">{#each zones as z}<button aria-pressed={selected?.zone===z} onclick={()=>select(photographs.find(p=>p.zone===z)!)}>{z}</button>{/each}</nav>
      <nav class="frames" aria-label="Готовые кадры">{#each related as p}<button aria-pressed={p.id===selected?.id} onclick={()=>select(p)}><img src={photoURL(p,true)} width="96" height="78" loading="lazy" decoding="async" alt=""/><span>{p.name}</span></button>{/each}</nav>
    </section>
    {#if selected}<aside>
      <p class="zone">{selected.zone}</p><h1>{selected.name}</h1><p class="intro">{selected.description}</p>
      {#if paired.length>1}<nav class="paired" aria-label="Варианты с одного ракурса">{#each paired as p}
        <button aria-pressed={p.id===selected.id} onclick={()=>select(p)}>{variation(p)}</button>
      {/each}</nav>{/if}
      {#if selected.products.length}<h2>Предметы в кадре</h2><ul>{#each selected.products as id}{@const item=products[id]}<li><a href={item.url}>{item.name} ↗</a><small>{item.size}</small></li>{/each}</ul>{/if}
      {#if selected.note}<p class="measure">{selected.note}</p>{:else}<p class="measure">Масштаб привязан к размерам товаров и предварительному плану помещения. Для заказа мебели сверьте проходы и место установки на месте.</p>{/if}
      {#if selected.zone==='Ниша'}<p class="extra"><a href={products['pvc-planks'].url}>Альтернатива рулону · клеевые планки ↗</a></p><p class="extra"><a href={products['era-hatch'].url}>Для доступа к счётчикам · ревизионная дверца ↗</a></p>{/if}
      {#if selected.angle==='heaters'}<p class="extra"><a href={products['bastion-guard'].url}>Запросить ограждение по чертежу в России ↗</a></p>{/if}
      <div class="actions"><button class="primary" onclick={()=>openModel('3d')}>Открыть в 3D</button><button onclick={()=>openModel('plan')}>План с размерами</button><button onclick={share}>Ссылка на кадр</button></div>
    </aside>{/if}
    {#if message}<p class="status" role="status">{message}</p>{/if}
  </div>
</main>
<style>
  @media(max-width:665px){.album header .crumb{display:none}}
  header nav{margin-left:auto;display:flex;align-items:center;gap:clamp(10px,2vw,24px)}
  .paired{display:flex;flex-wrap:wrap;gap:6px;margin:12px 0 17px}.paired button{font-size:13px}.paired button[aria-pressed=true]{background:#e2eadb;border-color:#637b65}.extra a{color:inherit;font-size:13px}

  .album{--ink:#283c30;--muted:#5e6b60;--line:#cfd6cb;--paper:#f8f8f3;min-height:100dvh;background:var(--paper);color:var(--ink);font:15px/1.48 system-ui,-apple-system,Arial,sans-serif;color-scheme:light}
  header,.toolbar,.counter,.photo-tools,.modes,.zones,.actions{display:flex;align-items:center}
  header{height:61px;padding:0 clamp(14px,3vw,48px);gap:14px;background:#fffefa;border-bottom:1px solid var(--line)}
  .brand{font:600 25px Georgia,serif;letter-spacing:-.7px}.crumb{color:var(--muted);font-size:13px;border-left:1px solid var(--line);padding-left:14px}
  header a{margin-left:auto;color:var(--ink);font-size:13px;text-decoration:none}
  .workspace{max-width:1450px;margin:auto;padding:20px clamp(14px,3vw,48px) 30px;display:grid;grid-template-columns:minmax(0,1.8fr) minmax(270px,.82fr);gap:clamp(20px,3.8vw,60px)}
  .visual,aside{min-width:0}.toolbar{justify-content:space-between;margin-bottom:10px;gap:12px}
  button{font:inherit;color:inherit;background:#fffefa;border:1px solid var(--line);border-radius:6px;cursor:pointer;padding:7px 12px}
  button:focus-visible,a:focus-visible{outline:2px solid #aa5a3b;outline-offset:3px}
  .modes{border:1px solid var(--line);padding:2px;border-radius:8px;background:#ecefe7}.modes button{border:0;background:none;padding:6px 14px}.modes .active{background:#fffef9;box-shadow:0 1px 3px #16281724;font-weight:650}
  .counter{gap:9px;font-size:12px;font-variant-numeric:tabular-nums}.counter button{font:22px/1 Georgia,serif;padding:3px 11px}
  .stage{height:clamp(360px,64dvh,780px);display:flex;align-items:stretch;justify-content:center;overflow:hidden;background:#e4e6de;border:1px solid var(--line);border-radius:8px}
  figure{position:relative;min-width:0;margin:0;height:100%;width:100%}figure img{display:block;width:100%;height:100%;object-fit:contain}
  .pair figure{width:50%}figcaption{position:absolute;bottom:6px;left:6px;padding:4px 7px;background:#fffc;border-radius:4px;font-size:11px}
  .photo-tools{font-size:12px;gap:8px;padding:9px 0}.photo-tools span{margin-right:auto;color:var(--muted)}.photo-tools button{padding:5px 8px}
  .zones,.frames{display:flex;flex-wrap:wrap;gap:6px}.zones{margin:10px 0}.zones button{border-radius:24px;padding:5px 12px;font-size:13px}.zones [aria-pressed=true]{background:#e2eadb;border-color:#637b65}
  .frames button{display:grid;align-content:start;width:115px;padding:0;overflow:hidden;text-align:left;background:#fffefa}.frames img{width:100%;height:67px;display:block;object-fit:cover}.frames span{font-size:11px;line-height:1.28;padding:5px 7px}.frames [aria-pressed=true]{outline:2px solid #536e54;outline-offset:0}
  aside{padding-top:46px}.zone{font-size:13px;color:var(--muted);margin:0 0 7px}h1{font:normal clamp(30px,3vw,46px)/1.07 Georgia,serif;letter-spacing:-1.3px;margin:0 0 10px}.intro{margin:0 0 24px}
  h2{margin:0;font-size:15px;font-weight:650}ul{list-style:none;padding:0;margin:8px 0 15px;border-top:1px solid var(--line)}li{border-bottom:1px solid var(--line);padding:9px 0}li a{color:var(--ink);text-underline-offset:3px}small{display:block;color:var(--muted);font-size:12px;margin-top:3px}
  .measure{padding:10px 13px;border-left:3px solid #bc9a73;background:#efece2;font-size:13px}.actions{flex-wrap:wrap;gap:6px;margin-top:17px}.actions button,.primary{font-size:13px}.primary{background:#344f3c;color:#fffefa;border-color:#344f3c}.status{font-size:13px;overflow-wrap:anywhere;margin:0}.empty{padding:30px 18px;background:#ecede4;border-radius:7px}
  @media(max-width:740px){header{height:49px;gap:8px}.brand{font-size:20px}.crumb{font-size:11px;padding-left:8px}header a{font-size:11px}.workspace{display:flex;flex-direction:column;padding:12px;gap:16px}.stage{height:min(64dvh,132vw);min-height:255px}.photo-tools{font-size:11px;gap:4px}.zones{margin:7px 0}.frames{flex-wrap:nowrap;overflow-x:auto;padding:3px 2px 6px}.frames button{flex:0 0 91px}.frames img{height:52px}aside{padding:0 2px 14px}h1{font-size:31px}.intro{margin-bottom:14px}.photo-tools button{padding:5px 7px}}
</style>
