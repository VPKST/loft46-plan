<script lang="ts">
  import { onMount } from 'svelte';
  import { resolve } from '$app/paths';
  import type { Component } from 'svelte';
  import type { Project } from '$lib/models/types';
  import { loadProject } from '$lib/stores/project';
  import { publishedLoft } from '$lib/loft/published';
  import type { WalkStart } from '$lib/loft/walk';
  import PlanSheet from '$lib/loft/PlanSheet.svelte';

  let project = $state.raw<Project | null>(null);
  let Viewer = $state<Component<{ presentation?: boolean; startAt?: WalkStart }> | null>(null);
  let startAt = $state<WalkStart>();
  let tab = $state<'model' | 'plan'>('model');
  let loadError = $state('');
  let viewerError = $state('');
  onMount(() => {
    const request = new AbortController();
    const room = new URLSearchParams(location.search).get('room');
    if (room === 'hall' || room === 'bath') startAt = room;
    document.documentElement.lang = 'ru';
    const loadViewer = import('$lib/components/viewer3d/ThreeViewer.svelte').then(m => {
      if (!request.signal.aborted) Viewer = m.default;
    }).catch(() => { if (!request.signal.aborted) viewerError = 'Не удалось открыть 3D. Доступен план с размерами.'; });
    void publishedLoft(request.signal).then(p => {
      if (request.signal.aborted) return;
      loadProject(p);
      project = p;
    }).catch(() => { if (!request.signal.aborted) loadError = 'Не удалось загрузить проект помещения.'; });
    void loadViewer;
    return () => request.abort();
  });
</script>
<svelte:head><title>Лофт 46 м² — интерактивная модель</title><meta name="description" content="План, объёмная модель и прогулка по лофту площадью 46 м²."/></svelte:head>
<main class="loft-page" lang="ru">
  <header>
    <div class="brand"><svg class="logo" viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" rx="8" fill="#2b4d3e"/><g fill="none" stroke="#faf9ef" stroke-width="2.1" stroke-linejoin="round"><path d="M8 11h24v18H8v-7m0-4v-7m8 0v9H8m24 0h-7v9"/></g></svg><h1>Лофт 46 <span>м²</span></h1></div>
    <nav aria-label="Представление проекта"><button class:active={tab === 'model'} aria-pressed={tab === 'model'} onclick={() => tab = 'model'}>3D-модель</button><button class:active={tab === 'plan'} aria-pressed={tab === 'plan'} onclick={() => tab = 'plan'}>План и размеры</button></nav>
    <a class="edit" href={resolve('/editor') + '?loft=1'} data-sveltekit-reload><svg viewBox="0 0 24 24"><path d="m4 20 4.5-1 12-12a2.1 2.1 0 0 0-3-3l-12 12L4 20Zm11.5-13.5 3 3"/></svg>Редактор</a>
  </header>
  <div class="workspace">
    {#if loadError}<div class="wait" role="alert">{loadError} <button onclick={() => location.reload()}>Повторить</button></div>
    {:else if !project}<div class="wait" role="status">Загружаем помещение…</div>
    {:else if tab === 'plan'}<PlanSheet floor={project.floors.find(f => f.id === project?.activeFloorId) ?? project.floors[0]}/>
    {:else}
      <div class="stage-info"><span class="line"></span>Первый этаж<span class="dot">·</span>Размеры предварительные</div>
      {#if viewerError}<div class="wait" role="alert">{viewerError}</div>
      {:else if Viewer}<Viewer presentation={true} {startAt}/>{:else}<div class="wait" role="status">Строим 3D-модель…</div>{/if}
    {/if}
  </div>
</main>
<style>
  .loft-page{--loft-sans:system-ui,-apple-system,'Segoe UI',sans-serif;box-sizing:border-box;height:100dvh;min-height:260px;display:flex;flex-direction:column;overflow:hidden;font-family:var(--loft-sans);background:#e8ede5;color:#233d31;color-scheme:light}
  header{position:relative;z-index:5;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:15px;padding:14px clamp(16px,3.8vw,60px);background:#fafbf5;border-bottom:1px solid #bdc9bc}
  .brand,.edit,nav{display:flex;align-items:center}.brand{gap:12px}.logo{width:39px;height:39px}h1{font:normal clamp(25px,2.4vw,34px)/1 Georgia,'Times New Roman',serif;letter-spacing:-.04em;margin:0;white-space:nowrap}h1 span{font-size:.7em}
  nav{justify-self:center;gap:4px}nav button,.edit{height:42px;padding:0 14px;border:1px solid transparent;border-radius:7px;cursor:pointer;font-size:14px;font-weight:550;white-space:nowrap}nav button.active{background:#e4eadf;color:#234b35}nav button:hover,.edit:hover{background:#e9eee5}.edit{justify-self:end;gap:7px;border-color:#aab8a8;color:inherit;text-decoration:none}.edit svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.65}
  .workspace{flex:1;min-height:0;position:relative;overflow:hidden}.wait{position:absolute;inset:0;display:grid;align-content:center;justify-content:center;text-align:center;gap:10px;padding:20px}.wait button{text-decoration:underline;cursor:pointer}
  .stage-info{position:absolute;z-index:2;pointer-events:none;top:clamp(14px,2.5vw,36px);left:clamp(16px,3.8vw,60px);display:flex;align-items:center;gap:9px;font-size:13px;color:#3e5646;background:#f8faf2df;padding:6px 12px;border-radius:5px}.line{height:2px;width:20px;background:#44634e}.dot{color:#879a88}
  button:focus-visible,a:focus-visible{outline:2px solid #a35436;outline-offset:2px}
  @media(max-width:650px){header{grid-template-columns:1fr auto;padding:10px 16px 0;gap:5px 10px}.brand{gap:8px}.logo{width:32px;height:32px}.edit{grid-column:2;grid-row:1;height:38px;padding:0 10px}nav{grid-column:1/-1;justify-self:start;gap:2px}nav button{height:38px;border-radius:5px 5px 0 0;padding:0 12px}.stage-info{font-size:12px}.line{width:14px}}
  @media(max-height:500px) and (min-width:500px){header{display:flex;justify-content:space-between;padding:5px 16px}.logo{width:30px;height:30px}.stage-info{top:8px;left:12px}}
</style>
