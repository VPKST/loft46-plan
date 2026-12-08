<script lang="ts">
  import type { Placement, Seating } from './types';
  import { footprint } from './placements';
  import { swept, type Box, type Shell, type measureRoute } from './clearance';
  let { shell, places, seats, route, guests }:{guests:Box[];shell:Shell;places:Placement[];seats:Seating[];route:ReturnType<typeof measureRoute>}=$props();
  const colors:Record<string,string>={table:'#b59167',chair:'#718263',bench:'#aa9b78',niche:'#cf987c',entry:'#a69c7b',storage:'#be9871'};
</script>
<figure>
 <svg viewBox="-20 -25 915 628" role="img" aria-label="Расстановка, посадка, двери, отодвинутые стулья и путь через кухню в санузел">
   <rect x="0" y="0" width="870" height="575.52" fill="#f3efe3"/>
   <rect x="659" y="220" width="211" height="355" fill="#e1e2d4"/><rect x="642" y="11" width="216" height="204" fill="#e6c6b5"/>
   {#each shell.solids as r}<rect x={r.x-r.w/2} y={r.y-r.h/2} width={r.w} height={r.h} fill="#b9b29f" rx="1"/>{/each}
   {#each shell.walls as r}<rect x={r.x-r.w/2} y={r.y-r.h/2} width={r.w} height={r.h} fill="#4a5145"/>{/each}
   {#each shell.arcs as a}<path d={'M '+(a.x+a.r*Math.cos(a.from))+' '+(a.y+a.r*Math.sin(a.from))+' A '+a.r+' '+a.r+' 0 0 '+(a.to>a.from?1:0)+' '+(a.x+a.r*Math.cos(a.to))+' '+(a.y+a.r*Math.sin(a.to))} fill="none" stroke="#958d79" stroke-width="2" stroke-dasharray="4 4"/>{/each}
   {#each shell.leaves as l}<rect x={l.x-l.w/2} y={l.y-l.h/2} width={l.w} height={l.h} fill="#514839"/>{/each}
   {#each places.filter(p=>p.key==='entry-shoes'&&['two-tier','five-tier'].includes(p.piece.form??'')) as p}
     {@const r=swept(p)}<rect x={r.x-r.w/2} y={r.y-r.h/2} width={r.w} height={r.h} fill="#b1b8a3" fill-opacity=".4" stroke="#778568" stroke-width="1.5" stroke-dasharray="4 3"><title>Выступ носков обуви до 30 см от стены</title></rect>
   {/each}
   {#each places.filter(p=>p.role==='chair') as p}{@const r=swept(p)}<rect x={r.x-r.w/2} y={r.y-r.h/2} width={r.w} height={r.h} fill="#b1b8a3" fill-opacity=".4" stroke="#778568" stroke-width="1.5" stroke-dasharray="4 3"/>{/each}
   {#each places.filter(p=>p.role==='storage'&&!p.hidden&&p.pullY) as p}
     {@const r=footprint(p)}
     <rect x={r.x-r.w/2} y={r.y+r.h/2} width={r.w} height={p.pullY} fill="#e1cfb1" fill-opacity=".4" stroke="#856a48" stroke-dasharray="4 3"><title>Место для открывания створок</title></rect>
   {/each}
   {#each places.filter(p=>!p.hidden&&p.elevation<115&&p.role!=='finish'&&p.role!=='wall') as p}
    {@const r=footprint(p)}<rect x={r.x-r.w/2} y={r.y-r.h/2} width={r.w} height={r.h} rx={p.role==='chair'?6:2} fill={colors[p.role]??'#a9a58f'} stroke="#645c49" stroke-width="1.35"><title>{p.name} · {p.piece.name}</title></rect>
   {/each}
   {#each guests as g}
     <g><title>{g.name} · 50 × 48 см в верхней одежде</title>
       <rect x={g.x-g.w/2} y={g.y-g.h/2} width={g.w} height={g.h} fill="none" stroke="#64786c" stroke-dasharray="3 4"/>
       <ellipse cx={g.x} cy={g.y} rx="23" ry="15" fill="#798d7c" stroke="#425c4d" stroke-width="1.5"/>
       <circle cx={g.x} cy={g.y+1.5} r="9" fill="#d5ddc9" stroke="#425c4d" stroke-width="1.5"/>
     </g>
   {/each}
   {#each places.filter(p=>!p.hidden&&(p.key.startsWith('light-')||p.key==='niche-lamp')) as p}
     <g><title>{p.name} · {p.piece.name}</title><circle cx={p.x} cy={p.y} r="7" stroke="#967125" fill="#edd397" stroke-width="1.5"/>
       <path d={'M '+(p.x-3)+' '+p.y+' h6 M '+p.x+' '+(p.y-3)+' v6'} stroke="#785c24"/>
     </g>
   {/each}
   {#each seats as s}<circle cx={s.x} cy={s.y} r="6.5" fill="#f9f4e3" stroke="#424c3f" stroke-width="1.7"/>{/each}
   <polyline points={route.path.map(p=>p.x+','+p.y).join(' ')} fill="none" stroke="#b65c39" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/><circle cx={route.pinch.x} cy={route.pinch.y} r="9" stroke="#b65c39" stroke-width="3" fill="#fff3db"/>
   <g font-family="system-ui,sans-serif" font-size="16" font-weight="550" fill="#38483a"><text x="54" y="63">Тамбур</text><text x="703" y="110">Ниша</text><text x="728" y="313">Кухня</text><text x="687" y="495">С/у</text></g>
 </svg>
 <figcaption><span class="legend path"></span>Путь гостей <span class="legend pull"></span>Стул отодвинут на 30 см <span class="legend dot"></span>Место за столом {#if guests.length}<span class="legend person"></span>Гость у вешалки{/if} <span class="legend light"></span>Свет</figcaption>
</figure>
<style>.person{width:15px;height:10px;border-radius:50%;background:#798d7c}.light{width:11px;height:11px;border-radius:50%;background:#edd397;border:1px solid #967125}figure{margin:0;width:100%;display:flex;flex-direction:column;align-items:center;gap:12px}svg{display:block;width:100%;height:auto;max-height:62vh}figcaption{display:flex;flex-wrap:wrap;align-items:center;gap:5px 8px;font-size:12px;color:#444e42}.legend{display:inline-block;margin-left:10px}.path{width:24px;border-top:3px solid #b65c39}.pull{width:20px;height:12px;background:#d3d9c9;border:1px dashed #778568}.dot{width:9px;height:9px;border-radius:50%;border:1.5px solid #424c3f;background:#f9f4e3}</style>
