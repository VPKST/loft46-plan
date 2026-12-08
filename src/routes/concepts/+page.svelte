<script lang="ts">
  import { onMount, type Component } from 'svelte';
  import { page } from '$app/state';
  import { replaceState } from '$app/navigation';
  import { initialConfig, readSelection, selectionParams } from '$lib/loft/concepts/configUrl';
  import { photographs, matchingPhoto, publishedPhotoId, photoConfig, type PhotoFit } from '$lib/loft/concepts/photoAlbum';
  import type { Config } from '$lib/loft/concepts/types';
  import PhotoGallery from '$lib/loft/concepts/PhotoGallery.svelte';

  let config=$state.raw<Config>(initialConfig());
  let selected=$state.raw<PhotoFit|null>(null);
  let mounted=$state(false), loadError=$state(false);
  type ModelComponent=Component<{config:Config;onPhoto:(value:Config)=>void}>;
  let ModelStudio=$state<ModelComponent|null>(null);
  async function loadModel(){
    loadError=false;
    try{ModelStudio=(await import('$lib/loft/concepts/ModelStudio.svelte')).default;}
    catch{loadError=true;}
  }
  function restore(){
    const q=new URLSearchParams(location.search);
    config=readSelection(q);
    if(!['layout','preset','angle','photo'].some(k=>q.has(k))&&config.mode==='photo')config={...config,angle:'kitchen'};
    const direct=photographs.find(p=>p.id===publishedPhotoId(q.get('photo')));
    if(direct&&config.mode==='photo'&&[...q.keys()].every(k=>k==='photo'||k==='mode')){
      config=photoConfig(direct,config);
    }
    selected=matchingPhoto(config,q.get('photo'));
    if(config.mode!=='photo')void loadModel();
  }
  onMount(()=>{
    document.documentElement.lang='ru';restore();mounted=true;
    window.addEventListener('popstate',restore);
    return ()=>window.removeEventListener('popstate',restore);
  });
  function writeURL(){
    const url=new URL(location.href),q=selectionParams(config);
    if(config.mode==='photo'&&selected)q.set('photo',selected.id);
    url.search=q.toString();replaceState(url,page.state);
  }
  function choose(photo:PhotoFit){config=photoConfig(photo,config);selected=photo;writeURL();}
  function openModel(mode:'plan'|'3d'){
    config={...config,mode,camera:undefined};writeURL();void loadModel();
  }
  function openPhotos(from:Config){
    config={...from,mode:'photo',camera:undefined};
    selected=matchingPhoto(config,selected?.id??null);writeURL();
  }
</script>
<svelte:head><title>Лофт 46 · Фотопримерки и расстановки</title><meta name="description" content="Фотопримерки реальных товаров в лесном лофте, размеры предметов, план и редактируемая 3D-модель."/></svelte:head>
{#if mounted && config.mode==='photo'}
  <PhotoGallery {selected} {photographs} {choose} {openModel}/>
{:else if mounted && ModelStudio}
  <ModelStudio {config} onPhoto={openPhotos}/>
{:else if loadError}
  <p role="alert">Не удалось открыть студию. <button onclick={loadModel}>Повторить</button></p>
{:else}
  <p class="waiting" role="status">Открываем лофт…</p>
{/if}
<style>.waiting{margin:2rem;color:#3d5142;font:15px system-ui}</style>
