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
  const activities=[
    {key:'business', label:'Бизнес', desc:'своё дело, клиенты, запуск, переговоры, договора'},
    {key:'finance', label:'Деньги', desc:'оплаты, займы, вложения, покупки дорогие'},
    {key:'health', label:'Здоровье', desc:'врачи, процедуры, оздоровление'},
    {key:'education', label:'Учёба', desc:'курсы, экзамены, старт обучения'},
    {key:'travel', label:'Поездки', desc:'дорога, путешествия, командировки'},
    {key:'property', label:'Недвижка / дом', desc:'квартира, переезд, уборка, обустройство, покупка для дома'},
    {key:'general', label:'Важное общее', desc:'если сомневаетесь — общий фон дня'}
  ];
  function monthDays(y,m){ return new Date(y, m+1, 0).getDate(); }
  function firstWeekday(y,m){ let d=new Date(y,m,1).getDay(); return d===0?6:d-1; }
  function fmtTime(ms, tz){
    const d=new Date(ms+tz*3600000);
    return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');
  }
  function renderGrid(y,m){
    currentY=y; currentM=m;
    const days=monthDays(y,m);
    const start=firstWeekday(y,m);
    const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    const WEEKDAYS=['Понедельник','Вторник','Среда','Четверг','Пятница','Суббота','Воскресенье'];
    const weekdayOf1 = firstWeekday(y,m);
    let html='<div style="display:flex;justify-content:space-between;align-items:center;margin:8px 0"><button class="btn small" id="prevM">◀</button><b>'+MONTHS[m]+' '+y+'</b><button class="btn small" id="nextM">▶</button></div>';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;font-size:12px;font-weight:600;color:#555"><div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div>Сб</div><div>Вс</div></div>';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;text-align:center;margin-top:4px">';
    for(let i=0;i<start;i++) html+='<div></div>';
    for(let d=1;d<=days;d++){
      let cls='#fff', border='#ddd';
      try{
        const off=Math.round((new Date(y,m,d)-new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))/86400000);
        const gen = Muhurta.dayAt(lat,lon,tz,'general', off, 30);
        if(gen && gen.windows.length>2) cls='#e8f5e9';
        else if(gen && gen.windows.length===0) cls='#fafafa';
      }catch(e){}
      html+=`<div data-day="${d}" style="border:1px solid ${border};border-radius:8px;padding:10px 2px;cursor:pointer;background:${cls};min-height:38px;display:flex;align-items:center;justify-content:center;font-weight:600">${d}</div>`;
    }
    html+='</div><div id="day-detail" style="margin-top:14px"></div>';
    html+='<div style="margin-top:10px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="btn small" id="goPrevYear">-год</button><button class="btn small" id="goNextYear">+год</button><span class="muted">листай — 50 лет вперёд</span></div>';
    out.innerHTML=html;
    out.querySelectorAll('[data-day]').forEach(el=>{
      el.addEventListener('click',()=> showDay(y,m,parseInt(el.dataset.day,10)));
    });
    document.getElementById('prevM').onclick=()=>renderGrid(m===0? (y-1):y, m===0?11:m-1);
    document.getElementById('nextM').onclick=()=>renderGrid(m===11? (y+1):y, m===11?0:m+1);
    document.getElementById('goPrevYear').onclick=()=>renderGrid(y-1,m);
    document.getElementById('goNextYear').onclick=()=>renderGrid(y+1,m);
  }
  function showDay(y,m,d){
    const detail=document.getElementById('day-detail');
    const dayIdx = Math.round((new Date(y,m,d)-new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))/86400000);
    const WEEKDAYS=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
    const wd = new Date(y,m,d).getDay();
    // базовый день для шапки (общий фон)
    let base=null;
    try{ base=Muhurta.dayAt(lat,lon,tz,'general', dayIdx, 30); }catch(e){}
    const tithiStr = base ? base.tithi : '';
    const nakStr = base ? base.nakshatra : '';
    const tithiNum = base ? base.tithiNum : 0;
    const isWaxing = tithiStr.includes('растущая');
    const dayLabel = `${String(d).padStart(2,'0')}.${String(m+1).padStart(2,'0')}.${y} — ${WEEKDAYS[wd]}`;
    // подзаголовок как в примере: Растущий 10-й день, стоянка Ревати — день тихий
    let sub='';
    if(base){
      const growth = isWaxing ? 'Растущий' : (tithiStr.includes('убывающая') ? 'Убывающий' : '');
      const n = tithiNum<=15 ? tithiNum : tithiNum-15;
      sub = `${growth} ${n}-й лунный день, стоянка ${nakStr}`;
      // характеристика дня
      let allWindows=0; activities.forEach(a=>{ try{ const dd=Muhurta.dayAt(lat,lon,tz,a.key,dayIdx,30); if(dd&&dd.windows.length) allWindows+=dd.windows.length; }catch(e){} });
      const tone = allWindows===0 ? '— день тихий, без сильных окон. Начинать важное не стоит, лучше доделать текущее.' : (allWindows>6 ? '— день активный, много окон.' : '— день средний.');
      sub += ` ${tone}`;
    }
    let html=`<div class="card" style="padding:14px;line-height:1.45"><div style="font-weight:700;font-size:16px">${dayLabel}</div><div style="color:#444;margin:6px 0 10px;font-size:13px">${sub}</div>`;
    // подсчёт поддержанных сфер
    let supported=[];
    let unsupported=[];
    let rows='';
    activities.forEach(a=>{
      try{
        const day = Muhurta.dayAt(lat,lon,tz,a.key, dayIdx, 30);
        const has = day && day.windows.length>0;
        if(has) supported.push(a.label.toLowerCase());
        else unsupported.push(a.label.toLowerCase());
        let status='', color='', times='';
        if(has){
          color='green';
          status='есть окна';
          times = day.windows.map(w=> `${fmtTime(w.start,tz)} — ${fmtTime(w.end,tz)}`).join('<br>');
        } else {
          color='#888';
          // причина простая без санскрита
          status='чистых окон нет';
        }
        rows+=`<div style="display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #eee;padding:8px 0;align-items:flex-start">
          <div><div style="font-weight:600">${a.label}</div><div style="font-size:11px;color:#666">${a.desc}</div></div>
          <div style="text-align:right;min-width:130px"><div style="color:${color};font-weight:600;font-size:13px">${status}</div>${has ? `<div style="font-size:12px;line-height:1.3;margin-top:2px">${times}</div>` : ''}</div>
        </div>`;
      }catch(e){
        rows+=`<div style="padding:6px 0;border-bottom:1px solid #eee">${a.label} — как обычно</div>`;
      }
    });
    html+=rows;
    // итог как в примере
    if(supported.length===0){
      html+=`<div style="margin-top:12px;padding:10px;background:#fafafa;border-radius:8px;font-size:13px">Для бизнеса, учёбы, здоровья, денег, поездок — чистых окон нет. Начинать важное не стоит — день для отдыха, доделок и подготовки.</div>`;
    } else if(supported.length===1){
      html+=`<div style="margin-top:12px;padding:10px;background:#e8f5e9;border-radius:8px;font-size:13px"><b>Поддержан только один тип дел — ${supported[0]}:</b> там гладко. Остальное — как обычно, без старта важного.</div>`;
    } else {
      html+=`<div style="margin-top:12px;padding:10px;background:#eef4ff;border-radius:8px;font-size:13px">Поддержаны: <b>${supported.join(', ')}</b>. ${unsupported.length? 'Остальное — лучше перенести.' : ''}</div>`;
    }
    html+=`</div>`;
    detail.innerHTML=html;
    detail.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  btnShow?.addEventListener('click',()=>{
    saveProfile();
    hideInputs();
    renderGrid(2026,11);
  });
  btnPdf?.addEventListener('click',()=>{
    alert('Печать на год — выбери год стрелками и нажми PDF (подключу к calendar-pdf.js)');
  });
  if(saved && saved.birth){ hideInputs(); }
  renderGrid(2026,11);

  // ===== Совместимость =====
  const btnCompat=document.getElementById('btn-compat');
  const compatOut=document.getElementById('compat-out');
  function parseBirth(dateStr,timeStr){
    if(!dateStr) return null;
    const [y,m,d]=dateStr.split('-').map(Number);
    const [hh,mm]=(timeStr||'12:00').split(':').map(Number);
    return {y,m,d,hh,mm,tz:3,lat:43.02,lon:44.68};
  }
  function fmtDate(d){ return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear(); }
  btnCompat?.addEventListener('click',()=>{
    const p1=parseBirth(document.getElementById('cp1-birth').value, document.getElementById('cp1-time').value);
    const p2=parseBirth(document.getElementById('cp2-birth').value, document.getElementById('cp2-time').value);
    if(!p1||!p2){ compatOut.innerHTML='<span style="color:red">Заполни обе даты</span>'; return; }
    try{
      const c1=Jyotish.computeChart(p1);
      const c2=Jyotish.computeChart(p2);
      const res=Compat.ashtakoota(c1,c2,'Она','Он');
      let html=`<div style="font-weight:700;margin-bottom:8px">Итог: ${res.total.toFixed(1)} / 36 — ${res.verdict}</div>`;
      html+='<div style="display:grid;gap:6px">';
      res.kutas.forEach(k=>{
        const color=k.score>=k.max*0.6?'green':(k.score===0?'#b00':'#b58900');
        html+=`<div style="display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:4px 0"><span>${k.name} (${k.max})<br><small style="color:#666">${k.detail}</small></span><span style="color:${color};font-weight:600">${k.score.toFixed(1)}</span></div>`;
      });
      html+='</div>';
      html+=`<div style="margin-top:10px;font-size:13px;color:#444">Луна: она — ${c1.planets.Moon.sign} ${c1.planets.Moon.nakshatra}, он — ${c2.planets.Moon.sign} ${c2.planets.Moon.nakshatra}</div>`;
      compatOut.innerHTML=html;
    }catch(e){ compatOut.innerHTML='<span style="color:red">Ошибка: '+e.message+'</span>'; }
  });

  // ===== Периоды =====
  const periodsOut=document.getElementById('periods-out');
  function renderPeriods(){
    const p=parseBirth(birthEl.value, timeEl.value);
    if(!p||!p.y){ periodsOut.innerHTML='Введи дату в календаре'; return; }
    try{
      const chart=Jyotish.computeChart(p);
      const maha=chart.mahadasha;
      const curM=chart.currentMaha, curA=chart.currentAntar;
      let html=`<div style="font-weight:600">Сейчас: <b>${curM.planet}</b> (${fmtDate(curM.start)} — ${fmtDate(curM.end)}), подпериод <b>${curA.planet}</b> (${fmtDate(curA.start)} — ${fmtDate(curA.end)})</div>`;
      html+='<div style="margin-top:10px"><b>Большие периоды:</b><div style="display:grid;grid-template-columns:1fr auto auto;gap:4px 12px;font-size:12px;margin-top:6px">';
      html+='<div style="font-weight:600">Планета</div><div style="font-weight:600">Начало</div><div style="font-weight:600">Конец</div>';
      maha.forEach(md=>{
        const bold=md.planet===curM.planet?'font-weight:700;background:#e8f5e9':'';
        html+=`<div style="${bold}">${md.planet}</div><div>${fmtDate(md.start)}</div><div>${fmtDate(md.end)}</div>`;
      });
      html+='</div></div>';
      // подпериоды текущей
      const antar=Jyotish.antardasha(maha, curM);
      html+='<div style="margin-top:12px"><b>Подпериоды текущего — '+curM.planet+':</b><div style="display:grid;grid-template-columns:1fr auto auto;gap:4px 12px;font-size:12px;margin-top:6px">';
      html+='<div style="font-weight:600">Антара</div><div style="font-weight:600">Начало</div><div style="font-weight:600">Конец</div>';
      antar.forEach(ad=>{
        const bold=ad.planet===curA.planet?'font-weight:700;background:#eef4ff':'';
        html+=`<div style="${bold}">${ad.planet}</div><div>${fmtDate(ad.start)}</div><div>${fmtDate(ad.end)}</div>`;
      });
      html+='</div></div>';
      periodsOut.innerHTML=html;
    }catch(e){ periodsOut.innerHTML='Ошибка: '+e.message; }
  }
  // обновлять периоды при показе вкладки и при изменении даты
  document.querySelectorAll('[data-tab="periods"]').forEach(t=> t.addEventListener('click', renderPeriods));
  btnShow?.addEventListener('click', renderPeriods);
  // сразу если есть сохранённая дата
  if(saved && saved.birth) renderPeriods();
});
