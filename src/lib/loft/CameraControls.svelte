<script lang="ts">
  let { walking, section, toggleWalk, toggleSection, zoom, reset, move }:
    { walking: boolean; section: boolean; toggleWalk: () => void; toggleSection: () => void;
      zoom: (ratio: number) => void; reset: () => void; move: (key: string, down: boolean) => void } = $props();

  const directions = [
    { key: 'ArrowUp', name: 'Шаг вперёд', glyph: '↑', area: 'up' },
    { key: 'ArrowLeft', name: 'Шаг влево', glyph: '←', area: 'left' },
    { key: 'ArrowDown', name: 'Шаг назад', glyph: '↓', area: 'down' },
    { key: 'ArrowRight', name: 'Шаг вправо', glyph: '→', area: 'right' }
  ];
  function press(event: PointerEvent, key: string) {
    event.preventDefault();
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
    move(key, true);
  }
</script>

<div class="camera-tools" aria-label="Управление камерой">
  <div class="modes" role="group" aria-label="Режим просмотра">
    <button class:chosen={!walking} aria-pressed={!walking} onclick={() => { if (walking) toggleWalk(); }}>
      <svg viewBox="0 0 24 24"><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Zm0 9 8-4.5M12 12 4 7.5m8 4.5v9"/></svg>Обзор
    </button>
    <button class:chosen={walking} aria-pressed={walking} onclick={() => { if (!walking) toggleWalk(); }}>
      <svg viewBox="0 0 24 24"><circle cx="14" cy="4" r="1.7"/><path d="m7 21 4-7-2-3 2-4 3 1 2 4 4 1m-13-1 2-4 3-1m0 7 3 2 1 5"/></svg>Прогулка
    </button>
  </div>
  {#if !walking}
    <div class="lens" role="group" aria-label="Масштаб и вид стен">
      <button aria-label="Отдалить" title="Отдалить" onclick={() => zoom(1.22)}><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
      <button aria-label="Приблизить" title="Приблизить" onclick={() => zoom(1 / 1.22)}><svg viewBox="0 0 24 24"><path d="M5 12h14m-7-7v14"/></svg></button>
      <button aria-label="Исходный ракурс" title="Исходный ракурс" onclick={reset}><svg viewBox="0 0 24 24"><path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/></svg></button>
      <button class="section" class:enabled={section} aria-label="Разрез передних стен" aria-pressed={section} title="Разрез передних стен" onclick={toggleSection}><svg viewBox="0 0 24 24"><path d="m3 13 9 5 9-5M4 9l8-5 8 5-8 5-8-5Zm0 7 8 5 8-5"/></svg><span>Разрез</span></button>
    </div>
  {/if}
</div>
{#if walking}
  <div class="steps" role="group" aria-label="Передвижение">
    {#each directions as dir (dir.key)}
      <button style:grid-area={dir.area} aria-label={dir.name} title={dir.name}
        onpointerdown={e => press(e, dir.key)} onpointerup={() => move(dir.key, false)}
        onlostpointercapture={() => move(dir.key, false)} onpointercancel={() => move(dir.key, false)}
        onkeydown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) move(dir.key, true); } }}
        onkeyup={e => { if (e.key === ' ' || e.key === 'Enter') move(dir.key, false); }}
        onblur={() => move(dir.key, false)}>{dir.glyph}</button>
    {/each}
  </div>
{/if}
<p class="gesture">
  <span class="mouse">{walking ? 'WASD или стрелки — идти · Shift — быстрее · Потяните мышью для поворота · Esc — обзор' : 'Потяните, чтобы повернуть · Колесо — масштаб'}</span>
  <span class="touch">{walking ? 'Удерживайте стрелку, чтобы идти · Проведите пальцем для поворота' : 'Один палец — вращение · Два пальца — масштаб'}</span>
</p>

<style>
  .camera-tools,.gesture,.steps{position:absolute;z-index:4;font-family:var(--loft-sans,system-ui,sans-serif);color:#223a31}
  .camera-tools{bottom:calc(44px + env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:8px;white-space:nowrap}
  .modes,.lens{display:flex;padding:4px;border:1px solid #bac5b9;background:#fffefaed;backdrop-filter:blur(10px);border-radius:11px;box-shadow:0 3px 14px #253c3012}
  button{height:44px;min-width:44px;padding:0 11px;display:inline-flex;align-items:center;justify-content:center;gap:7px;border-radius:7px;line-height:1.1;font-family:inherit;font-size:14px;font-weight:550;cursor:pointer;color:inherit;background:transparent;touch-action:manipulation}
  .lens button{padding:0 8px}.lens .section{gap:4px;padding:0 9px;margin-left:2px;border-left:1px solid #d5dad1;border-radius:0 7px 7px 0}
  svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.55;stroke-linecap:round;stroke-linejoin:round}
  button:hover{background:#e8ede6}button:focus-visible{outline:2px solid #a35436;outline-offset:1px}button.chosen{background:#24483b;color:#fff}.enabled{color:#246249}
  .gesture{bottom:calc(16px + env(safe-area-inset-bottom));left:8px;right:8px;text-align:center;margin:0;font-size:13px;line-height:1.35;pointer-events:none;color:#354b41}.touch{display:none}
  .steps{left:clamp(12px,4vw,48px);bottom:calc(51px + env(safe-area-inset-bottom));display:grid;grid-template-areas:". up ." "left down right";gap:3px}
  .steps button{width:46px;height:46px;background:#fffdf5e8;border:1px solid #a7b5a9;touch-action:none;user-select:none;font-size:21px}.steps button:active{background:#335846;color:white}
  @media(pointer:coarse){.touch{display:inline}.mouse{display:none}}
  @media(max-width:600px){.camera-tools{gap:4px;bottom:calc(46px + env(safe-area-inset-bottom))}.lens .section span{display:none}.lens button{padding:0}.modes,.lens{padding:2px}.modes button{padding:0 8px}.steps{bottom:calc(110px + env(safe-area-inset-bottom))}.gesture{font-size:12px;bottom:calc(12px + env(safe-area-inset-bottom))}}
  @media(max-width:379px){.modes svg{display:none}}
  @media(max-width:339px){.camera-tools{flex-direction:column;gap:3px}.steps{bottom:calc(118px + env(safe-area-inset-bottom))}}
  @media(max-height:500px) and (min-width:500px){.camera-tools{bottom:10px}.gesture{display:none}.steps{bottom:12px}}
</style>
