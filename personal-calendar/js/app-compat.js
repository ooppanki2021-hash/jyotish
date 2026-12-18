document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('#tabs .tab').forEach(t=>{
    t.addEventListener('click',()=>{
      document.querySelectorAll('#tabs .tab').forEach(x=>x.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('tab-'+t.dataset.tab).classList.add('active');
    });
  });
  const STORAGE_KEY='pc_profile_v1';
  const birthEl=document.getElementById('c-birth');
  const timeEl=document.getElementById('c-time');
  const out=document.getElementById('cal-out');
  const btnShow=document.getElementById('btn-show');
  const btnPdf=document.getElementById('btn-pdf');
  function loadProfile(){ try{ return JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'); }catch(e){ return null; } }
  function saveProfile(){ try{ localStorage.setItem(STORAGE_KEY, JSON.stringify({birth:birthEl.value, time:timeEl.value})); }catch(e){} }
  const saved=loadProfile();
  if(saved && saved.birth) { birthEl.value=saved.birth; timeEl.value=saved.time||'12:00'; }
  else { if(birthEl && !birthEl.value) birthEl.value='1984-04-27'; if(timeEl && !timeEl.value) timeEl.value='00:40'; }
  function hideInputs(){ document.getElementById('cal-input-card').querySelectorAll('label, .form-actions').forEach(el=>el.style.display='none'); if(!document.getElementById('btn-edit')){ let b=document.createElement('button'); b.id='btn-edit'; b.className='btn small'; b.textContent='✎ Изменить данные'; b.style.marginBottom='8px'; b.onclick=()=>{ document.getElementById('cal-input-card').querySelectorAll('label, .form-actions').forEach(el=>el.style.display=''); b.remove(); }; document.getElementById('cal-input-card').prepend(b); } }
  let currentY=2026, currentM=11; // декабрь 2026
  const lat=43.02, lon=44.68, tz=3;
  const activities=['business','finance','health','education','travel','property','general'];
  const labels={business:'Бизнес',finance:'Деньги',health:'Здоровье',education:'Учеба',travel:'Поездки',property:'Недвижка',general:'Общее'};
  function monthDays(y,m){ return new Date(y, m+1, 0).getDate(); }
  function firstWeekday(y,m){ // 0=пн 6=вс
    let d=new Date(y,m,1).getDay(); // 0=вс
    return d===0?6:d-1;
  }
  function renderGrid(y,m){
    currentY=y; currentM=m;
    const days=monthDays(y,m);
    const start=firstWeekday(y,m);
    const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    let html='<div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0"><button class="btn small" id="prevM">◀</button><b>'+MONTHS[m]+' '+y+'</b><button class="btn small" id="nextM">▶</button></div>';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:12px"><div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div>';
    for(let i=0;i<start;i++) html+='<div></div>';
    for(let d=1;d<=days;d++){
      // оценка дня по общей системе
      let score=0, cls='';
      try{
        const day = Muhurta.dayAt(lat,lon,tz,'general', Math.round((new Date(y,m,d)-new Date())/86400000), 30);
        if(day && day.windows.length) cls='good';
      }catch(e){}
      html+=`<div data-day="${d}" style="border:1px solid #ddd;border-radius:6px;padding:8px 4px;cursor:pointer;background:${cls==='good'?'#e8f5e9':'#fff'}">${d}</div>`;
    }
    html+='</div><div id="day-detail" style="margin-top:12px"></div>';
    html+='<div style="margin-top:10px;display:flex;gap:8px"><button class="btn small" id="goPrevYear">-год</button><button class="btn small" id="goNextYear">+год</button><span class="muted">50 лет вперед — листай годами</span></div>';
    out.innerHTML=html;
    out.querySelectorAll('[data-day]').forEach(el=>{
      el.addEventListener('click',()=>{
        const d=parseInt(el.dataset.day,10);
        showDay(y,m,d);
      });
    });
    document.getElementById('prevM').onclick=()=>renderGrid(m===0? (y-1):y, m===0?11:m-1);
    document.getElementById('nextM').onclick=()=>renderGrid(m===11? (y+1):y, m===11?0:m+1);
    document.getElementById('goPrevYear').onclick=()=>renderGrid(y-1,m);
    document.getElementById('goNextYear').onclick=()=>renderGrid(y+1,m);
  }
  function showDay(y,m,d){
    const detail=document.getElementById('day-detail');
    const lat2=43.02, lon2=44.68, tz2=3;
    let html='<div class="card" style="padding:10px"><b>'+String(d).padStart(2,'0')+'.'+String(m+1).padStart(2,'0')+'.'+y+'</b><div style="margin-top:8px">';
    // для каждой сферы показать можно/нельзя
    const dayIdx = Math.round((new Date(y,m,d)-new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))/86400000);
    activities.forEach(key=>{
      try{
        const day = Muhurta.dayAt(lat2,lon2,tz2,key, dayIdx, 30);
        const hasGood = day.windows.length>0;
        const color = hasGood ? 'green' : (key==='business'||key==='finance'?'#b00':'#666');
        const text = hasGood ? 'можно' : (day.tithiNum===9||day.tithiNum===4 ? 'нельзя' : 'как обычно');
        const w = hasGood ? day.windows[0] : null;
        let timeStr='';
        if(w){
          const s=new Date(w.start+tz2*3600000), e=new Date(w.end+tz2*3600000);
          const fmt=(x)=>String(x.getUTCHours()).padStart(2,'0')+':'+String(x.getUTCMinutes()).padStart(2,'0');
          timeStr=' '+fmt(s)+'-'+fmt(e);
        }
        html+=`<div style="display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:4px 0"><span>${labels[key]}</span><span style="color:${color}">${text}${timeStr}</span></div>`;
      }catch(e){
        html+=`<div>${labels[key]} — как обычно</div>`;
      }
    });
    html+='</div><small class="muted">Нажми на другой день — обновится. Każdy dzień — что благоприятно, что не надо по всем сферам.</small></div>';
    detail.innerHTML=html;
  }
  btnShow?.addEventListener('click',()=>{
    saveProfile();
    hideInputs();
    renderGrid(2026,11);
  });
  btnPdf?.addEventListener('click',()=>{
    alert('Печать на год — выбери год стрелками и нажми PDF (подключу к calendar-pdf.js)');
  });
  // сразу показать декабрь 2026; если данные уже сохранены — скрыть ввод
  if(saved && saved.birth){ hideInputs(); }
  renderGrid(2026,11);
});
