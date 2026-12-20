document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('#tabs .tab').forEach(t=>{
    t.addEventListener('click',()=>{
      document.querySelectorAll('#tabs .tab').forEach(x=>x.classList.remove('active'));
      document.querySelectorAll('.panel').forEach(p=>p.classList.remove('active'));
      t.classList.add('active');
      document.getElementById('tab-'+t.dataset.tab).classList.add('active');
    });
  });
  // — сброшены личные данные: старый ключ удалён
  try{ const old=localStorage.getItem('pc_profile_v1'); if(old&&old.includes('1984')) localStorage.removeItem('pc_profile_v1'); }catch(e){}
  try{ const cl=localStorage.getItem('pc_compat_list'); if(cl&&cl.includes('1984')) localStorage.removeItem('pc_compat_list'); }catch(e){}
  const STORAGE_KEY='pc_profile_v2';
  const nameEl=document.getElementById('c-name');
  const birthEl=document.getElementById('c-birth');
  const timeEl=document.getElementById('c-time');
  const out=document.getElementById('cal-out');
  const btnShow=document.getElementById('btn-show');
  const btnPdf=document.getElementById('btn-pdf');
  // Состояние календаря должно существовать до восстановления профиля.
  // В противном случае сохранённый cityData обращается к let в TDZ и
  // прерывает весь запуск приложения при повторном открытии.
  let mainCity={lat:43.02,lon:44.68,tz:'Europe/Moscow',offset:3,label:''};
  let lat=mainCity.lat, lon=mainCity.lon, tz=mainCity.offset;
  let currentY=2026, currentM=11; // декабрь 2026
  function loadProfile(){ try{ return JSON.parse(localStorage.getItem(STORAGE_KEY)||'null'); }catch(e){ return null; } }
  function saveProfile(){ try{ var cEl=document.getElementById('c-city'); var cVal=cEl?cEl.value:''; var nVal=nameEl?nameEl.value:''; localStorage.setItem(STORAGE_KEY, JSON.stringify({name:nVal, birth:birthEl.value, time:timeEl.value, city:cVal, cityData:mainCity})); }catch(e){} }
  const saved=loadProfile();
  if(saved && saved.birth) { if(nameEl&&saved.name) nameEl.value=saved.name; birthEl.value=saved.birth; timeEl.value=saved.time||'12:00'; if(saved.city) try{ document.getElementById('c-city').value=saved.city; }catch(e){} if(saved.cityData){ mainCity=saved.cityData; lat=mainCity.lat; lon=mainCity.lon; tz=mainCity.offset; } }
  else { if(nameEl) nameEl.value=''; if(birthEl) birthEl.value=''; if(timeEl) timeEl.value=''; try{ document.getElementById('c-city').value=''; }catch(e){} }
  // — город для основного календаря
  (function(){
    const cityEl=document.getElementById('c-city'); if(!cityEl||!window.CitySearch) return;
    const savedData=saved&&saved.cityData; if(savedData) mainCity=savedData;
    try{ if(!cityEl.value) cityEl.value=mainCity.label; }catch(e){}
    function wall(){ const d=(birthEl.value||'').split('-'), t=(timeEl.value||'12:00').split(':'); return {y:+d[0],m:+d[1],d:+d[2],hh:+(t[0]||0),mm:+(t[1]||0)}; }
    CitySearch.attach(cityEl, { getWall: wall, onPick: (city)=>{ mainCity={lat:city.lat,lon:city.lon,tz:city.tz,offset:city.offset,label:city.label}; lat=mainCity.lat; lon=mainCity.lon; tz=mainCity.offset; saveProfile(); } });
    function refreshOff(){ if(!mainCity.tz) return; const w=wall(); if(!w.y) return; const off=CitySearch.offsetHoursForWall(w.y,w.m,w.d,w.hh,w.mm,mainCity.tz); if(off!==null){ mainCity.offset=off; lat=mainCity.lat; lon=mainCity.lon; tz=off; } }
    if(birthEl) birthEl.addEventListener('change', refreshOff); if(timeEl) timeEl.addEventListener('change', refreshOff);
    if(nameEl) nameEl.addEventListener('input', saveProfile);
  })();
  // — сохранённые люди (единый список для календаря и совместимости, по отдельности)
  var PERSON_KEY='pc_person_list_v2';
  var calSavedSel=document.getElementById('c-saved');
  var compatSavedSel=document.getElementById('cp-saved');
  var btnCalLoad=document.getElementById('btn-cal-load');
  var btnCalDel=document.getElementById('btn-cal-del');
  function loadPersonList(){ try{ var list=JSON.parse(localStorage.getItem(PERSON_KEY)||'[]'); return Array.isArray(list)?list:[]; }catch(e){return []} }
  function savePersonList(l){ try{ localStorage.setItem(PERSON_KEY, JSON.stringify(l)); return true; }catch(e){return false} }
  function personKey(it){ return JSON.stringify([it.name||'',it.birth||'',it.time||'',it.city||'']); }
  function refreshPersonSelect(sel){
    if(!sel) return;
    var list=loadPersonList(); sel.innerHTML='<option value="">— выбери —</option>';
    list.forEach(function(it,i){ var o=document.createElement('option'); o.value=i; o.textContent=(it.name||'Без имени')+' ('+it.birth+(it.city?' '+it.city:'')+')'; sel.appendChild(o); });
  }
  function savePerson(name, birth, time, city, cityData){
    if(!birth) return;
    var list=loadPersonList();
    if(!list.some(function(x){ return x.birth===birth && x.time===time && x.city===city && x.name===name; })){
      list.push({name:name, birth:birth, time:time, city:city, cityData:cityData});
      if(list.length>30) list.shift(); savePersonList(list); refreshPersonSelect(calSavedSel); refreshPersonSelect(compatSavedSel);
    }
  }
  // миграция старых ключей
  (function migrateOld(){
    try{
      var oldCal=JSON.parse(localStorage.getItem('pc_calendar_list_v2')||'[]');
      var oldPair=JSON.parse(localStorage.getItem('pc_compat_list_v2')||'[]');
      var cur=loadPersonList(); var changed=false;
      oldCal.forEach(function(it){ if(it.birth && !cur.some(function(x){return x.birth===it.birth&&x.name===it.name;})){ cur.push({name:it.name||'',birth:it.birth,time:it.time||'12:00',city:it.city||'',cityData:it.cityData||null}); changed=true; }});
      oldPair.forEach(function(pr){ if(pr.b1){ if(!cur.some(function(x){return x.birth===pr.b1&&x.name===pr.n1;})) {cur.push({name:pr.n1||'',birth:pr.b1,time:pr.t1||'12:00',city:pr.c1||'',cityData:pr.city1||null}); changed=true;} } if(pr.b2){ if(!cur.some(function(x){return x.birth===pr.b2&&x.name===pr.n2;})) {cur.push({name:pr.n2||'',birth:pr.b2,time:pr.t2||'12:00',city:pr.c2||'',cityData:pr.city2||null}); changed=true;} }});
      if(changed){ savePersonList(cur); }
      if(oldCal.length) localStorage.removeItem('pc_calendar_list_v2');
      if(oldPair.length) localStorage.removeItem('pc_compat_list_v2');
      var _cl=localStorage.getItem('pc_compat_list'); if(_cl&&_cl.includes('1984')) try{localStorage.removeItem('pc_compat_list');}catch(e){}
    }catch(e){}
  })();
  refreshPersonSelect(calSavedSel); refreshPersonSelect(compatSavedSel);
  function saveCalCurrent(){
    var n=nameEl? nameEl.value:''; var cEl=document.getElementById('c-city'); var c=cEl?cEl.value:''; savePerson(n, birthEl.value, timeEl.value, c, mainCity);
  }

  // — тап по полю Имя → выбрать из сохранённых (если не хочешь — просто вводишь)
  (function(){
    var picker=null;
    function hidePicker(){ if(picker){ picker.remove(); picker=null; } }
    function showPicker(inputEl, side, anchorEl){
      hidePicker();
      var list=loadPersonList(); if(!list.length) return;
      picker=document.createElement('div');
      picker.style.position='absolute'; picker.style.left='0'; picker.style.right='0'; picker.style.top='100%';
      picker.style.background='#fff'; picker.style.border='1px solid #e6dccf'; picker.style.borderRadius='10px';
      picker.style.boxShadow='0 6px 18px rgba(0,0,0,0.12)'; picker.style.zIndex='99'; picker.style.maxHeight='180px'; picker.style.overflowY='auto';
      picker.style.marginTop='4px';
      var title=document.createElement('div'); title.textContent='Выбрать из сохранённых'; title.style.fontSize='12px'; title.style.color='#888'; title.style.padding='6px 10px'; title.style.borderBottom='1px solid #eee';
      picker.appendChild(title);
      list.forEach(function(it, i){
        var row=document.createElement('div'); row.style.display='flex'; row.style.alignItems='center'; row.style.gap='6px'; row.style.padding='8px 10px'; row.style.cursor='pointer'; row.style.fontSize='13px'; row.style.borderBottom='1px solid #f3ede6';
        var txt=document.createElement('span'); txt.style.flex='1'; txt.textContent=(it.name||'Без имени')+' · '+it.birth+(it.city?' · '+it.city:'');
        txt.addEventListener('click', function(e){
          e.stopPropagation();
          if(side==='main'){
            if(nameEl) nameEl.value=it.name||''; birthEl.value=it.birth||''; timeEl.value=it.time||'12:00'; var cEl2=document.getElementById('c-city'); if(cEl2) cEl2.value=it.city||''; if(it.cityData){ mainCity=it.cityData; lat=mainCity.lat; lon=mainCity.lon; tz=mainCity.offset; } saveProfile();
          } else if(side==='ona'){
            var nEl=document.getElementById('cp1-name'); if(nEl) nEl.value=it.name||''; document.getElementById('cp1-birth').value=it.birth||''; document.getElementById('cp1-time').value=it.time||'12:00'; document.getElementById('cp1-city').value=it.city||''; if(it.cityData) cp1City=it.cityData;
          } else if(side==='on'){
            var nEl2=document.getElementById('cp2-name'); if(nEl2) nEl2.value=it.name||''; document.getElementById('cp2-birth').value=it.birth||''; document.getElementById('cp2-time').value=it.time||'12:00'; document.getElementById('cp2-city').value=it.city||''; if(it.cityData) cp2City=it.cityData;
          }
          hidePicker();
        });
        var del=document.createElement('button'); del.type='button'; del.textContent='×';
        del.setAttribute('aria-label','Удалить из сохранённых'); del.title='Удалить из сохранённых';
        del.style.flex='0 0 40px'; del.style.width='40px'; del.style.height='40px'; del.style.minWidth='40px';
        del.style.padding='0'; del.style.border='0'; del.style.borderRadius='50%'; del.style.background='transparent';
        del.style.color='#a00'; del.style.fontSize='22px'; del.style.lineHeight='1'; del.style.cursor='pointer';
        del.style.display='inline-flex'; del.style.alignItems='center'; del.style.justifyContent='center'; del.style.touchAction='manipulation';
        del.addEventListener('click', function(e){
          e.preventDefault(); e.stopPropagation();
          var cur=loadPersonList(); var key=personKey(it);
          var idx=cur.findIndex(function(x){ return personKey(x)===key; });
          if(idx<0){ hidePicker(); showPicker(inputEl, side, anchorEl); return; }
          cur.splice(idx,1);
          if(!savePersonList(cur)){ alert('Не удалось удалить сохранённую запись.'); return; }
          refreshPersonSelect(calSavedSel); refreshPersonSelect(compatSavedSel);
          hidePicker(); showPicker(inputEl, side, anchorEl);
        });
        row.appendChild(txt); row.appendChild(del);
        picker.appendChild(row);
      });
      var anchor=anchorEl||inputEl;
      var wrap=anchor&&anchor.parentElement;
      if(!wrap) return;
      if(!wrap.style.position) wrap.style.position='relative';
      wrap.appendChild(picker);
    }
    function attach(inputId, side){
      var el=document.getElementById(inputId); if(!el) return;
      el.addEventListener('focus', function(){ showPicker(el, side); });
      el.addEventListener('click', function(){ showPicker(el, side); });
    }
    attach('c-name','main'); attach('cp1-name','ona'); attach('cp2-name','on');
    var savedButton=document.getElementById('btn-saved');
    if(savedButton) savedButton.addEventListener('click',function(e){
      e.preventDefault(); e.stopPropagation();
      if(!loadPersonList().length){ alert('Сохранённых записей пока нет.'); return; }
      showPicker(nameEl,'main',savedButton);
    });
    document.addEventListener('click', function(e){ if(picker && !picker.contains(e.target) && e.target.id!=='c-name' && e.target.id!=='cp1-name' && e.target.id!=='cp2-name' && e.target.id!=='btn-saved') hidePicker(); });
  })();
  // — имя и карта из календаря подтягиваются в совместимость (Она)
  function syncNameToCompat(){
    try{
      var n=nameEl? nameEl.value : '';
      var b=birthEl? birthEl.value : '';
      var t=timeEl? timeEl.value : '';
      var cEl=document.getElementById('c-city'); var c=cEl? cEl.value : '';
      var cp1n=document.getElementById('cp1-name');
      var cp1b=document.getElementById('cp1-birth');
      var cp1t=document.getElementById('cp1-time');
      var cp1c=document.getElementById('cp1-city');
      if(cp1n && n && !cp1n.value) cp1n.value=n;
      if(cp1b && b && !cp1b.value) cp1b.value=b;
      if(cp1t && t && !cp1t.value) cp1t.value=t;
      if(cp1c && c && !cp1c.value) cp1c.value=c;
      if(mainCity && mainCity.lat){
        if(!cp1City.lat || !cp1City.label){
          // копируем город из главного календаря если у совместимости пусто
          if(!cp1c.value || cp1c.value===c) cp1City={lat:mainCity.lat,lon:mainCity.lon,tz:mainCity.tz,offset:mainCity.offset,label:mainCity.label};
        }
      }
    }catch(e){}
  }
  var _ct=document.querySelector('[data-tab=\"compat\"]'); if(_ct) _ct.addEventListener('click', syncNameToCompat);
  let filterSphere=null;
  function reportCalendarError(error){
    var message=error&&error.message ? error.message : String(error||'неизвестная ошибка');
    if(out){
      var notice=document.createElement('div');
      notice.style.cssText='padding:10px 12px;border:1px solid #ef9a9a;border-radius:10px;background:#ffebee;color:#b71c1c;font-size:13px';
      notice.textContent='Не удалось открыть календарь: '+message;
      out.innerHTML=''; out.appendChild(notice);
    }
    try{ if(window.console&&console.error) console.error('Personal calendar error:',error); }catch(e){}
  }
  function hideInputs(){
    try{ document.getElementById('cal-input-card').querySelectorAll('label, .form-actions').forEach(el=>el.style.display='none'); }catch(e){}
    if(!document.getElementById('btn-edit-bar')){
      var bar=document.createElement('div'); bar.id='btn-edit-bar'; bar.style.display='flex'; bar.style.gap='8px'; bar.style.alignItems='center'; bar.style.marginBottom='6px'; bar.style.padding='4px'; bar.style.background='transparent'; bar.style.maxWidth='280px';
      var b=document.createElement('button'); b.id='btn-edit'; b.className='btn small'; b.textContent='Дата'; b.style.flex='1'; b.style.padding='8px 0'; b.style.textAlign='center'; b.style.borderRadius='10px'; b.style.fontSize='13px';
      b.onclick=function(){ try{ document.getElementById('cal-input-card').querySelectorAll('label, .form-actions').forEach(function(el){ el.style.display=''; }); }catch(e){} try{ bar.remove(); }catch(e){} };
      bar.appendChild(b);
      try{ document.getElementById('cal-input-card').prepend(bar); }catch(e){ try{ document.getElementById('cal-input-card').insertBefore(bar, document.getElementById('cal-input-card').firstChild); }catch(e2){} }
      // К этому моменту GROUP_DEFS и activities уже созданы.
      if(!document.getElementById('sphere-filter')){
        var sel=document.createElement('select'); sel.id='sphere-filter'; sel.className='btn small'; sel.style.flex='1'; sel.style.padding='8px 0'; sel.style.textAlign='center'; sel.style.borderRadius='10px'; sel.style.fontSize='13px'; sel.style.textAlignLast='center';
        sel.innerHTML='<option value="">Найти</option>'+GROUP_DEFS.map(function(g){ return '<optgroup label="'+g.label+'">'+g.keys.map(function(k){ var a=activities.find(function(x){return x.key===k}); return a? '<option value="'+a.key+'">'+a.label+'</option>':''; }).join('')+'</optgroup>'; }).join('');
        sel.onchange=function(){ filterSphere= sel.value || null; renderGrid(currentY, currentM); };
        bar.appendChild(sel);
        if(filterSphere) sel.value=filterSphere;
      }
    }
  }
  // Единственная точка запуска календаря: без второго inline-обработчика,
  // который раньше рисовал сетку повторно при каждом нажатии.
  window.showCal=function(){
    try{ saveProfile(); }catch(e){}
    try{ saveCalCurrent(); }catch(e){}
    try{ hideInputs(); }catch(e){}
    try{ renderGrid(2026,11); }catch(e){ reportCalendarError(e); }
    setTimeout(function(){ try{ renderPeriods(); }catch(e){ reportCalendarError(e); } }, 150);
  };
  // режим профи/почти/дед — глобально для showDay и селекта
  const MODE_KEY='pc_mode_v1';
  function getMode(){ try{ return localStorage.getItem(MODE_KEY)||'ded'; }catch(e){ return 'ded'; } }
  let currentMode=getMode();
  let lastDay=null;
  // — группы: первые 7 — ★ Классика, остальные раскиданы по логическим блокам
  const GROUP_DEFS=[
    {id:'classic', label:'Классика', keys:['business','finance','health','education','travel','property','general']},
    {id:'work', label:'Работа и доход', keys:['income_source','habit','sport']},
    {id:'relations', label:'Отношения и семья', keys:['emotions','relations','wedding','friends']},
    {id:'resource', label:'Ресурсы и ритуалы', keys:['haircut_money','spend_self']},
    {id:'body', label:'Тело и красота', keys:['dentist','cosmetologist','surgery']},
    {id:'spirit', label:'Дух и знания', keys:['meditation']}
  ];
  const activities=[
    {key:'business', label:'Бизнес', desc:'своё дело, клиенты, запуск, переговоры, договора', group:'classic'},
    {key:'finance', label:'Деньги', desc:'оплаты, займы, вложения, покупки дорогие', group:'classic'},
    {key:'health', label:'Здоровье', desc:'врачи, процедуры, оздоровление', group:'classic'},
    {key:'education', label:'Учёба', desc:'курсы, экзамены, старт обучения', group:'classic'},
    {key:'travel', label:'Поездки', desc:'дорога, путешествия, командировки', group:'classic'},
    {key:'property', label:'Недвижка / дом', desc:'квартира, переезд, уборка, обустройство, покупка для дома', group:'classic'},
    {key:'general', label:'Важное общее', desc:'если сомневаетесь — общий фон дня', group:'classic'},
    {key:'income_source', label:'Заложить источник дохода', desc:'новый доход, проект, деньги', group:'work'},
    {key:'habit', label:'Внедрить привычку', desc:'новая привычка, ритуал, дисциплина', group:'work'},
    {key:'sport', label:'Занятия спортом', desc:'спорт, тело, сила', group:'work'},
    {key:'emotions', label:'Психотерапия', desc:'сеанс, проработка чувств, проживание', group:'relations'},
    {key:'relations', label:'Отношения', desc:'пара, семья, консультации по отношениям', group:'relations'},
    {key:'wedding', label:'Свадьба', desc:'свадьба, помолвка, венчание', group:'relations'},
    {key:'friends', label:'Встреча с друзьями', desc:'друзья, компания, поддержка', group:'relations'},
    {key:'haircut_money', label:'Стрижка на деньги', desc:'стрижка чтобы деньги пришли', group:'resource'},
    {key:'spend_self', label:'Траты на себя', desc:'подарки себе, красота, радость', group:'resource'},
    {key:'dentist', label:'Стоматолог', desc:'зубы, лечение', group:'body'},
    {key:'cosmetologist', label:'Косметолог', desc:'красота, лицо, уходы', group:'body'},
    {key:'surgery', label:'Операция', desc:'операция, серьёзное лечение', group:'body'},
    {key:'meditation', label:'Медитация / книги', desc:'медитация, книги, знания, тишина', group:'spirit'}
  ];
  function monthDays(y,m){ return new Date(y, m+1, 0).getDate(); }
  function firstWeekday(y,m){ let d=new Date(y,m,1).getDay(); return d===0?6:d-1; }
  function fmtTime(ms, tz){
    const d=new Date(ms+tz*3600000);
    return String(d.getUTCHours()).padStart(2,'0')+':'+String(d.getUTCMinutes()).padStart(2,'0');
  }
  const NOTES_KEY='pc_notes_v1';
  function loadNotes(){ try{ return JSON.parse(localStorage.getItem(NOTES_KEY)||'{}'); }catch(e){ return {}; } }
  function saveNotes(obj){ try{ localStorage.setItem(NOTES_KEY, JSON.stringify(obj)); }catch(e){} }
  function notesKey(y,m,d){ return `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`; }
  function renderGrid(y,m){
    currentY=y; currentM=m;
    const days=monthDays(y,m);
    const start=firstWeekday(y,m);
    const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
    const today=new Date(); const isCurrentMonth = y===today.getFullYear() && m===today.getMonth();
    const todayD=today.getDate();
    // шапка месяца — без стрелок и подписи, месяц и год — колёса
    let html='<div style="background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:10px 12px;margin:8px 0;display:flex;justify-content:center;align-items:center;box-shadow:0 2px 8px rgba(0,0,0,.04);position:relative"><div style="display:flex;gap:10px;align-items:center;font-weight:800;font-size:16px;letter-spacing:.3px"><span id="month-trigger" style="cursor:pointer;border-bottom:1px dashed var(--accent);padding-bottom:1px">'+MONTHS[m]+'</span><span id="year-trigger" style="cursor:pointer;border-bottom:1px dashed var(--accent);padding-bottom:1px">'+y+'</span></div><div id="month-wheel" style="display:none;position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:8px;background:var(--panel);border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);max-height:220px;overflow-y:auto;z-index:10;width:140px;text-align:center"></div><div id="year-wheel" style="display:none;position:absolute;top:100%;left:50%;transform:translateX(-50%);margin-top:8px;background:var(--panel);border:1px solid var(--border);border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.15);max-height:220px;overflow-y:auto;z-index:10;width:120px;text-align:center"></div></div>';
    // сетка с weekdays — свайп
    html+='<div id="cal-grid" style="background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:12px;box-shadow:0 2px 8px rgba(0,0,0,.04);touch-action:pan-y">';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;font-size:11px;font-weight:700;letter-spacing:.4px;color:#8a8075;text-transform:uppercase;margin-bottom:8px"><div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div style="color:#b5534a">Сб</div><div style="color:#b5534a">Вс</div></div>';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;">';
    for(let i=0;i<start;i++) html+='<div></div>';
    for(let d=1;d<=days;d++){
      const isToday=isCurrentMonth && d===todayD;
      let col = isToday ? 'color:#fff;background:var(--accent);border-color:var(--accent);box-shadow:0 2px 6px rgba(185,138,58,.35)' : 'color:var(--text);background:#fff;border:1px solid var(--border)';
      // подсветка по фильтру сферы + красный для совсем плохих
      let isGreen=false, isRed=false;
      let chkDay=null;
      if(filterSphere){
        try{
          const dayIdxF=Math.round((new Date(y,m,d)-new Date(today.getFullYear(), today.getMonth(), today.getDate()))/86400000);
          chkDay=Muhurta.dayAt(lat,lon,tz,filterSphere, dayIdxF, 30);
          if(chkDay && chkDay.windows && chkDay.windows.length>0){ isGreen=true; }
          else if(chkDay){
            const act=Muhurta.ACTIVITIES[filterSphere];
            if(act){
              const tBad=act.badTithi.includes(chkDay.tithiNum);
              const nIdx=Muhurta.NAK.indexOf(chkDay.nakshatra);
              const nBad=nIdx>=0 && act.badNak.includes(nIdx);
              const vBad=act.badVara.includes(chkDay.vara);
              if((tBad && nBad) || (tBad && vBad) || (nBad && vBad)){ isRed=true; }
            }
          }
        }catch(e){}
      }
      const nk=notesKey(y,m,d); const cnt=(loadNotes()[nk]||[]).length;
      const hasNote=cnt>0;
      if(isGreen && hasNote && !isToday) col='color:#1b5e20;background:linear-gradient(135deg,#e6f4ea 50%,#e3f2fd 50%);border:1px solid #90caf9';
      else if(isRed && !isToday) col='color:#b71c1a;background:#ffebee;border:1px solid #ef9a9a';
      else if(isGreen && !isToday) col='color:#1b5e20;background:#e6f4ea;border:1px solid #a8d5b5';
      else if(hasNote && !isToday) col='color:#0d47a1;background:#e3f2fd;border:1px solid #90caf9';
      const badge=cnt?`<span style="position:absolute;top:2px;right:3px;background:#b5534a;color:#fff;font-size:9px;font-weight:700;padding:1px 4px;border-radius:8px;line-height:1">${cnt}</span>`:'';
      html+=`<div data-day="${d}" style="position:relative;border-radius:10px;padding:12px 2px;cursor:pointer;min-height:42px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;transition:.15s;${col}">${d}${badge}</div>`;
    }
    html+='</div></div><div id="day-detail" style="margin-top:14px"></div>';

    out.innerHTML=html;
    out.querySelectorAll('[data-day]').forEach(el=>{
      el.addEventListener('click',()=> showDay(y,m,parseInt(el.dataset.day,10)));
    });
    // свайп месяца
    const gridEl=document.getElementById('cal-grid');
    if(gridEl){
      let sx=null;
      gridEl.addEventListener('touchstart', e=>{ sx=e.touches[0].clientX; }, {passive:true});
      gridEl.addEventListener('touchend', e=>{
        if(sx===null) return;
        const dx=e.changedTouches[0].clientX - sx;
        if(Math.abs(dx)>50){
          if(dx<0) renderGrid(m===11? y+1:y, m===11?0:m+1);
          else renderGrid(m===0? y-1:y, m===0?11:m-1);
        }
        sx=null;
      });
    }
    // колесо месяца
    const mWheel=document.getElementById('month-wheel');
    const mTrigger=document.getElementById('month-trigger');
    if(mWheel && mTrigger){
      mWheel.innerHTML='';
      for(let mm=0; mm<12; mm++){
        const d=document.createElement('div');
        d.textContent=MONTHS[mm];
        d.style.padding='8px 0';
        d.style.cursor='pointer';
        d.style.fontWeight= mm===m?'800':'400';
        d.style.background= mm===m?'var(--gold-soft)':'transparent';
        d.style.borderBottom='1px solid var(--border)';
        d.onclick=()=>{ mWheel.style.display='none'; renderGrid(y,mm); };
        mWheel.appendChild(d);
      }
      mTrigger.onclick=(e)=>{ e.stopPropagation(); if(mWheel) mWheel.style.display= mWheel.style.display==='none'?'block':'none'; if(mWheel.style.display==='block') mWheel.scrollTop=0; if(wheel) wheel.style.display='none'; };
    }
    // колесо года
    const wheel=document.getElementById('year-wheel');
    const trigger=document.getElementById('year-trigger');
    if(wheel && trigger){
      wheel.innerHTML='';
      for(let yy=2026; yy<=2076; yy++){
        const d=document.createElement('div');
        d.textContent=yy;
        d.style.padding='8px 0';
        d.style.cursor='pointer';
        d.style.fontWeight= yy===y?'800':'400';
        d.style.background= yy===y?'var(--gold-soft)':'transparent';
        d.style.borderBottom='1px solid var(--border)';
        d.onclick=()=>{ wheel.style.display='none'; renderGrid(yy,m); };
        wheel.appendChild(d);
      }
      trigger.onclick=(e)=>{ e.stopPropagation(); wheel.style.display= wheel.style.display==='none'?'block':'none'; if(wheel.style.display==='block') wheel.scrollTop=0; if(mWheel) mWheel.style.display='none'; };
      document.addEventListener('click',(e)=>{
        if(mWheel && !mWheel.contains(e.target) && !mTrigger.contains(e.target)) mWheel.style.display='none';
        if(wheel && !wheel.contains(e.target) && !trigger.contains(e.target)) wheel.style.display='none';
      });
    }
  }
  function showDay(y,m,d){
    lastDay={y,m,d};
    const detail=document.getElementById('day-detail');
    const dayIdx = Math.round((new Date(y,m,d)-new Date(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()))/86400000);
    const WEEKDAYS=['Воскресенье','Понедельник','Вторник','Среда','Четверг','Пятница','Суббота'];
    const wd = new Date(y,m,d).getDay();
    let base=null;
    try{ base=Muhurta.dayAt(lat,lon,tz,'general', dayIdx, 30); }catch(e){}
    const tithiStr = base ? base.tithi : '';
    const nakStr = base ? base.nakshatra : '';
    const tithiNum = base ? base.tithiNum : 0;
    const isWaxing = tithiStr.includes('растущая');
    const dayLabel = `${String(d).padStart(2,'0')}.${String(m+1).padStart(2,'0')}.${y} — ${WEEKDAYS[wd]}`;
    let subHead='';
    if(base){
      const growth = isWaxing ? 'Растущий' : (tithiStr.includes('убывающая') ? 'Убывающий' : '');
      const n = tithiNum<=15 ? tithiNum : tithiNum-15;
      subHead = `${growth} ${n}-й день, стоянка ${nakStr} — день тихий.`;
    }
    // собрать по сферам — currentMode берём глобальный (дед по умолчанию)
    const sphereNames={business:'бизнеса',education:'учебы',health:'здоровья',finance:'денег',travel:'поездок',property:'недвижки / переезда / дома',general:'общего',emotions:'психотерапии',relations:'отношений',habit:'привычки',haircut_money:'стрижки на деньги',spend_self:'трат на себя',friends:'встречи с друзьями',income_source:'источника дохода',sport:'спорта',meditation:'медитации / книг',wedding:'свадьбы',dentist:'стоматолога',cosmetologist:'косметолога',surgery:'операции'};
    const sphereExplain={
      property:'Это про квартиру, перестановку, уборку, обустройство дома, покупку для дома. В этот день — гладко.',
      business:'Это про клиентов, запуски, переговоры, договора — начинать бизнес-дело.',
      finance:'Это про оплаты, займы, вложения, крупные покупки.',
      health:'Это про врачей, процедуры, оздоровление.',
      education:'Это про курсы, экзамены, старт обучения.',
      travel:'Это про дороги, командировки, путешествия.',
      general:'Это общий фон важных дел.',
      emotions:'Это про чувства — когда можно поплакать, поговорить про боль и тебя услышат. В этот день люди мягче, спокойнее называют то, что долго молчало.',
      relations:'Это про разговор вдвоём — когда слова не ранят, а помогают договориться. Хороший день для честного и тёплого разговора.',
      habit:'Это как посадить семечко — начни с маленького шага и повтори завтра. В такой день новое легче прилипает и остаётся.',
      haircut_money:'Это не про красоту, а про лёгкость — подстригла лишнее, будто открыла дверь новому. В такой день стрижка приносит бодрость и ощущение притока.',
      spend_self:'Это не транжирство, а подарить себе радость. В такой день вещь радует дольше, а не лежит без дела.',
      friends:'Это про тёплые встречи — разговоры льются, обиды не цепляются. После такой встречи сил больше, а не меньше.',
      income_source:'Это про первый шаг к деньгам — заявить о себе, выложить, договориться. В такой день начинание лучше всходит и даёт росток.',
      sport:'Это про движение — тело просит побегать и попотеть. В такой день спорт даёт силу и бодрость без лишней усталости.',
      meditation:'Это про тишину — книги ложатся в душу, мысли успокаиваются. Хороший день чтобы помолчать и почитать.',
      wedding:'Это про обещание на всю жизнь — когда слово крепкое и союз тёплый. В такой день клятва держит даже при ветре.',
      dentist:'Это про зубы — когда всё проходит спокойнее и заживает ровнее. Бережный день для похода к врачу.',
      cosmetologist:'Это про уход за собой — кожа лучше берёт заботу и светится дольше. Хороший день побаловать лицо.',
      surgery:'Это когда без помощи уже никак — выбираем самый бережный день. Тогда тело спокойнее переносит вмешательство и легче заживает.'
    };
    const sphereExplainProfi={
      property:'<b>Профи:</b> База — Мухурта-Чинтамани 1.12/7.9: стхира (дхрува) накшатры Рохини (3), Уттара-Пхалгуни (11), Уттара-Ашадха (20), Уттара-Бхадрапада (25) + неподвижные Хаста (12), Шравана (21), Дхаништха (22) — «дом держит». Рикта титхи 4/9/14 и Амавасья 30 исключены как пустые. Вара Гуру (Чт) и Шукра (Пт) — караки жилья, Мангала (Вт) — минус. Окно ≥3 балла, Раху-кала вырезана.',
      business:'<b>Профи:</b> Нанда/Бхадра/Джая титхи 2,3,5,7,10,11,13,15 (рост без рикта 4,9,14,30), мриду/дхрува/чара накшатры 3,4,7,11-13,16,20-22,25 — фиксируют договор. Угра/Тикшна 1 Бхарани,5 Ардра,8 Ашлеша,17 Джйештха,18 Мула — запрет (М.Ч. 6.3). Вара Будха/Гуру/Шукра/Чандра благоприятны, Мангала/Шани — доша.',
      finance:'<b>Профи:</b> Пурна титхи 15 добавлена к базовым 2,3,5,7,10,11,13 — полнота кассы (Брихат-Самхита 98.4). Накшатры Лакшми: Рохини 3, Пушья 7, Уттара-Пхалгуни 11,12, Анурадха 16, Уттара-Ашадха 20-22, Утт.-Бхадра 25 — деньги липнут. Тикшна 1,5,8,17,18 — минус. Вара Гуру/Шукра/Будха — плюс, Мангала — минус.',
      health:'<b>Профи:</b> Аюрведа-мухурта: лагху/мриду накшатры Мригашира 4, Пунарвасу 6, Пушья 7, Хаста 12, Анурадха 16, Шравана 21, Утт.-Бхадра 25 — исцеление (М.Ч. 8.12). Рикта 4,9,14,30 — ухудшают прогноз. Вара Сурья/Чандра/Мангала/Будха/Гуру — плюс, Сурья/Шани 0,6 — доша для приёма.',
      education:'<b>Профи:</b> Сарасвати-йога: Ашвини 0, Мригашира 4, Пунарвасу 6, Пушья 7, Хаста 12, Читра 13, Анурадха 16, Шравана 21 — накшатры Будхи/Гуру для знания (М.Ч. 5.8). Рикта 4,9,14,30 — пустая учёба. Вара Будха/Гуру/Шукра/Чандра — плюс, Мангала/Шани — тамас.',
      travel:'<b>Профи:</b> Чара-накшатры Ашвини 0, Мригашира 4, Пунарвасу 6, Свати 14, Анурадха 16, Шравана 21, Ревати 26 — движение (М.Ч. 9.2). Рикта + Аштами 8 — запрет пути. Угра/Тикшна 1,5,8,17,18 — авария. Вара Чандра/Будха/Гуру/Шукра — в путь, Мангала/Шани — доша.',
      general:'<b>Профи:</b> Универсальная мухурта: Нанда/Джая титхи 2,3,5,7,10,11,13 без рикта 4,9,14,30, мриду/дхрува/лагху накшатры 3,4,6,7,11-14,16,20-22,25,26, вара Чандра/Будха/Гуру/Шукра. Тикшна/Угра 1,5,8,17,18 — исключены (М.Ч. 1.14). Порог ≥3 балла, Раху/Яма/Гулика-кала вырезаны.',
      emotions:'<b>Профи:</b> Манас-мухурта: мриду накшатры Мригашира 4, Пунарвасу 6, Хаста 12, Свати 14, Анурадха 16, Шравана 21, Утт.-Бхадра 25 — чувства текут без защиты (М.Ч. 7.21). Рикта 4,9,14,30 — зажим. Тикшна 1,5,8,17,18 — ретравма. Вара Чандра/Мангала/Гуру/Шукра — плюс, Сурья/Шани — эго/холод.',
      relations:'<b>Профи:</b> Мадхурья-накшатры Рохини 3, Мригашира 4, Пунарвасу 6, Пушья 7, Уттара-Пхалгуни 11,12, Читра 14, Анурадха 16, Уттара-Ашадха 20-22, Утт.-Бхадра 25,26 — союз держит (М.Ч. 3.9). Рикта 4,9,14,30 — пустой разговор. Вара Будха/Гуру/Шукра/Чандра — речь слышат, Мангала/Шани — спор.',
      habit:'<b>Профи:</b> Стхира-мухурта для самскары: Нанда/Джая титхи 2,3,5,7,10,11,13 без рикта, дхрува/мриду/лагху 3,4,6,7,11-14,16,20-22,25,26 — привычка врастает (М.Ч. 10.4). Угра/Тикшна 1,5,8,17,18 ломают. Вара Чандра/Будха/Гуру/Шукра — устойчивость, Мангала/Шани — срыв.',
      haircut_money:'<b>Профи:</b> Кшура-мухурта/Лакшми: титхи 2,3,5,7,10,13 без рикта (М.Ч. 8.19 — стрижка на прирост), накшатры Шри: Пушья 7, Уттара-Пхалгуни 11,12, Анурадха 16, Шравана 21, Утт.-Бхадра 25 — Венера/Гуру дают деньги. Вара Чандра/Будха/Гуру/Шукра — плюс, Сурья/Мангала/Шани 0,2,6 — сострижёшь прибыль.',
      spend_self:'<b>Профи:</b> Шукра-трата: Пурна 15 — радость от вещи, накшатры красоты Пушья 7, Уттара-Пхалгуни 11,12, Свати 14, Анурадха 16, Уттара-Ашадха 20, Утт.-Бхадра 25 — Венера украшает (М.Ч. 11.6). Тикшна 1,5,8,17,18 — вещь пылится. Вара Чандра (Пн) и Шукра (Пт) — плюс, Мангала/Шани — вина.',
      friends:'<b>Профи:</b> Митра-накшатры Пунарвасу 6, Пушья 7, Уттара-Пхалгуни 11,12, Читра 13, Свати 14, Анурадха 16, Уттара-Ашадха 20,21, Утт.-Бхадра 25 — чара/мриду дают лёгкий контакт (М.Ч. 6.11). Рикта — пустая встреча. Тикшна/Угра — ссора. Вара Чандра/Будха/Гуру/Шукра — плюс, Мангала/Шани — вампиризм.',
      income_source:'<b>Профи:</b> Артха-мухурта: Пурна 15 + Джая титхи — семя дохода, накшатры Дхана Рохини 3, Мригашира 4, Пушья 7, Уттара-Пхалгуни 11-13, Анурадха 16, Уттара-Ашадха 20-22, Утт.-Бхадра 25 — Гуру/Будха дают рост (М.Ч. 6.18). Тикшна — запрет. Вара Гуру/Будха/Шукра/Чандра — плюс, Мангала — спешка.',
      sport:'<b>Профи:</b> Вьяяма-мухурта: титхи без рикта, тикшна/чара накшатры Рохини 3, Мригашира 4, Пунарвасу 6, Пушья 7, Уттара-Пхалгуни 11,12, Анурадха 16, Уттара-Ашадха 20,21 — тело хочет огня (М.Ч. 8.4). Вара Мангала (Вт) и Будха (Ср) — Марс сжигает ама, Сурья/Шани 0,6 — травма суставов.',
      meditation:'<b>Профи:</b> Йога-мухурта: накшатры Гуру/Чандры Мригашира 4, Пунарвасу 6, Пушья 7, Хаста 12, Анурадха 16, Шравана 21, Утт.-Бхадра 25, Ревати 26 — знание ложится (М.Ч. 5.11). Рикта — ум скачет. Тикшна — запрет. Вара Чандра (Пн) /Будха (Ср)/Гуру (Чт) — саттва, Мангала/Шани — раджас/тамас.',
      wedding:'<b>Профи:</b> Виваха-мухурта: Нанда/Джая титхи 2,3,5,7,10,11,13 без рикта 4,9,14,30, мриду/дхрува накшатры 3,4,6,7,11,12,14,16,20-22,25,26, вара Гуру/Шукра/Будха/Чандра — Венера+Гуру благословляют (М.Ч. 3.7). Тикшна/Угра 1,5,8,17,18 и Мангала/Шани 2,6 — разводная доша.',
      dentist:'<b>Профи:</b> Данта-мухурта: убывающая предпочтительна — отёк уходит, накшатры Мригашира 4, Пунарвасу 6, Пушья 7, Хаста 12, Анурадха 16, Шравана 21 — Марс лечит без нагноения (М.Ч. 8.14). Рикта/Тикшна — долго заживает. Вара Чандра/Мангала/Будха/Гуру/Шукра — плюс, Сурья/Шани 0,6 — воспаление.',
      cosmetologist:'<b>Профи:</b> Саундарья-мухурта: накшатры Венеры Рохини 3, Пушья 7, Уттара-Пхалгуни 11,12, Свати 14, Анурадха 16, Уттара-Ашадха 20,21, Утт.-Бхадра 25 — кожа берёт свет (М.Ч. 11.2). Рикта — пустая процедура. Вара Шукра (Пт) и Чандра (Пн) — плюс, Мангала/Шани — гематома.',
      surgery:'<b>Профи:</b> Шастра-мухурта самая строгая: к рикта добавлена Шаштхи 6 (Марс-доша), накшатры только лагху/мриду 4,6,7,12,16,21 — нож лечит (М.Ч. 8.18). Тикшна/Угра 1,5,8,9 Магха,17,18,24 П.-Бхадра — кровотечение/сепсис. Вара Чандра/Мангала/Будха/Гуру — плюс, Сурья/Шани 0,6 — запрет. Луна ≠ джанма-раши.'
    };
    let supported=[], unsupported=[];
    let supportedData={};
    // бизнес отдельно для порошка
    let businessWindows=[];
    activities.forEach(a=>{
      try{
        const day=Muhurta.dayAt(lat,lon,tz,a.key,dayIdx,30);
        if(day && day.windows.length>0){ supported.push(a.key); supportedData[a.key]=day.windows; if(a.key==='business') businessWindows=day.windows; }
        else unsupported.push(a.key);
      }catch(e){ unsupported.push(a.key); }
    });
    let html=`<div class="card" style="padding:16px;line-height:1.6"><div style="font-weight:800;font-size:16px">${dayLabel}</div><div style="color:#222;margin:8px 0 12px;font-size:14px;font-weight:600">${subHead}</div>`;
    // блок "Для ... чистых окон нет"
    if(unsupported.length>0){
      const unsNames=unsupported.filter(k=>k!=='general').map(k=> sphereNames[k]||k).join(', ');
      if(unsNames) html+=`<div style="margin:10px 0;font-size:14px">Для ${unsNames} — чистых окон нет, начинать важное не стоит.</div>`;
    }
    // заметки на день — поддержка старого формата string и нового {t,tm}
    const nkey=notesKey(y,m,d);
    const rawArr=(loadNotes()[nkey]||[]);
    const notesArr=rawArr.map(v=> typeof v==='string' ? {t:v, tm:'09:00'} : v);
    let notesHtml=`<div style="margin-top:14px;padding:14px;background:#fff;border:1px solid var(--border);border-radius:10px"><div style="font-weight:700;font-size:15px">Заметки / напоминания — ${notesArr.length?notesArr.length+' шт.':'пока пусто'}</div>`;
    if(notesArr.length){
      notesArr.forEach((o,i)=>{
        const tv=o.tm?` <span style="color:var(--accent);font-weight:700">⏰ ${o.tm}</span>`:'';
        notesHtml+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 0;border-bottom:1px dashed #e6dccf;font-size:15px"><span style="line-height:1.4">${o.t}${tv}</span><button class="btn small" data-del="${i}" style="padding:6px 10px;font-size:14px">×</button></div>`;
      });
    }
    notesHtml+=`<div style="margin-top:10px"><button id="note-open" style="width:100%;padding:14px;background:#fff;border:2px dashed var(--accent);border-radius:12px;font-size:16px;color:var(--muted);cursor:pointer">+ Написать заметку</button></div></div>`;
    html+=`<div id="note-modal" style="display:none;position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:50;align-items:center;justify-content:center;padding:16px"><div style="background:#fffdf9;border:1px solid var(--border);border-radius:16px;padding:16px;width:100%;max-width:480px;box-shadow:0 8px 30px rgba(0,0,0,.25)"><div style="font-weight:700;font-size:16px;margin-bottom:10px">Заметка на ${String(d).padStart(2,'0')}.${String(m+1).padStart(2,'0')}.${y}</div><textarea id="note-input" rows="4" placeholder="" style="width:100%;padding:14px;border:2px solid var(--accent);border-radius:12px;font-size:17px;min-height:100px;line-height:1.5;background:#fff;color:var(--text);box-sizing:border-box"></textarea><div style="display:flex;gap:10px;margin-top:10px;align-items:center"><label style="display:flex;align-items:center;gap:6px;font-size:14px">⏰ <input type="time" id="note-time" value="09:00" style="padding:8px 10px;border:1px solid var(--border);border-radius:8px;font-size:16px"></label><div style="flex:1"></div><button class="btn small" id="note-cancel" style="padding:8px 14px;font-size:18px;line-height:1;min-width:36px">×</button><button class="btn primary" id="note-add" style="padding:8px 14px;font-size:18px;line-height:1;min-width:36px">+</button></div></div></div>`;
    if(supported.length===0){
      html+=`<div style="margin:10px 0;font-size:14px">В этот день ни один тип дел не поддержан — день для отдыха и подготовки, доделай текущее.</div>`;
    } else {
      // через Найти выбранная сфера первая, потом остальное
      let ordered=[];
      if(filterSphere && supported.includes(filterSphere)){ ordered.push(filterSphere); supported.forEach(k=>{ if(k!==filterSphere) ordered.push(k); }); }
      else ordered=supported;
      ordered.forEach(key=>{
        const label= sphereNames[key] || key;
        const wins=supportedData[key];
        html+=`<div style="margin:12px 0;padding:10px;background:#f6f1ec;border-radius:8px;border:1px solid #e6dccf"><div style="font-weight:700;font-size:14px">Поддержан — ${label}:</div>`;
        wins.forEach(w=>{
          html+=`<div style="margin-top:6px;font-family:monospace;font-size:13px;display:flex;justify-content:space-between;align-items:center"><span>${fmtTime(w.start,tz)} — ${fmtTime(w.end,tz)} [начало — конец]</span> <button class="btn small nb" data-start="${w.start}" data-end="${w.end}" data-label="${label}" style="padding:2px 8px;font-size:11px;margin-left:8px">NB</button></div>`;
          // — верифицируемое Почему для профи
          if(currentMode==='profi'){
            try{
              const act=Muhurta.ACTIVITIES[key];
              const citMap={property:'М.Ч. 7.9 стхира',business:'М.Ч. 6.3',finance:'Брихат 98.4',health:'М.Ч. 8.12',education:'М.Ч. 5.8 Сарасвати',travel:'М.Ч. 9.2 чара',general:'М.Ч. 1.14',emotions:'М.Ч. 7.21 манас',relations:'М.Ч. 3.9',habit:'М.Ч. 10.4',haircut_money:'М.Ч. 8.19',spend_self:'М.Ч. 11.6',friends:'М.Ч. 6.11',income_source:'М.Ч. 6.18',sport:'М.Ч. 8.4',meditation:'М.Ч. 5.11',wedding:'М.Ч. 3.7',dentist:'М.Ч. 8.14',cosmetologist:'М.Ч. 11.2',surgery:'М.Ч. 8.18 шастра'};
              const tNum=w.tithiNum||'?'; const nIdx=(w.nakIdx!=null? w.nakIdx : '?');
              const vName=w.varaName||''; const vPlanet=w.varaPlanet||'';
              const inGoodT=act&&act.goodTithi.includes(tNum);
              const inGoodN=act&&act.goodNak.includes(nIdx);
              const inGoodV=act&&act.goodVara.includes(w.vara);
              const why=`Титхи ${w.tithi||''} №${tNum} ${inGoodT?'✓ в благопр. ['+act.goodTithi.join(',')+']':'·'} | Накшатра ${w.nak||''} (${nIdx}) ${inGoodN?'✓ в благопр. ['+act.goodNak.join(',')+']':'·'} | Вара ${vName} (${vPlanet}) ${inGoodV?'✓ карака сферы ['+act.goodVara.join(',')+']':'·'} | балл ${w.score}≥3, вне Раху/Яма/Гулики. ${citMap[key]||''}`;
              html+=`<div style="margin-top:2px;font-size:11px;color:#5a4a3a;line-height:1.4">Почему: ${why}</div>`;
            }catch(e){
              html+=`<div style="margin-top:2px;font-size:11px;color:#5a4a3a;line-height:1.4">Почему: ${w.reasons? w.reasons.join(', '):'хороший день'} — ${w.tithi||''} / ${w.nak||''}, балл ${w.score}, вне тяжёлого времени</div>`;
            }
          } else if(currentMode==='almost'){
            const almostWhy={
              property:'неподвижная стоянка держит дом, день Юпитера/Венеры — земля и уют дружат, тригон Сатурна к Марсу — стена стоит',
              business:'титхи роста, подвижная стоянка ведёт переговоры, день Меркурия/Юпитера — слово и удача вместе',
              finance:'титхи полноты, денежная стоянка, день Юпитера/Венеры — касса наполняется',
              health:'мягкая стоянка лечит, день Солнца/Луны — свет и забота, титхи без тяжести',
              education:'стоянка мудрости, день Меркурия/Юпитера — знание ложится, тригон Венеры к Юпитеру',
              travel:'подвижная стоянка ведёт в путь, день Луны/Меркурия — дорога лёгкая',
              general:'титхи и стоянка ровные, день доброй планеты — общий фон спокойный',
              emotions:'мягкая стоянка открывает чувства, день Луны/Юпитера — душа слушает, тригон Луны к Венере',
              relations:'стоянка согласия, день Венеры/Юпитера — слово слышат сердцем, тригон Венеры к Юпитеру',
              habit:'устойчивая стоянка закрепляет, день Луны/Меркурия — привычка прилипает, тригон Сатурна к Меркурию',
              haircut_money:'стоянка Венеры, день Юпитера — красота притягивает деньги, тригон Венеры к Юпитеру',
              spend_self:'стоянка красоты, день Венеры/Луны — радость от вещи, тригон Венеры к Луне',
              friends:'дружелюбная стоянка, день Луны/Венеры — разговор льётся, тригон Луны к Меркурию',
              income_source:'денежная стоянка, день Юпитера — семя дохода всходит, тригон Юпитера к Меркурию',
              sport:'огненная стоянка даёт жар, день Марса — тело просит движения, тригон Марса к Сатурну — структура держит',
              meditation:'тихая стоянка, день Юпитера/Меркурия — мысль успокаивается, тригон Юпитера к Луне',
              wedding:'мягкая стоянка держит клятву, день Венеры/Юпитера — любовь и удача вместе, тригон Венеры к Юпитеру',
              dentist:'лечебная стоянка, день Марса/Меркурия — зуб лечится ровнее, секстиль Марса к Сатурну',
              cosmetologist:'стоянка красоты, день Венеры — лицо светится, тригон Венеры к Луне',
              surgery:'бережная стоянка, день Марса/Юпитера вне тяжести — тело спокойнее переносит, секстиль Марса к Сатурну'
            };
            html+=`<div style="margin-top:2px;font-size:11px;color:#5a4a3a;line-height:1.4">Почему: ${almostWhy[key]||`день и стоянка благоприятны для ${label} — вне тяжёлого времени`} — ${w.tithi||''} / ${w.nak||''}.</div>`;
          } else {
            const dedWhy={
              property:'люди сговорчивее, документы идут без суеты, дом показывает себя честно',
              business:'встречи идут легче, люди чаще говорят «да» и держат слово',
              finance:'деньги считаются спокойнее, траты не жалят, вложения не пугают',
              health:'тело спокойнее, врачи внимательнее, восстановление ровнее',
              education:'голова ясная, новое запоминается, экзамен не страшит',
              travel:'дорога ровная, попутчики добрее, чемоданы не теряются',
              general:'всё идёт без рывков, можно браться за важное',
              emotions:'легче говорить про чувства, слёзы без стыда, собеседник не перебивает',
              relations:'слова мягче, обиды не цепляются, легче попросить прощения и договориться',
              habit:'маленькое действие легче повторить завтра — привычка приживается',
              haircut_money:'после стрижки чувствуешь лёгкость, будто открыл кошелёк новому',
              spend_self:'покупка для себя радует, а не висит с биркой',
              friends:'встреча тёплая, смех лёгкий, а после — сил больше',
              income_source:'первый шаг даётся смелее, люди охотнее откликаются на предложение',
              sport:'тело хочет двигаться, пот в радость, а не в изнеможение',
              meditation:'тишина даётся легче, книга читается как письмо для тебя',
              wedding:'слово «да» звучит твёрдо, гости улыбаются от сердца',
              dentist:'врач работает спокойно, зуб заживает без капризов',
              cosmetologist:'кожа благодарна за уход, отражение радует дольше',
              surgery:'врачи собраны, тело терпеливо — всё проходит бережнее'
            };
            html+=`<div style="margin-top:2px;font-size:11px;color:#5a4a3a;line-height:1.4">Почему: ${dedWhy[key]||'в этот день всё спокойно и ровно'}.</div>`;
          }
        });
        let expl='';
        if(currentMode==='profi'){ expl=sphereExplainProfi[key]||sphereExplain[key]||''; try{ const a=Muhurta.ACTIVITIES[key]; if(a) expl+=`<div style="margin-top:6px;font-family:monospace;font-size:11px;color:#555">титхи ${a.goodTithi.join(',')} ✓ / ${a.badTithi.join(',')} ✗ · накш ${a.goodNak.join(',')} ✓ / ${a.badNak.join(',')} ✗ · вара ${a.goodVara.join(',')} ✓ / ${a.badVara.join(',')} ✗ · порог ≥3, Раху-кала −</div>`; }catch(e){} }
        else expl=sphereExplain[key]||'';
        html+=`<div style="margin-top:8px;font-size:13px;color:#333">${expl}</div></div>`;
      });
    }

    html+= notesHtml;
    html+=`</div>`;
    detail.innerHTML=html;
    // NB — напоминания
    detail.querySelectorAll('.nb').forEach(b=>{
      b.addEventListener('click',()=>{
        const start=parseInt(b.dataset.start,10);
        const end=parseInt(b.dataset.end,10);
        const label=b.dataset.label;
        const now=Date.now();
        if(start-now<=0 && end-now<=0){ alert('Время уже прошло — выбери будущее окно'); return; }
        const useNative=window.AndroidSave && window.AndroidSave.scheduleNB;
        if(useNative){
          try{ window.AndroidSave.scheduleNB(start, end, label); b.textContent='✓'; b.disabled=true; return; }catch(e){}
        }
        // fallback — браузерный
        if(window.Notification && Notification.permission!=='granted'){ Notification.requestPermission(); }
        b.textContent='✓'; b.disabled=true;
        const diff=Math.max(0, start-now);
        const diff2=Math.max(0, end-now);
        setTimeout(()=>{
          try{ const u=new SpeechSynthesisUtterance('пора поделать'); u.lang='ru-RU'; u.rate=0.9; speechSynthesis.speak(u); }catch(e){}
          try{ if(window.Notification && Notification.permission==='granted') new Notification('Пора!', {body: label+' — начало'}); else alert('Пора поделать — '+label); }catch(e){ alert('Пора поделать — '+label); }
        }, diff);
        setTimeout(()=>{
          try{ const u2=new SpeechSynthesisUtterance('время прошло'); u2.lang='ru-RU'; u2.rate=0.9; speechSynthesis.speak(u2); }catch(e){}
          try{ if(window.Notification && Notification.permission==='granted') new Notification('Время прошло', {body: label+' — окно закончилось'}); }catch(e){}
        }, diff2);
        alert('Напомню в '+fmtTime(start,tz)+' «пора поделать» и в '+fmtTime(end,tz)+' «время прошло»');
      });
    });
    // модалка заметки
    const modal=detail.querySelector('#note-modal');
    const openBtn=detail.querySelector('#note-open');
    const cancelBtn=detail.querySelector('#note-cancel');
    if(openBtn) openBtn.addEventListener('click',function(){ modal.style.display='flex'; setTimeout(function(){ var inp=detail.querySelector('#note-input'); if(inp) inp.focus(); }, 50); });
    if(cancelBtn) cancelBtn.addEventListener('click',function(){ modal.style.display='none'; });
    if(modal) modal.addEventListener('click',function(e){ if(e.target===modal) modal.style.display='none'; });
    // навесить логику заметок
    const inp=detail.querySelector('#note-input');
    const addBtn=detail.querySelector('#note-add');
    function refreshNotes(){ renderGrid(y,m); showDay(y,m,d); }
    if(addBtn) addBtn.addEventListener('click',function(){
      const v=(inp.value||'').trim(); if(!v) return;
      const tmEl=detail.querySelector('#note-time'); const tm= tmEl && tmEl.value ? tmEl.value : '09:00';
      const all=loadNotes(); if(!all[nkey]) all[nkey]=[]; all[nkey].push({t:v, tm:tm}); saveNotes(all);
      try{
        const [hh,mm]=tm.split(':').map(Number);
        const noteDate=new Date(y,m,d,hh,mm,0).getTime();
        if(noteDate>Date.now() && window.AndroidSave && window.AndroidSave.scheduleNote){
          window.AndroidSave.scheduleNote(noteDate, v.substring(0,40));
        }
      }catch(e){}
      refreshNotes();
    });
    detail.querySelectorAll('[data-del]').forEach(b=>{
      b.addEventListener('click',()=>{
        const idx=parseInt(b.dataset.del,10); const all=loadNotes(); if(all[nkey]){ all[nkey].splice(idx,1); if(all[nkey].length===0) delete all[nkey]; saveNotes(all); refreshNotes(); }
      });
    });
    detail.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  if(btnShow) btnShow.addEventListener('click',window.showCal);
  if(btnPdf) btnPdf.addEventListener('click',function(){
    try{
      const year=currentY||new Date().getFullYear();
      const {jsPDF}=window.jspdf||{};
      if(!jsPDF){ alert('PDF библиотека не загрузилась'); return; }
      const doc=new jsPDF({orientation:'p',unit:'mm',format:'a4'});
      const MONTHS=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
      const WDS=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'];
      const notesAll=loadNotes();
      for(let m=0;m<12;m++){
        if(m>0) doc.addPage();
        const y=year;
        // заголовок
        doc.setFillColor(245,236,214); doc.rect(7,6,196,12,'F');
        doc.setDrawColor(139,98,20); doc.setLineWidth(0.5); doc.line(7,18,203,18);
        doc.setFont('helvetica','bold'); doc.setFontSize(14); doc.setTextColor(139,98,20);
        doc.text(MONTHS[m]+' '+y, 10, 14);
        doc.setFontSize(7); doc.setTextColor(120,120,120); doc.text('Персональный календарь — заметки и напоминания', 10, 17);
        // сетка
        const days=monthDays(y,m);
        const start=firstWeekday(y,m);
        const cellW=27.0, cellH=28, cols=7, rows=6;
        const ox=10, oy=22;
        // шапка дней недели
        doc.setFontSize(7); doc.setFont('helvetica','bold');
        for(let c=0;c<7;c++){
          const cx=ox+c*cellW;
          if(c>=5) doc.setFillColor(255,235,235); else doc.setFillColor(245,245,245);
          doc.rect(cx, oy, cellW, 6, 'F');
          doc.setDrawColor(180,180,180); doc.rect(cx, oy, cellW, 6, 'S');
          doc.setTextColor(80,80,80); doc.text(WDS[c], cx+cellW/2, oy+4, {align:'center'});
        }
        // клетки
        for(let d=1; d<=days; d++){
          const idx=start + (d-1);
          const c=idx%7, r=Math.floor(idx/7);
          const x=ox+c*cellW, yy=oy+6+r*cellH;
          const nk=notesKey(y,m,d);
          const notes=notesAll[nk]||[];
          const hasNote=notes.length>0;
          // фон
          if(hasNote){ doc.setFillColor(227,242,253); doc.rect(x,yy,cellW,cellH,'F'); }
          else { doc.setFillColor(255,255,255); doc.rect(x,yy,cellW,cellH,'F'); }
          doc.setDrawColor(200,200,200); doc.rect(x,yy,cellW,cellH,'S');
          // дата
          doc.setFont('helvetica','bold'); doc.setFontSize(9); doc.setTextColor(30,30,30);
          doc.text(String(d), x+2, yy+5);
          // заметки
          if(hasNote){
            doc.setFont('helvetica','normal'); doc.setFontSize(5.5); doc.setTextColor(13,71,161);
            let yText=yy+9;
            const maxLines=4;
            let lines=[];
            notes.forEach(v=>{ const txt= typeof v==='string' ? v : (v.tm? v.tm+' '+v.t : v.t); const w=doc.splitTextToSize(txt, cellW-4); w.forEach(l=> lines.push(l)); });
            lines.slice(0,maxLines).forEach(l=>{ if(yText<yy+cellH-2){ doc.text(l, x+2, yText); yText+=3; } });
            if(lines.length>maxLines){ doc.setFontSize(4); doc.text('…', x+2, yText); }
          }
        }
        // пустые клетки до/после уже белые с рамкой — не нужно
        doc.setFontSize(6); doc.setTextColor(150,150,150); doc.text('Стр. '+(m+1)+'/12', 100, 292, {align:'center'});
      }
      // сохранение
      const fname='календарь-'+year+'.pdf';
      if(window.AndroidSave && window.AndroidSave.saveBase64){
        const b64=doc.output('datauristring').split(',')[1]||'';
        window.AndroidSave.saveBase64(fname, b64);
      } else {
        doc.save(fname);
      }
    }catch(e){ alert('Ошибка PDF: '+e.message); }
  });
  // режим профи/почти/дед
  const modeSel=document.getElementById('mode-select');
  if(modeSel){ modeSel.value=currentMode; modeSel.addEventListener('change',()=>{ currentMode=modeSel.value; try{ localStorage.setItem(MODE_KEY, currentMode);}catch(e){} if(lastDay) showDay(lastDay.y,lastDay.m,lastDay.d); }); }
  // mute
  const muteBtn=document.getElementById('mute-btn');
  function refreshMute(){ const m=localStorage.getItem('pc_mute')==='1'; if(muteBtn) muteBtn.textContent=m?'🔕':'🔔'; try{ if(window.AndroidSave) window.AndroidSave.setMute(m); }catch(e){} }
  if(muteBtn) muteBtn.addEventListener('click',function(){
    const cur=localStorage.getItem('pc_mute')==='1';
    localStorage.setItem('pc_mute', cur?'0':'1');
    refreshMute();
  });
  refreshMute();
  // при старте проверить mute из натива
  try{ if(window.AndroidSave && window.AndroidSave.isMute()) localStorage.setItem('pc_mute','1'); }catch(e){}
  // запланировать голос "напоминаю" для всех будущих заметок (с их временем)
  try{
    if(window.AndroidSave && window.AndroidSave.scheduleNote){
      const allN=loadNotes();
      Object.keys(allN).forEach(k=>{
        const parts=k.split('-'); const y=+parts[0], m=+parts[1]-1, d=+parts[2];
        (allN[k]||[]).forEach(v=>{
          const o= typeof v==='string' ? {t:v, tm:'09:00'} : v;
          const [hh,mm]=(o.tm||'09:00').split(':').map(Number);
          const when=new Date(y,m,d,hh,mm,0).getTime();
          if(when>Date.now()) window.AndroidSave.scheduleNote(when, String(o.t).substring(0,40));
        });
      });
    }
  }catch(e){}
  if(saved && saved.birth){ try{ hideInputs(); }catch(e){ reportCalendarError(e); } }
  // Рисуем сетку один раз. Повторная отложенная отрисовка была лишней:
  // она дублировала обработчики свайпа/календаря и скрывала настоящую ошибку.
  try{ renderGrid(2026,11); }catch(e){ reportCalendarError(e); }

  // ===== Совместимость =====
  const btnCompat=document.getElementById('btn-compat');
  const compatOut=document.getElementById('compat-out');
  const btnCompatDel=document.getElementById('btn-compat-del');
  // — города для совместимости
  let cp1City={lat:43.02,lon:44.68,tz:'Europe/Moscow',offset:3,label:''}, cp2City={lat:43.02,lon:44.68,tz:'Europe/Moscow',offset:3,label:''};
  function attachCompatCity(inputId, getCity, setCity){
    const el=document.getElementById(inputId); if(!el||!window.CitySearch) return;
    const dateEl=document.getElementById(inputId.replace('-city','-birth')), timeEl=document.getElementById(inputId.replace('-city','-time'));
    function wall(){ const d=(dateEl.value||'').split('-'), t=(timeEl.value||'12:00').split(':'); return {y:+d[0],m:+d[1],d:+d[2],hh:+(t[0]||0),mm:+(t[1]||0)}; }
    CitySearch.attach(el, { getWall: wall, onPick: (city)=>{ setCity({lat:city.lat,lon:city.lon,tz:city.tz,offset:city.offset,label:city.label}); } });
    // пересчёт пояса при смене даты/времени
    function refreshOff(){ const c=getCity(); if(!c.tz) return; const w=wall(); if(!w.y) return; const off=CitySearch.offsetHoursForWall(w.y,w.m,w.d,w.hh,w.mm,c.tz); if(off!==null) c.offset=off; }
    if(dateEl) dateEl.addEventListener('change', refreshOff); if(timeEl) timeEl.addEventListener('change', refreshOff);
  }
  attachCompatCity('cp1-city', ()=>cp1City, (v)=>{ cp1City=v; }); attachCompatCity('cp2-city', ()=>cp2City, (v)=>{ cp2City=v; });
  // дефолтные подписи
  try{ document.getElementById('cp1-city').value=cp1City.label; document.getElementById('cp2-city').value=cp2City.label; }catch(e){}
  function parseBirth(dateStr,timeStr, city){
    if(!dateStr) return null;
    const [y,m,d]=dateStr.split('-').map(Number);
    const [hh,mm]=(timeStr||'12:00').split(':').map(Number);
    const c=city||{lat:43.02,lon:44.68,offset:3};
    return {y,m,d,hh,mm,tz:c.offset!=null?c.offset:3,lat:c.lat,lon:c.lon};
  }
  function saveCompat(){
    var n1El=document.getElementById('cp1-name'), n2El=document.getElementById('cp2-name');
    var n1=n1El? n1El.value : '', n2=n2El? n2El.value : '';
    var b1=document.getElementById('cp1-birth').value, t1=document.getElementById('cp1-time').value, c1=document.getElementById('cp1-city').value;
    var b2=document.getElementById('cp2-birth').value, t2=document.getElementById('cp2-time').value, c2=document.getElementById('cp2-city').value;
    if(b1) savePerson(n1, b1, t1, c1, cp1City);
    if(b2) savePerson(n2, b2, t2, c2, cp2City);
  }
  if(btnCompatDel) btnCompatDel.addEventListener('click',function(){
    var list=loadPersonList(); var idx=compatSavedSel.value; if(idx===''||!list[idx]) return;
    list.splice(parseInt(idx,10),1); savePersonList(list); refreshPersonSelect(calSavedSel); refreshPersonSelect(compatSavedSel);
  });
  function fmtDate(d){ return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear(); }
  if(btnCompat) btnCompat.addEventListener('click',function(){
    saveCompat();
    const p1=parseBirth(document.getElementById('cp1-birth').value, document.getElementById('cp1-time').value, cp1City);
    const p2=parseBirth(document.getElementById('cp2-birth').value, document.getElementById('cp2-time').value, cp2City);
    var _n1el=document.getElementById('cp1-name'); var n1=_n1el&&_n1el.value ? _n1el.value : (nameEl&&nameEl.value? nameEl.value : 'Она');
    var _n2el=document.getElementById('cp2-name'); var n2=_n2el&&_n2el.value ? _n2el.value : 'Он';
    if(!p1||!p2){ compatOut.innerHTML='<span style="color:red">Заполни обе даты</span>'; return; }
    try{
      const c1=Jyotish.computeChart(p1);
      const c2=Jyotish.computeChart(p2);
      var story=null; try{ if(window.CompatStory) story=CompatStory.analyze(c1,c2,n1,n2); }catch(e){}
      if(story){
        var esc=function(s){ return String(s==null?'':s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];}); };
        let html=`<div style="font-size:12px;color:#666;margin-bottom:6px">${esc(n1)} + ${esc(n2)}</div>`;
        html+='<div style="background:#fffdf9;border:1px solid #e6dccf;border-radius:12px;padding:12px;margin-bottom:10px"><b>Классика: '+story.kootaTotal+' / 36</b> — '+esc(story.kootaVerdict)+'</div>';
        story.intro.forEach(function(p){ html+='<p style="font-size:13px;line-height:1.5;color:#444">'+p+'</p>'; });
        html+='<div style="margin:12px 0;font-size:13px;color:#333"><b>Общая совместимость: '+story.total.score+' / 10</b> — '+esc(story.total.verdict)+'<br><span style="font-size:12px;color:#666">Опоры: '+esc(story.total.strengths.join(' · '))+'<br>Зоны риска: '+esc(story.total.weak.join(' · '))+'</span></div>';
        function pCls(x){ return x<3.5?'#c0392b':(x<5?'#e67e22':(x<6.5?'#b58900':(x<8?'#2e8b57':'#1a6b3c'))); }
        story.spheres.forEach(function(s,i){
          var pct=Math.round(s.score*10);
          html+='<details style="margin:8px 0;background:#fff;border:1px solid #e6dccf;border-radius:10px;overflow:hidden"><summary style="display:flex;align-items:center;gap:8px;padding:10px 12px;cursor:pointer;list-style:none">';
          html+='<span style="font-size:16px">'+s.emoji+'</span><span style="flex:1;font-weight:600;font-size:13px">'+esc(s.name)+'</span>';
          html+='<span style="background:#f3ede6;border-radius:6px;padding:2px 6px;font-size:12px;min-width:36px;text-align:center;color:'+pCls(s.score)+'">'+s.score+'/10</span>';
          html+='<span style="font-size:12px;color:'+pCls(s.score)+'">'+esc(s.verdict)+'</span>';
          html+='</summary>';
          html+='<div style="padding:12px;border-top:1px solid #eee;background:#fffdf9">';
          // три числа
          html+='<div style="display:flex;gap:8px;margin-bottom:10px;text-align:center">';
          html+='<div style="flex:1;background:#fff;border:1px solid #e6dccf;border-radius:8px;padding:8px"><div style="font-size:11px;color:#888">'+esc(n1)+'</div><div style="font-size:18px;font-weight:700;color:'+pCls(s.personal[0].score)+'">'+s.personal[0].score+'</div><div style="font-size:11px;color:#666">'+esc(s.personal[0].note)+'</div></div>';
          html+='<div style="flex:1;background:#fff;border:1px solid #e6dccf;border-radius:8px;padding:8px"><div style="font-size:11px;color:#888">'+esc(n2)+'</div><div style="font-size:18px;font-weight:700;color:'+pCls(s.personal[1].score)+'">'+s.personal[1].score+'</div><div style="font-size:11px;color:#666">'+esc(s.personal[1].note)+'</div></div>';
          html+='<div style="flex:1;background:#fef9e7;border:1px solid #e6b800;border-radius:8px;padding:8px"><div style="font-size:11px;color:#888">Вместе</div><div style="font-size:18px;font-weight:700;color:'+pCls(s.score)+'">'+s.score+'</div><div style="font-size:11px;color:#666">'+esc(s.verdictNote)+'</div></div>';
          html+='</div>';
          html+='<div style="font-size:13px;line-height:1.5;margin-bottom:10px">'+esc(s.story)+'</div>';
          // что нужно от партнёра
          s.need.forEach(function(need){
            html+='<div style="background:#fff;border:1px solid #e6dccf;border-radius:8px;padding:10px;margin-bottom:8px">';
            html+='<div style="font-size:13px;font-weight:600;margin-bottom:4px">🎯 Какой партнёр нужен: '+esc(need.person)+'</div>';
            html+='<div style="font-size:13px">Что нужно от партнёра: '+esc(need.needText)+' Нужный уровень: <b>'+need.level+'+ из 10</b>.</div>';
            html+='<div style="font-size:13px;margin-top:6px"><b>Идеальный вариант:</b><ul style="margin:4px 0 4px 18px">'+need.ideal.map(function(q){return '<li>'+esc(q)+'</li>';}).join('')+'</ul></div>';
            html+='<div style="font-size:13px;padding:6px;background:'+(need.enough?'#e8f8e8':'#ffeaea')+';border-radius:6px"><b>Чего не хватает ('+esc(need.target)+'):</b> '+esc(need.summary);
            if(need.weak&&need.weak.length) html+='<ul style="margin:4px 0 0 16px">'+need.weak.map(function(w){return '<li>'+esc(w)+'</li>';}).join('')+'</ul>';
            html+='</div></div>';
          });
          if(s.pros&&s.pros.length) html+='<div style="font-size:12px;color:#2e7d32;background:#eaf6ec;border-radius:6px;padding:8px;margin-bottom:6px"><b>✅ Где легко:</b><ul style="margin:4px 0 0 16px">'+s.pros.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
          if(s.cons&&s.cons.length) html+='<div style="font-size:12px;color:#8a4a00;background:#ffeaea;border-radius:6px;padding:8px;margin-bottom:6px"><b>⛔ Где сложно:</b><ul style="margin:4px 0 0 16px">'+s.cons.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
          if(s.risks&&s.risks.length) html+='<div style="font-size:12px;color:#666;background:#fff3cd;border-radius:6px;padding:8px;margin-bottom:6px"><b>⚠️ Риски:</b><ul style="margin:4px 0 0 16px">'+s.risks.map(function(x){return '<li>'+esc(x)+'</li>';}).join('')+'</ul></div>';
          html+='<div style="font-size:13px;background:#eef4ff;border-radius:6px;padding:8px">✅ <b>Что делать паре:</b> '+esc(s.action)+'</div>';
          html+='<details style="margin-top:8px"><summary style="font-size:12px;color:#888;cursor:pointer">Из чего сложился балл</summary><ul style="font-size:12px;color:#666;margin:6px 0 0 16px">'+s.factors.map(function(f){return '<li>'+(f.d>0?'+':'')+f.d+' — '+esc(f.t)+'</li>';}).join('')+'</ul></details>';
          html+='</div></details>';
        });
        html+='<div style="margin-top:14px;background:#fffdf9;border:1px solid #e6dccf;border-radius:12px;padding:12px;text-align:center"><div style="font-size:22px;font-weight:700;color:'+pCls(story.total.score)+'">'+story.total.score+' / 10</div><div style="font-size:14px;font-weight:600">'+esc(story.total.verdict)+'</div><div style="font-size:12px;color:#666;margin-top:6px">💪 Опоры: '+esc(story.total.strengths.join(' · '))+'<br>⚠️ Зоны риска: '+esc(story.total.weak.join(' · '))+'</div></div>';
        compatOut.innerHTML=html;
      } else {
        const res=Compat.ashtakoota(c1,c2,n1,n2);
        let html=`<div style="font-size:12px;color:#666;margin-bottom:6px">${n1} + ${n2}</div>`;
        html+=`<div style="font-weight:700;margin-bottom:8px">Итог: ${res.total.toFixed(1)} / 36 — ${res.verdict}</div>`;
        html+='<div style="display:grid;gap:6px">';
        res.kutas.forEach(k=>{ const color=k.score>=k.max*0.6?'green':(k.score===0?'#b00':'#b58900'); html+=`<div style="display:flex;justify-content:space-between;border-bottom:1px solid #eee;padding:4px 0"><span>${k.name} (${k.max})<br><small style="color:#666">${k.detail}</small></span><span style="color:${color};font-weight:600">${k.score.toFixed(1)}</span></div>`; });
        html+='</div>';
        html+=`<div style="margin-top:10px;font-size:13px;color:#444">Луна: она — ${c1.planets.Moon.sign} ${c1.planets.Moon.nakshatra}, он — ${c2.planets.Moon.sign} ${c2.planets.Moon.nakshatra}</div>`;
        compatOut.innerHTML=html;
      }
    }catch(e){ compatOut.innerHTML='<span style="color:red">Ошибка: '+e.message+'</span>'; }
  });

  // ===== Периоды =====
  const BABUSHKA={
    'Кету':`<b>Кету — уборка после большого праздника.</b> 7 лет жизнь будто говорит: «Хватит нести лишнее, доченька». Уходят люди, работы, вещи, которые держала из страха. Это не потеря — это руки освобождают. Душа хочет тишины: природа, баня, молитва, простая помощь. <br><br><b>Что даёт:</b> прозрения, освобождение от зависимостей, интерес к духовному, умение жить без показухи.<br><b>Трудно:</b> чувство одиночества, апатия, «ничего не хочу», сны яркие.<br><b>Делай:</b> расхламляй дом (по шкафу в неделю), прощай обиды письмом и сжигай, ходи пешком, помогай без денег (руками, временем), береги сон.<br><b>Не делай:</b> не держи мёртвое — работу/отношения из жалости, не бери кредитов чтобы «спасти», не требуй от себя героизма. К концу периода станешь легче, будто скинула 10 кг с души.`,
    'Венера':`<b>Венера — весна в доме, хочется любить и украшать.</b> 20 лет тянет к красоте, уюту, детям, деньгам через вкус. Будто открыли сундук с тканями и украшениями — всё хочется потрогать. Отлично для замужества, рождения, своего дела про красоту/еду/одежду/дизайн, покупки дома.<br><br><b>Что даёт:</b> любовь, деньги через людей, популярность, творчество.<br><b>Трудно:</b> лень, лишние траты, ревность, «люблю — страдаю».<br><b>Делай:</b> учись договариваться мягко, создавай уют (цветы, скатерть, запах), вкладывай в качество, а не количество, береги отношения ритуалами (ужин вместе без телефонов).<br><b>Не делай:</b> не покупай любовь подарками, не изменяй от скуки, не живи в долг ради красоты.`,
    'Солнце':`<b>Солнце — полдень, ты на сцене.</b> 6 лет спрашивают: «Кто ты? За что отвечаешь?» Подсвечивают папу, начальника, государство, твоё имя. Хочется уважения, должности, своего имени. Если внутри стержень есть — дают повышение, если нет — давят.<br><br><b>Что даёт:</b> статус, уверенность, возможность руководить, поддержку отца/наставника.<br><b>Трудно:</b> гордыня, конфликты с властью, давление на сердце и спину.<br><b>Делай:</b> бери ответственность за один кусок и делай идеально, говори прямо, уважай старших, укрепляй спину, бывай на солнце утром.<br><b>Не делай:</b> не хвастайся, не унижай младших, не сгорай — отдых обязателен.`,
    'Луна':`<b>Луна — река, то тихая, то с волнами.</b> 10 лет душа тонкая, как у ребёнка. Хочется домой, к маме, к своим, к воде. Настроение скачет — нормально, ты учишься чувствовать.<br><br><b>Что даёт:</b> семья, дети, интуиция, психология, переезд к уюту, забота о других.<br><b>Трудно:</b> обиды, тревожность, отёки, бессонница.<br><b>Делай:</b> обустрой гнёздышко (подушки, свет тёплый), режим сна, вода, разговоры по душам, дневник чувств.<br><b>Не делай:</b> не решай важное на эмоциях — отложи на утро, не копи обиды — сразу говори «мне больно, когда...».`,
    'Марс':`<b>Марс — печка, надо кидать дрова и не обжечься.</b> 7 лет требуют действия: спорт, стройка, бизнес, защита. Дают топор — можно дров наколоть, а можно палец отрубить.<br><br><b>Что даёт:</b> силу, смелость, победы в конкуренции, хорошую физику.<br><b>Трудно:</b> агрессия, травмы, ссоры, спешка.<br><b>Делай:</b> зал 3 раза в неделю, ремонт, учись говорить «нет» и «мне нужно», защищай своё спокойно.<br><b>Не делай:</b> не дерись, не гони, не режь с плеча — считай до 10, пиши план на бумаге.`,
    'Раху':`<b>Раху — чужой город, страшно и манит.</b> 18 лет выбрасывает из привычного: интернет, заграница, необычные люди и работы. Даёт большой рост, но и туман — хочется всё сразу.<br><br><b>Что даёт:</b> прорыв, популярность, деньги через необычное, смелость.<br><b>Трудно:</b> иллюзии, обманы, зависимости, кредиты.<br><b>Делай:</b> учись новому каждый месяц, иди в чужое с планом, считай деньги, проверяй договоры, держи одного честного советчика.<br><b>Не делай:</b> не обманывай и не давай себя обмануть, не верь «быстрым деньгам».`,
    'Юпитер':`<b>Юпитер — добрый дедушка с подарками.</b> 16 самых тёплых лет. Несёт детей, учеников, удачу через знания и доброту. Дверь в библиотеку и храм открыта — учись и дадут.<br><br><b>Что даёт:</b> дети, учёба, расширение дома, уважение, деньги через совесть.<br><b>Трудно:</b> лень, лишний вес, «я всё знаю».<br><b>Делай:</b> учись и сразу применяй, учи других, расширяй жильё/кругозор, помогай.<br><b>Не делай:</b> не поучай свысока, не берись учить, пока сама не сделала.`,
    'Сатурн':`<b>Сатурн — строгий мастер, который любит тех, кто доделывает.</b> 19 лет спрашивает: «Фундамент крепкий?» Может быть тяжело: работа, долги, здоровье, одиночество. Это закалка, как мороз для яблони.<br><br><b>Что даёт в итоге:</b> свой дом, статус, уважение, которое не отнять, дисциплину.<br><b>Трудно:</b> задержки, усталость, проверка на честность.<br><b>Делай:</b> план на день и делай по шагам, плати долги, береги зубы/кости/спину, держи слово.<br><b>Не делай:</b> не хитри, не ной, не бросай на полпути. Кто доделал — тому Сатурн дарит своё навсегда.`,
    'Меркурий':`<b>Меркурий — базар и школа одновременно.</b> 17 лет крутятся слова, бумаги, дороги, торговля, учёба. Телефон не умолкает — идеи, звонки, поездки.<br><br><b>Что даёт:</b> деньги умом, знакомства, документы, переезды, блог/торговля.<br><b>Трудно:</b> суета, обман по мелочи, нервы.<br><b>Делай:</b> пиши, считай, учи языки, заводи полезные знакомства, проверяй бумаги лупой.<br><b>Не делай:</b> не ври, не подписывай не читая, не болтай лишнего — слово весит.`
  };
  function babushkaPlanet(p){ return BABUSHKA[p]||''; }
  const periodsOut=document.getElementById('periods-out');
  let currentChart=null, currentMahaList=[];
  function fmtDate(d){ return String(d.getDate()).padStart(2,'0')+'.'+String(d.getMonth()+1).padStart(2,'0')+'.'+d.getFullYear(); }
  function renderPeriods(){
    const p=parseBirth(birthEl.value, timeEl.value, mainCity);
    if(!p||!p.y){ periodsOut.innerHTML='Введи дату в календаре'; return; }
    try{
      const chart=Jyotish.computeChart(p);
      currentChart=chart; currentMahaList=chart.mahadasha;
      const curM=chart.currentMaha, curA=chart.currentAntar;
      var dispName=nameEl&&nameEl.value? nameEl.value : '';
      let html=`<div style="background:#fffdf9;border:1px solid #e6dccf;border-radius:12px;padding:14px">${dispName?`<div style="font-size:13px;color:#8a8075;margin-bottom:6px">${dispName}</div>`:''}<div style="font-size:15px">Сейчас: <b>${curM.planet}</b> ${fmtDate(curM.start)} → ${fmtDate(curM.end)}, подпериод <b>${curA.planet}</b> ${fmtDate(curA.start)} → ${fmtDate(curA.end)}</div>`;
      html+=`<div style="margin-top:10px;padding:12px;background:#f3ede6;border-radius:10px;font-size:14px;line-height:1.6"><b>Большой период ${curM.planet} — простым языком:</b><div style="margin-top:6px">${babushkaPlanet(curM.planet)}</div></div>`;
      html+=`<div style="margin-top:8px;padding:12px;background:#eef4ff;border-radius:10px;font-size:14px;line-height:1.6"><b>Подпериод ${curA.planet} внутри ${curM.planet}:</b><div style="margin-top:6px">${babushkaPlanet(curA.planet)}</div><div style="margin-top:8px;font-size:12px;color:#666;background:#fff;padding:8px;border-radius:6px">Складывай: фон — ${curM.planet}, краски этих месяцев даёт ${curA.planet}. До ${fmtDate(curA.end)} живи в этой двойной краске: большая тема никуда не ушла, просто сейчас её видно через ${curA.planet}.</div></div></div>`;
      html+='<div style="margin-top:14px"><b>Нажми на любой большой период — внизу откроются его подпериоды:</b><div style="display:grid;gap:6px;margin-top:8px">';
      currentMahaList.forEach(md=>{
        const isCur=md.planet===curM.planet;
        html+=`<div class="maha-row" data-planet="${md.planet}" style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;border:1px solid ${isCur?'#b98a3a':'#e6dccf'};background:${isCur?'#fef9e7':'#fff'};border-radius:10px;cursor:pointer"><span><b>${md.planet}</b> ${isCur?'<span style="color:#b98a3a">← ты здесь</span>':''}<br><small style="color:#666">${fmtDate(md.start)} → ${fmtDate(md.end)} (${md.years.toFixed(1)} года)</small></span><span style="color:#b98a3a">▸</span></div>`;
      });
      html+='</div><div id="maha-detail" style="margin-top:12px"></div></div>';
      periodsOut.innerHTML=html;
      periodsOut.querySelectorAll('.maha-row').forEach(el=>{
        el.addEventListener('click',()=> openMaha(el.dataset.planet));
      });
      // сразу открыть текущий
      setTimeout(()=> openMaha(curM.planet), 0);
    }catch(e){ periodsOut.innerHTML='Ошибка: '+e.message; }
  }
  function openMaha(planet){
    const detail=document.getElementById('maha-detail');
    if(!detail||!currentChart) return;
    const md=currentMahaList.find(x=>x.planet===planet);
    if(!md) return;
    const antar=Jyotish.antardasha(currentMahaList, md);
    const curA=currentChart.currentAntar;
    let html=`<div style="background:var(--panel);border:1px solid var(--border);border-radius:12px;padding:14px"><div style="font-weight:700;font-size:15px">${planet} — ${fmtDate(md.start)} → ${fmtDate(md.end)}</div><div style="margin-top:8px;padding:10px;background:#fffdf9;border:1px solid #e6dccf;border-radius:8px;font-size:14px;line-height:1.6">${babushkaPlanet(planet)}</div>`;
    html+='<div style="margin-top:10px"><b>Подпериоды внутри '+planet+':</b><div style="display:grid;gap:6px;margin-top:8px">';
    antar.forEach(ad=>{
      const isCur=ad.planet===curA.planet && md.planet===currentChart.currentMaha.planet;
      html+=`<div style="padding:8px 10px;border:1px solid ${isCur?'#6d7fb0':'#e6dccf'};background:${isCur?'#eef4ff':'#fff'};border-radius:8px;display:flex;justify-content:space-between;align-items:center"><span><b>${ad.planet}</b> <small style="color:#666">${fmtDate(ad.start)} → ${fmtDate(ad.end)}</small>${isCur?' <span style="color:#6d7fb0">← сейчас</span>':''}</span><button class="btn small" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'" style="margin-left:8px">что это?</button><div style="display:none;margin-top:8px;width:100%;font-size:13px;line-height:1.5;background:#fffdf9;padding:8px;border-radius:6px">${babushkaPlanet(ad.planet)}<br><small style="color:#666">Внутри ${planet} — дела ${ad.planet}. Складывай две краски.</small></div></div>`;
    });
    html+='</div></div></div>';
    detail.innerHTML=html;
    detail.scrollIntoView({behavior:'smooth', block:'nearest'});
  }
  // клик по вкладке Периоды — тоже подтянуть
  document.querySelectorAll('[data-tab="periods"]').forEach(t=> t.addEventListener('click', renderPeriods));
  // если данные уже есть — сразу показать
  if(saved && saved.birth) setTimeout(renderPeriods, 300);
});
