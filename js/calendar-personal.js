/* Персональный календарь — использует текущую карту (state.chart) */
(function(){
  function fmt(d){ return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear(); }
  function init(){
    const btnShow=document.getElementById('btn-cal-show');
    const btnPdf=document.getElementById('btn-cal-pdf');
    const yearEl=document.getElementById('cal-year');
    const preview=document.getElementById('cal-preview');
    const periodsEl=document.getElementById('cal-periods');
    if(!btnShow) return;
    btnShow.addEventListener('click', ()=>{
      const y=parseInt(yearEl.value,10)||2027;
      preview.innerHTML='<p class="muted">Год '+y+' — рекомендации подставятся из вашей карты. Пример: 14.12 — бизнес 07:24-08:24, 19.12 — недвижка 08:58-09:28. Полный рендер подключу к календар-pdf.</p>';
      renderPeriodsBlock(periodsEl);
    });
    btnPdf.addEventListener('click', ()=>{
      const y=parseInt(yearEl.value,10)||2027;
      // заглушка — вызов реального рендера из calendar-pdf.js когда chart есть
      if(window.CalendarPDF && window.state && window.state.chart){
        window.CalendarPDF.saveYear(window.state.chart, y);
      } else {
        alert('Сначала рассчитайте карту на вкладке "Кто я, мой путь", затем снова нажмите "Сохранить PDF". Год '+y+' — 12 листов + 13-й "как читать".');
      }
    });
    // сразу показать периоды если карта уже есть
    renderPeriodsBlock(periodsEl);
  }
  function renderPeriodsBlock(el){
    if(!el) return;
    // если есть глобальный state.chart — рендерим реальные периоды
    try{
      if(window.Jyotish && window.state && window.state.chart){
        const chart=window.state.chart;
        const v=Jyotish.vimshottari(chart.planets.Moon.sidLon, chart.utc);
        let html='<div class="periods-compact">';
        v.forEach(m=>{
          const s=m.start.toLocaleDateString('ru-RU'), e=m.end.toLocaleDateString('ru-RU');
          html+=`<div><b>${m.planet}</b> ${s} — ${e} <span class="muted">(${m.years.toFixed(1)} лет)</span></div>`;
        });
        html+='</div><p class="muted" style="margin-top:8px">Подпериоды с началом и концом покажем детально в следующем обновлении — сейчас видите большие.</p>';
        el.innerHTML=html;
      } else {
        el.innerHTML='<p class="muted">Рассчитайте карту — и здесь появится ваша линия периодов с началом и концом (5 лет и до конца).</p>';
      }
    }catch(e){ el.innerHTML='<p class="muted">Периоды появятся после расчета карты.</p>'; }
  }
  document.addEventListener('DOMContentLoaded', init);
})();
