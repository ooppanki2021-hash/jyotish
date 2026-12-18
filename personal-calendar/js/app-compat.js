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
    const today=new Date(); const isCurrentMonth = y===today.getFullYear() && m===today.getMonth();
    const todayD=today.getDate();
    // красивая шапка месяца
    let html='<div style="background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:10px 12px;margin:8px 0;display:flex;justify-content:space-between;align-items:center;box-shadow:0 2px 8px rgba(0,0,0,.04)"><button class="btn small" id="prevM" style="min-width:36px">◀</button><div style="text-align:center"><div style="font-weight:800;font-size:16px;letter-spacing:.3px">'+MONTHS[m]+' '+y+'</div><div style="font-size:11px;color:#8a8075;letter-spacing:.6px;text-transform:uppercase">выбери день</div></div><button class="btn small" id="nextM" style="min-width:36px">▶</button></div>';
    // сетка с weekdays
    html+='<div style="background:var(--panel);border:1px solid var(--border);border-radius:14px;padding:12px;box-shadow:0 2px 8px rgba(0,0,0,.04)">';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;font-size:11px;font-weight:700;letter-spacing:.4px;color:#8a8075;text-transform:uppercase;margin-bottom:8px"><div>Пн</div><div>Вт</div><div>Ср</div><div>Чт</div><div>Пт</div><div style="color:#b5534a">Сб</div><div style="color:#b5534a">Вс</div></div>';
    html+='<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:6px;text-align:center;">';
    for(let i=0;i<start;i++) html+='<div></div>';
    for(let d=1;d<=days;d++){
      const isToday=isCurrentMonth && d===todayD;
      const col = isToday ? 'color:#fff;background:var(--accent);border-color:var(--accent);box-shadow:0 2px 6px rgba(185,138,58,.35)' : 'color:var(--text);background:#fff;border:1px solid var(--border)';
      html+=`<div data-day="${d}" style="border-radius:10px;padding:12px 2px;cursor:pointer;min-height:42px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:15px;transition:.15s;${col}${isToday?'':';border:1px solid var(--border);background:#fff'}">${d}</div>`;
    }
    html+='</div></div><div id="day-detail" style="margin-top:14px"></div>';
    html+='<div style="margin-top:10px;display:flex;gap:8px;justify-content:center"><button class="btn small" id="goPrevYear">‹ год назад</button><button class="btn small" id="goNextYear">год вперёд ›</button></div>';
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
  const BABUSHKA={
    'Кету':'<b>Кету — как осень, когда собирают урожай и отпускают.</b> Представь: ты долго что-то несла в руках — работу, обиды, лишние вещи. Кету говорит: «положь, доченька, отдохни». 7 лет он тихо забирает лишнее: может уйти работа, которая выжала, или люди, которые тянули назад. Не пугайся — это чистка, как генеральная уборка перед зимой. Душа хочет тишины, молитвы, природы, а не гонки. Делай: расхламляй дом, прощай, ходи в баню, молись, помогай просто так. Не делай: не цепляйся за старое, не бери кредитов «чтоб удержать», не требуй от себя подвигов. Пройдёт — останется лёгкость.',
    'Венера':'<b>Венера — как весна в душе, хочется любить и наряжаться.</b> 20 лет она красит жизнь: тянет к любви, детям, красоте, деньгам, творчеству. Будто открыла шкатулку с бусами — всё блестит. Хорошее время выйти замуж, родить, открыть своё маленькое дело про красоту/вкус/уют, обустроить дом. Но Венера любит меру: если только брать — «дай, дай» — будут долги и разочарования. Делай: люби по-настоящему, учись вкусу, создавай уют, договаривайся мягко. Не делай: не покупай любовь за деньги, не изменяй из скуки.',
    'Солнце':'<b>Солнце — как полдень: ярко, видно тебя.</b> 6 лет тебя ставят на сцену — просят быть главной, отвечать. Это про папу, начальника, государство, твоё имя. Хочется уважения, должности, «я сама». Если внутри стержня нет — будет жёстко: давят сверху. Если есть — дают корону. Представь, что ты хозяйка дома, где все смотрят на тебя. Делай: бери ответственность, говори прямо, береги здоровье спины и сердца, уважай отца/старших. Не делай: не гордись попусту, не жги себя работой без отдыха.',
    'Луна':'<b>Луна — как река дома: то тихая, то волнуется.</b> 10 лет душа становится тонкая, как у ребёнка. Хочется домой, к маме, к своим, к воде, к покою. Настроение скачет — сегодня смеёшься, завтра плачешь. Это нормально: Луна учит чувствовать, а не только делать. Хорошо для семьи, детей, переезда к уюту, психологии, творчества. Делай: обустраивай гнёздышко, спи, пей воду, говори с мамой, слушай интуицию. Не делай: не принимай решения на эмоциях, не обижайся молча — говори.',
    'Марс':'<b>Марс — как печка: жарко, надо действовать.</b> 7 лет жизнь требует: встань и сделай! Появляется сила, злость, смелость. Хочется спорить, строить, резать, побеждать. Будто дали топор — можно дров наколоть, а можно палец отрубить. Хорошо для спорта, ремонта, бизнеса, где нужен напор. Делай: иди в зал, делай ремонт, защищай своё, учись говорить «нет». Не делай: не лезь в драку, не гони на дороге, не режь с плеча в отношениях — сначала посчитай до десяти.',
    'Раху':'<b>Раху — как чужой город: всё непривычно, но манит.</b> 18 лет тебя выбрасывает из привычного: новые люди, страны, интернет, необычная работа. Будто сказали: «иди туда, где страшно, но интересно». Раху даёт большой рост, но и туман: хочется всё и сразу, кажется — вот-вот схвачу счастье за хвост. Может унести в иллюзии, кредиты, зависимости. Делай: учись новому, иди в чужое смело, но держи землю под ногами — пиши планы, считай деньги, не верь сладким обещаниям. Не делай: не обманывай и не давай себя обманывать.',
    'Юпитер':'<b>Юпитер — как добрый дедушка, который гладит по голове и дарит подарки.</b> 16 лет — самые тёплые. Он про детей, учеников, удачу, деньги, которые приходят через знания и доброту. Будто открылась дверь в библиотеку и в храм одновременно: учись — и тебе дадут. Хорошо рожать, учить, учиться, покупать большее жильё, начинать своё дело по совести. Делай: учись, учи других, помогай, расширяй дом и кругозор. Не делай: не ленись «на авось», не берись учить, пока сама не поняла.',
    'Сатурн':'<b>Сатурн — как строгий, но честный начальник.</b> 19 лет он спрашивает: «а фундамент крепкий?» Может стать тяжело: работа, долги, здоровье, одиночество будто проверяют. Но это не наказание — это закалка, как мороз для яблони. Кто честно трудится, тому Сатурн в конце даёт своё — дом, статус, уважение, которое не отнять. Делай: работай каждый день по чуть-чуть, плати долги, береги кости и зубы, держи слово. Не делай: не хитри, не жалуйся, не бросай на полпути — он любит тех, кто доделывает.',
    'Меркурий':'<b>Меркурий — как базар и школа в одном: шумно, весело, надо говорить и считать.</b> 17 лет жизнь крутится вокруг слов, бумаг, дорог, торговли, учёбы. Будто дали телефон, который не умолкает: звонки, идеи, поездки. Хорошо для торговли, блога, курсов, документов, переездов. Голова работает быстро — можно много заработать умом. Делай: пиши, говори, учи языки, считай деньги, заводи знакомства. Не делай: не ври по мелочи, не подписывай не читая, не болтай лишнего — слово в этот период весит.'
  };
  function babushkaPlanet(p){ return BABUSHKA[p]||''; }
  const periodsOut=document.getElementById('periods-out');
  function renderPeriods(){
    const p=parseBirth(birthEl.value, timeEl.value);
    if(!p||!p.y){ periodsOut.innerHTML='Введи дату в календаре'; return; }
    try{
      const chart=Jyotish.computeChart(p);
      const maha=chart.mahadasha;
      const curM=chart.currentMaha, curA=chart.currentAntar;
      let html=`<div style="background:#fffdf9;border:1px solid #e6dccf;border-radius:12px;padding:14px"><div style="font-size:15px">Сейчас у тебя идёт <b>${curM.planet} — ${fmtDate(curM.start)} → ${fmtDate(curM.end)}</b>, внутри него <b>${curA.planet} — ${fmtDate(curA.start)} → ${fmtDate(curA.end)}</b></div>`;
      html+=`<div style="margin-top:10px;padding:10px;background:#f3ede6;border-radius:8px;font-size:14px;line-height:1.5">${babushkaPlanet(curM.planet)}</div>`;
      html+=`<div style="margin-top:8px;padding:10px;background:#eef4ff;border-radius:8px;font-size:14px;line-height:1.5"><b>Подпериод ${curA.planet} внутри ${curM.planet}:</b><br>${babushkaPlanet(curA.planet)}<br><div style="margin-top:6px;font-size:12px;color:#666">Складывай: большая тема — ${curM.planet}, а дела этих месяцев красит ${curA.planet}. До ${fmtDate(curA.end)} живи в этой краске.</div></div>`;
      html+=`</div>`;
      html+='<div style="margin-top:12px"><b>Все большие периоды твоей жизни:</b><div style="display:grid;grid-template-columns:1fr auto auto;gap:4px 12px;font-size:12px;margin-top:6px">';
      html+='<div style="font-weight:600">Планета</div><div style="font-weight:600">Начало</div><div style="font-weight:600">Конец</div>';
      maha.forEach(md=>{
        const bold=md.planet===curM.planet?'font-weight:700;background:#e8f5e9':''; 
        html+=`<div style="${bold}">${md.planet}</div><div>${fmtDate(md.start)}</div><div>${fmtDate(md.end)}</div>`;
      });
      html+='</div></div>';
      const antar=Jyotish.antardasha(maha, curM);
      html+='<div style="margin-top:12px"><b>Подпериоды текущего — '+curM.planet+':</b><div style="display:grid;grid-template-columns:1fr auto auto;gap:4px 12px;font-size:12px;margin-top:6px">';
      html+='<div style="font-weight:600">Антара</div><div style="font-weight:600">Начало</div><div style="font-weight:600">Конец</div>';
      antar.forEach(ad=>{
        const bold=ad.planet===curA.planet?'font-weight:700;background:#eef4ff':''; 
        html+=`<div style="${bold}">${ad.planet}</div><div>${fmtDate(ad.start)}</div><div>${fmtDate(ad.end)}</div>`;
      });
      html+='</div></div>';
      // кнопка раскрыть пояснение по любой планете
      html+='<div style="margin-top:14px"><b>Хочешь понять любой период по-человечески — нажми:</b><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">';
      Object.keys(BABUSHKA).forEach(pl=>{
        html+=`<button class="btn small" onclick="this.nextElementSibling.style.display=this.nextElementSibling.style.display==='none'?'block':'none'">${pl}</button><div style="display:none;width:100%;padding:8px;background:#fff;border:1px solid #e6dccf;border-radius:8px;font-size:13px;line-height:1.5;margin-bottom:6px">${babushkaPlanet(pl)}</div>`;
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
