<script lang="ts">
  import type { Placement } from './types';
  let { places, guests, guestRoute }:{places:Placement[];guests:number;guestRoute:number}=$props();
  const lights=$derived(places.filter(p=>p.key.startsWith('light-')&&!p.hidden));
  const nicheLight=$derived(places.find(p=>p.key==='niche-lamp'&&!p.hidden));
  const cushion=$derived(places.find(p=>p.key==='cushion')?.piece);
  const benchTable=$derived(places.find(p=>p.role==='table'&&p.x>530&&p.angle===90)?.piece);
  const microwave=$derived(places.find(p=>p.key==='kitchen-microwave'&&!p.hidden)?.piece);
  const plinth=$derived(places.find(p=>p.key==='kitchen-plinth'));
  const curtain=$derived(places.find(p=>p.key==='window-0'&&!p.hidden)?.piece);
  const fmt=(n:number)=>n.toLocaleString('ru-RU',{maximumFractionDigits:1});
</script>

<details class="notes">
  <summary>Свет и обмеры</summary>
  <section>
    <h3>Освещение</h3>
    <p>В зале четыре точки. В выбранном варианте суммарно {fmt(lights.reduce((n,p)=>n+(p.piece.lumens??0),0))} лм и {fmt(lights.reduce((n,p)=>n+(p.piece.watts??0),0))} Вт. Две пары удобно включать отдельно.</p>
    <ul>{#each lights as p}<li>{p.name} · {p.piece.lumens} лм · {p.piece.kelvin} К · низ на {fmt(p.elevation/100)} м</li>{/each}</ul>
    <p>В тамбуре сохраняется один плетёный подвес. После проверки маркировки патрона можно поставить E27 на 1055 лм, 2700 К. В нише остаются два точечных прибора. Их мощность и тип ламп нужно считать с корпуса. Для новых сменных ламп ориентир — по 400–500 лм и 3000 К.</p>
    {#if nicheLight}<p>{nicheLight.piece.name}. {nicheLight.piece.note}</p>{/if}
    <p>Потолочные приборы питаются от существующей линии освещения. Перед монтажом электрик проверяет выводы, закладные, выключатели и возможность раздельного включения. Освещённость на столе стоит измерить при пробном включении.</p>
  </section>
  <section>
    <h3>Тамбур и лавка</h3>
    <p>{guests===2?'В тамбуре помещаются два взрослых у вешалок.':guests===1?'В тамбуре помещается один взрослый у вешалки.':'Для переодевания при открытых дверях места не хватает.'} Для каждого заложено 50 × 48 см в верхней одежде. При открытых дверях и показанной загрузке самый узкий участок всего пути — {fmt(guestRoute)} см.</p>
    {#if cushion}<p>Лавка 218 × 37 см, сиденье на 37,6 см. С выбранной подушкой верх на {fmt(37.6+cushion.height)} см до нагрузки.{#if benchTable} До верха соседней столешницы остаётся {fmt(benchTable.height-37.6-cushion.height)} см.{/if} Осадку проверяют на образце с сидящим взрослым.</p>{/if}
  </section>
  <section>
    <h3>Кухня и санузел</h3>
    <p>{plinth?.hidden?'Под фасадами видны существующие опоры.':plinth?.piece.note} До распила измерьте длину между стеной и боковиной высокого шкафа, высоту в трёх точках, отступ и диаметр ножек. Планка снимается вперёд для уборки и доступа к мойке. Вентиляция холодильника остаётся свободной.</p>
    {#if microwave}
      <p>{microwave.name} стоит на столешнице слева от мойки. {microwave.note}</p>
    {/if}
    <p>Съёмные панели санузла нужны для доступа к клапану бойлера, трубам и сифону. До раскроя снять размеры прибора, сверить паспорт, снять пробную картонную панель и проверить полный ход обслуживания. Зеркальный шкафчик оценивают с открытой дверцей над смесителем.</p>
  </section>
  <section>
    <h3>Окна и отопление</h3>
    <p>{curtain?.note} Под окном виден широкий конвектор. На соседней левой стене закреплена небольшая крапчатая панель. Снять шильдик и обмерить ширину, высоту и вылет каждого прибора. У экрана проверить паспортные просветы, доступ к термостату, розетке и креплениям. Размеры экранов в студии даны для примерки.</p>
    <p>В нише предварительно 217 × 204 см. У порожка и косяков снять картонный шаблон, проверить основание под тёмным слоем и высоту стыка. ПВХ на отрез можно выкроить одним полотном. Два верхних узла требуют осмотра до монтажа решётки. Два потолочных светильника и боковой лючок остаются доступными.</p>
    <p>Площадь по чертежу 46 м². Высота у окон около 4 м, у кухни около 3,2 м. Натурного обмера требуют ширина проёмов в свету, рамы окон, вылет лавки, крепления зеркала и отметки розеток. Расстояния на плане относятся к модели.</p>
  </section>
</details>
<style>
  .notes{margin-top:16px;border-top:1px solid #d6daca;padding-top:10px;font-size:12px;color:#425649}
  summary{cursor:pointer;font-weight:650;font-size:13px;color:#293b30}
  section{margin:.8rem 0}h3{font-size:13px;margin:0 0 .25rem}p{margin:.3rem 0 .55rem}
  ul{margin:.3rem 0 .55rem;padding-left:1.2rem}
</style>
