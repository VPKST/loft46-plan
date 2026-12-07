<script lang="ts">
  import type { Floor, Point } from '$lib/models/types';
  import { ceilingHeightAt } from '$lib/utils/ceilingPlane';
  import { resolveRoomGeometry, roomLabelPosition } from '$lib/utils/roomDetection';
  import { statedRoomAreas } from '$lib/utils/statedRoomArea';
  import { planWallOutlines } from '$lib/utils/planWallOutline';
  import { planOpening } from '$lib/utils/planOpening';
  import { asset } from '$app/paths';
  import { planUrl } from './published';

  let { floor }: { floor: Floor } = $props();
  const faces = $derived(resolveRoomGeometry(floor));
  const rooms = $derived(statedRoomAreas(faces, floor.walls, 'edge'));
  const allPoints = $derived(floor.walls.flatMap(w => [w.start, w.end]));
  const box = $derived({ x: Math.min(...allPoints.map(p => p.x)), y: Math.min(...allPoints.map(p => p.y)),
    right: Math.max(...allPoints.map(p => p.x)), bottom: Math.max(...allPoints.map(p => p.y)) });
  const units = (n: number) => n.toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const points = (ring: Point[]) => ring.map(p => p.x + ',' + p.y).join(' ');

  const byWall = $derived(new Map(floor.walls.map(w => [w.id, w])));
  const slope = $derived(ceilingHeightAt(floor));
  function clearSpan(total: number, a: string, b: string) {
    return Math.max(0, total - ((byWall.get(a)?.thickness ?? 0) + (byWall.get(b)?.thickness ?? 0)) / 2);
  }
  function heightAtWall(id: string) {
    const wall = byWall.get(id);
    return wall && slope ? units(slope(wall.start) / 100) : '—';
  }

  const symbols = $derived([...floor.windows, ...floor.doors].flatMap(item => {
    const source = floor.walls.find(w => w.id === item.wallId);
    if (!source) return [];
    const opening = planOpening(source, item.position, item.width);
    if (!opening) return [];
    const { start, end } = opening.wall;
    const dx = end.x - start.x, dy = end.y - start.y;
    return [{ item, x: start.x + dx * opening.position, y: start.y + dy * opening.position,
      angle: Math.atan2(dy, dx) * 180 / Math.PI, width: opening.width }];
  }));
</script>

<section class="sheet" aria-label="План и размеры">
  <figure>
    <svg viewBox={`${box.x - 58} ${box.y - 60} ${box.right - box.x + 116} ${box.bottom - box.y + 120}`} role="img" aria-label="План лофта, вход и остекление слева, кухня и санузел справа внизу">
      {#each faces as { polygon }}<polygon points={points(polygon)} fill="#f3f2e9"/>{/each}
      {#each floor.walls as wall (wall.id)}
        {@const apertures = [...floor.doors, ...floor.windows.filter(w => w.sillHeight < 210)].filter(o => o.wallId === wall.id)}
        {#each planWallOutlines(wall, apertures) as ring}
          <polygon points={points(ring)} fill={wall.id === 'wc-divider' ? '#a26347' : '#375246'}/>
        {/each}
      {/each}
      {#each symbols as { item, x, y, angle, width } (item.id)}
        <g transform={`translate(${x} ${y}) rotate(${angle})`}>
          {#if 'sillHeight' in item}
            <rect x={-width/2} y={item.sillHeight >= 210 ? -20 : -4} {width} height="8" fill="#b5d4ce" stroke="#487e79" stroke-width="2"/>
          {:else if item.type === 'single'}
            {@const sign = item.swingDirection === 'left' ? -1 : 1}
            {@const side = item.flipSide ? -1 : 1}
            <g transform={`translate(${-sign*width/2} 0) scale(${sign} ${side})`}>
              <path d={`M ${width} 0 A ${width} ${width} 0 0 1 0 ${width}`} fill="none" stroke="#8f9c8d" stroke-width="1.7"/>
              <path d={`M0 0V${width}`} stroke="#708473" stroke-width="3"/>
            </g>
          {/if}
        </g>
      {/each}
      {#each faces as { room, polygon }, i}
        {@const pt = roomLabelPosition(room, polygon)}
        <text x={pt.x} y={pt.y} class="name">{room.name}</text>
        <text x={pt.x} y={pt.y + 21} class="area">{units(rooms[i].area)} м²</text>
      {/each}
    </svg>
    <figcaption><span class="swatch"></span>Предполагаемая граница кухни и санузла</figcaption>
  </figure>
  <div class="notes">
    <h2>План и размеры</h2>
    <p>На чертеже указано <strong>46 м²</strong>. Линейные размеры рассчитаны по площади и пропорциям контура. Проход вдоль верхней стены открыт.</p>
    <h3>Наклон потолка</h3>
    <p>У окон — <strong>{heightAtWall('facade')} м</strong>, у входа в кухню и санузел — <strong>около {heightAtWall('service-side')} м</strong>. Между ними проходит одна плоскость. Продолжение уклона за дверями принято предварительно.</p>
    <h3>Предварительные размеры</h3>
    <dl><div><dt>Внутри наружных стен</dt><dd>{units(clearSpan(box.right - box.x, 'facade', 'right') / 100)} × {units(clearSpan(box.bottom - box.y, 'top', 'bottom') / 100)} м</dd></div>
      <div><dt>Перегородки тамбура</dt><dd>{units((byWall.get('entry-side')?.height ?? 0)/100)} м</dd></div>
      <div><dt>Стены / перегородки</dt><dd>{byWall.get('facade')?.thickness ?? '—'} / {byWall.get('entry-side')?.thickness ?? '—'} см</dd></div></dl>
    <h3>Что осталось обмерить</h3>
    <p>Длины стен, высоты и толщины, положение перегородки санузла, ширину и привязки проёмов, подоконники, габариты ниши и мебели.</p>
    <a class="download" href={planUrl()} download="loft46.openplan.json">Скачать проект JSON</a>
    <a class="measures" href={asset('loft/obmery.md')} download="Обмеры лофта.md">Ведомость обмеров</a>
  </div>
</section>
<style>
  .sheet{height:100%;overflow:auto;display:grid;grid-template-columns:minmax(0,1.8fr) minmax(295px,1fr);align-content:start;gap:clamp(20px,4vw,70px);padding:clamp(20px,4vw,64px);background:#f4f5ef;color:#243d31}
  figure{margin:0;align-self:start;padding:clamp(8px,2vw,32px);border:1px solid #cbd4c8;border-radius:4px;background:#fcfcf6}svg{width:100%;height:auto;max-height:62vh}
  text{text-anchor:middle;dominant-baseline:middle;font-family:system-ui,sans-serif;fill:#304b3d}.name{font-size:17px;font-weight:650}.area{font-size:14px}
  figcaption{font-size:13px;color:#516355;display:flex;align-items:center;gap:9px;justify-content:center;text-align:center}.swatch{height:3px;width:25px;background:#a26347;flex:none}
  .notes{max-width:560px}.notes h2{font:normal clamp(30px,3vw,44px)/1.07 Georgia,serif;margin:0 0 14px}.notes h3{margin:22px 0 8px;font-size:16px;font-weight:650}.notes p{line-height:1.55;font-size:15px;margin:0}dl{margin:0}dl div{border-top:1px solid #cbd4c8;display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding:8px 0;font-size:14px}dd{font-variant-numeric:tabular-nums;white-space:nowrap}a{margin-top:22px;color:#245438;text-decoration:underline;text-underline-offset:4px;display:inline-block}
  .measures{margin-left:14px}
  @media(max-width:750px){.sheet{display:block;padding:18px 16px 35px}figure{margin-bottom:20px}svg{max-height:41vh}.notes{max-width:none}}
</style>
