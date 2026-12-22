// Gedeelde laag voor alle spelschermen. Wordt als laatste script geladen, dus de pagina heeft
// zijn knoppen dan al. Zonder de spellen zelf aan te passen regelt dit:
// - niveaukeuze achter één knop, spelregels achter ⓘ (eerste keer vanzelf open), menu ⋯ met delen,
//   code invoeren en instellingen
// - bevestigen voordat je een lopende puzzel weggooit (nieuwe puzzel, opnieuw, code);
//   van niveau wisselen hoeft niet, want elk niveau bewaart zijn eigen puzzel
// - pauzeknop op de timer, "+30 s" bij Hint, feestje en record bij het oplossen, statistieken
// - pijltjes + spatie op borden zonder eigen toetsenbordbediening
// - speelgeschiedenis: elke uitgespeelde puzzel met tijd en code (geschiedenis.html), later nog te delen
// - melding als er een nieuwe versie van de app is
const UI=(()=>{
  const $=id=>document.getElementById(id);
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}};
  const set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const fmt=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  const page=(location.pathname.split('/').pop()||'index.html').replace('.html','')||'index';
  const GAMES={tectonic:{best:'tect-best',name:'Tectonic'},binair:{best:'bin-best',name:'Binair'},hashi:{best:'hashi-best',name:'Hashi'},
    hanjie:{best:'hanjie-best',name:'Hanjie'},zeeslag:{best:'zee-best',name:'Zeeslag'},codekraker:{best:'ck-best',name:'Codekraker'},sudoku:{best:'sud-best',name:'Sudoku'},moord:{best:'md-best',name:'Wie deed het?'},
    tent:{best:'tent-best',name:'Tentje-boompje'},kakuro:{best:'kak-best',name:'Kakuro'},calcudoku:{best:'calc-best',name:'Calcudoku'},paardensprong:{best:'pd-best',name:'Paardensprong'},
    filippine:{name:'Filippine'},lingo:{name:'Lingo'},bijenkorf:{name:'Letterbijenkorf'}},INFO=GAMES[page]||{name:document.title};
  const BK=typeof BOOK!=='undefined'?BOOK.page:null;
  const ICON={
    info:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
    more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.3" fill="currentColor"/><circle cx="12" cy="12" r="1.3" fill="currentColor"/><circle cx="19" cy="12" r="1.3" fill="currentColor"/></svg>',
    pause:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="1"/><rect x="14" y="4" width="5" height="16" rx="1"/></svg>',
    down:'<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>'
  };
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- bladen ----------
  function sheet(title,body){
    const d=document.createElement('dialog');d.className='sheet';d.setAttribute('aria-label',title);
    d.innerHTML=`<div class="sh" tabindex="-1" autofocus><div class="shh"><h2>${title}</h2><button class="x" aria-label="Sluiten">×</button></div><div class="shb"></div></div>`;
    const b=d.querySelector('.shb');if(typeof body==='string')b.innerHTML=body;else if(body)b.append(body);
    d.querySelector('.x').onclick=()=>d.close();
    d.addEventListener('click',e=>{if(e.target===d)d.close()});
    document.body.append(d);d.body=b;return d;
  }
  const open=d=>{try{d.showModal()}catch(e){d.setAttribute('open','')}};
  function confirm({title,text,ok='Ja',cancel='Annuleer',danger=false}){
    return new Promise(res=>{
      const d=sheet(title,`<p>${text}</p><div class="confirm-acts"><button class="btn ghost" data-v="0">${cancel}</button><button class="btn${danger?' danger-fill':''}" data-v="1">${ok}</button></div>`);
      let v=false;d.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{v=b.dataset.v==='1';d.close()});
      d.addEventListener('close',()=>{d.remove();res(v)});open(d);d.querySelector('[data-v="1"]').focus();
    });
  }
  function toast(text,action,fn,ms=6000){
    document.querySelectorAll('.toast').forEach(t=>t.remove());
    const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.innerHTML=`<span>${text}</span>`;
    if(action){const b=document.createElement('button');b.textContent=action;b.onclick=()=>{t.remove();fn()};t.append(b)}
    document.body.append(t);if(ms)setTimeout(()=>t.remove(),ms);return t;
  }

  // ---------- statistieken ----------
  const today=()=>{const d=new Date();return d.getFullYear()*10000+(d.getMonth()+1)*100+d.getDate()};
  function recordWin(secs){
    const s=get('stats')||{days:{},g:{}};s.days=s.days||{};s.g=s.g||{};
    s.days[today()]=(s.days[today()]||0)+1;
    const g=s.g[page]||{n:0,t:0,timed:0};g.n++;if(secs>0){g.t+=secs;g.timed++}s.g[page]=g;
    // oude dagen opruimen (alleen het laatste jaar is nodig voor de reeks)
    const keys=Object.keys(s.days).sort();while(keys.length>400)delete s.days[keys.shift()];
    set('stats',s);
  }

  // ---------- speelgeschiedenis ----------
  // Nieuwste eerst. g = spel, c = code (S5-48213; Filippine F-12, of F5-48213 uit een boekje), s = seconden, d = tijdstip
  // (0 = onbekend), h = hints, b = boekjescode, help = oplossing bekeken, n = beurten (Lingo, 0 = niet geraden).
  // Letterbijenkorf: p = punten, w = woorden, t = begonnen op (zo loopt één regel mee), v = datum als het de korf van de dag was.
  const HMAX=2000;
  const hist=()=>{const l=get('geschiedenis');return Array.isArray(l)?l:[]};
  function addHist(e){const l=hist();l.unshift(e);l.sort((a,b)=>b.d-a.d);if(l.length>HMAX)l.length=HMAX;set('geschiedenis',l)}
  // Na het tonen van de oplossing blijven de punten staan op wat je zelf had.
  function logBee(o){const l=hist(),e=l.find(x=>x.g==='bijenkorf'&&x.t===o.t);
    if(o.given){if(e&&!e.help){e.help=1;set('geschiedenis',l)}return}
    if(e){e.p=o.p;e.w=o.w;e.d=Date.now();l.sort((a,b)=>b.d-a.d);set('geschiedenis',l)}
    else addHist({g:'bijenkorf',c:o.c,d:Date.now(),t:o.t,p:o.p,w:o.w,...(o.daily?{v:today()}:{})})}
  // Eén keer: wat er al uitgespeeld op de telefoon stond (laatste puzzel per niveau, boekjes, filippines, Lingo) overnemen.
  function importOld(){
    if(get('geschiedenis-init')||typeof BOOK==='undefined')return;
    const l=hist(),seen=new Set(l.map(e=>e.g+e.c)),put=e=>{if(!seen.has(e.g+e.c)){seen.add(e.g+e.c);l.push(e)}};
    for(const L in BOOK.GAMES){const g=BOOK.GAMES[L].k,key=(GAMES[g].best||'').replace('-best','');if(!key)continue;
      for(const st of [...Object.values(get(key+'-games')||{}),get(key+'-game')])
        if(st&&st.solved&&st.puzzle&&st.puzzle.seed)put({g,c:L+st.puzzle.diff+'-'+st.puzzle.seed,s:st.secs||0,d:0})}
    for(const b of BOOK.list().map(BOOK.parse).filter(Boolean)){const pr=BOOK.prog(b.code);
      BOOK.pages(b).forEach(p=>{const x=pr[p.i];if(x&&x.done)put({g:p.game.k,c:p.type+p.diff+'-'+p.seed,s:x.secs||0,d:0,b:b.code,...(x.help?{help:1}:{})})})}
    for(let i=0;i<60;i++){const s=get('fil-'+i);if(s&&s.solved)put({g:'filippine',c:'F-'+i,s:s.secs||0,d:0,...(s.help?{help:1}:{})})}
    for(const k of ['lingo-day-2','lingo-free']){const G=get(k);if(!G||!G.done)continue;const t=String(G.seed);
      put({g:'lingo',c:'L'+G.d+'-'+G.seed,s:0,d:G.daily?+new Date(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6),12):0,n:G.won?G.guesses.length:0})}
    for(const k of ['bee-day','bee-free']){const G=get(k);if(!G||!G.found||!G.found.length)continue;
      if(!G.t){G.t=Date.now()+(k==='bee-day'?0:1);set(k,G)}
      const t=String(G.day||''),p=G.found.reduce((s,w)=>s+(w.length===4?1:w.length)+(new Set(w).size===7?7:0),0);
      put({g:'bijenkorf',c:'K-'+G.idx,d:t?+new Date(+t.slice(0,4),+t.slice(4,6)-1,+t.slice(6),12):0,t:G.t,p,w:G.found.length,...(k==='bee-day'?{v:G.day}:{}),...(G.given?{help:1}:{})})}
    l.sort((a,b)=>b.d-a.d);set('geschiedenis',l);set('geschiedenis-init',1);
  }
  importOld();
  // Een code geeft alleen dezelfde puzzel zolang de engine gelijk blijft. Verhoog GEN (en pas de lijst aan) als een engine
  // andere puzzels gaat maken; dan wordt de voorraad van de oude versie weggegooid en klopt elke nieuwe code om te delen.
  const GEN=1;
  if((get('gen')||0)<GEN){for(const k of ['tect','bin','hashi','hanjie','sud','md'])try{localStorage.removeItem(k+'-pool')}catch(e){}set('gen',GEN)}

  if(['index','boekje','geschiedenis'].includes(page)){swUpdates();return {confirm,toast,sheet,open,fmt,hist,GAMES,today}}

  // klok staat stil zolang er een blad open is (spelregels, niveau, menu); de pauzeknop werkt zoals altijd
  let userPaused=!!window.PAUSED;
  Object.defineProperty(window,'PAUSED',{configurable:true,get:()=>userPaused||!!document.querySelector('dialog.sheet[open]'),set:v=>{userPaused=!!v}});

  const header=document.querySelector('header');let meta=header&&header.querySelector('.meta');
  // bij Lingo en Bijenkorf is de code zelf de .meta: maak er een eigen balk omheen
  if(meta&&meta.id==='code'){const m2=document.createElement('div');m2.className='meta';meta.before(m2);m2.append(meta);meta=m2}
  const codeEl=$('code'),timerEl=$('timer'),over=$('over'),tabs=$('tabs');
  const codeText=()=>codeEl?codeEl.textContent.trim():'';
  const secsNow=()=>{const m=(timerEl&&timerEl.textContent||'').match(/(\d+):(\d\d)/);return m?+m[1]*60+ +m[2]:0};
  const isCode=t=>/^[A-Z][1-9]?-\d+$/.test(t);
  const shown=el=>el&&el.offsetParent!==null;

  // ---------- spelregels achter ⓘ ----------
  const rules=[...document.querySelectorAll('.wrap details')].find(d=>!d.classList.contains('found')&&!d.classList.contains('allclues'));
  let rulesSheet=null;
  if(rules){
    const title=rules.querySelector('summary').textContent.trim();
    rulesSheet=sheet(title,'');[...rules.childNodes].forEach(n=>{if(n.nodeName!=='SUMMARY')rulesSheet.body.append(n)});
    rules.remove();
  }

  // ---------- menu ⋯ ----------
  const menuParts=[];
  const codeRowEl=$('codeIn')&&$('codeIn').closest('.row,.btns');
  const give=$('bGive');
  if(!BK&&codeEl&&$('codeIn')){menuParts.push('share')}
  if(codeRowEl&&shown($('codeIn')))menuParts.push('code');
  const toggles=[...document.querySelectorAll('label.tg')];
  if(toggles.length)menuParts.push('set');
  if(give)menuParts.push('give');
  let menu=null;
  if(menuParts.length){
    menu=sheet('Menu','');const mb=menu.body;
    if(menuParts.includes('share')){
      const sec=document.createElement('div');sec.className='share-sec';
      sec.innerHTML=`<div class="lab" style="margin-top:4px">Samen dezelfde puzzel spelen</div><div class="bigcode"><b id="uiCode"></b></div><p class="shareHint">Stuur de code of de link. De ander krijgt precies dezelfde puzzel.</p><div class="sbtns"><button class="btn" id="uiShare">Delen</button><button class="btn ghost" id="uiCopy">Kopieer link</button></div>`;
      mb.append(sec);
    }
    if(menuParts.includes('code')){const l=document.createElement('div');l.className='lab';l.textContent='Code van iemand anders spelen';mb.append(l,codeRowEl);$('bLoad').addEventListener('click',()=>setTimeout(()=>{if(!/Ongeldig/.test(($('msg')||{}).textContent||''))menu.close()},0))}
    if(menuParts.includes('set')){const l=document.createElement('div');l.className='lab';l.textContent='Instellingen';mb.append(l,...toggles)}
    if(menuParts.includes('give')){const l=document.createElement('div');l.className='lab';l.textContent='Hulp';const p=document.createElement('p');p.textContent='Laat alle woorden van deze korf zien. Je kunt daarna niet meer eerlijk verder.';give.classList.add('danger');mb.append(l,p,give);
      const empty=$('codeIn')&&$('codeIn').closest('.btns');if(empty&&!empty.children.length)empty.remove()}
    if(menuParts.includes('share')){const a=document.createElement('a');a.className='btn ghost histbtn';a.href='geschiedenis.html?spel='+page;a.textContent='Eerder gespeeld: bekijk of deel';
      const sec=menu.querySelector('.share-sec');sec.after(a)}
    // in het menu meteen bijwerken: code en of delen kan
    menu.refresh=()=>{const sec=menu.querySelector('.share-sec');if(!sec)return;const t=codeText();
      sec.hidden=!isCode(t);if($('uiCode'))$('uiCode').textContent=t};
  }
  const link=()=>{const u=new URL(location.href);u.search='';u.hash='';u.searchParams.set('code',codeText());return u.toString()};
  if($('uiShare')){
    if(!navigator.share)$('uiShare').remove();
    else $('uiShare').onclick=()=>navigator.share({title:INFO.name,text:`Speel deze ${INFO.name}-puzzel mee (code ${codeText()})`,url:link()}).catch(()=>{});
    $('uiCopy').onclick=async()=>{try{await navigator.clipboard.writeText(link());toast('Link gekopieerd')}catch(e){toast('Kopiëren lukte niet. De code is '+codeText())}};
  }

  // ---------- kopregel: timer als pauzeknop, ⓘ en ⋯ ----------
  let UI_tb=null;
  if(meta){
    if(codeEl&&!BK)codeEl.classList.add('code-hidden');
    if(codeEl&&BK)codeEl.style.fontSize='13px';
    if(timerEl&&!['lingo','bijenkorf'].includes(page)&&!(page==='filippine'&&!$('fg'))){
      const tb=document.createElement('button');tb.className='tbtn';tb.setAttribute('aria-label','Pauze');tb.setAttribute('aria-pressed','false');
      tb.innerHTML=ICON.pause;timerEl.replaceWith(tb);tb.prepend(timerEl);tb.onclick=()=>window.PAUSED?resume():pause();
      UI_tb=tb;
    }else if(timerEl&&page==='filippine')timerEl.hidden=true;
    if(rulesSheet){const b=document.createElement('button');b.className='ibtn';b.setAttribute('aria-label','Spelregels');b.innerHTML=ICON.info;b.onclick=()=>open(rulesSheet);meta.append(b)}
    if(menu){const b=document.createElement('button');b.className='ibtn';b.setAttribute('aria-label','Menu: delen, code en instellingen');b.innerHTML=ICON.more;b.onclick=()=>{menu.refresh();open(menu)};meta.append(b)}
  }

  // ---------- pauze ----------
  const box=document.querySelector('.boardbox');let pb=null;
  function pause(){
    if(!box||(over&&!over.hidden))return;window.PAUSED=true;
    if(!pb){pb=document.createElement('div');pb.className='pausebox';pb.innerHTML='<div><h2>Pauze</h2><p>De tijd staat stil.</p><button class="btn">Verder spelen</button></div>';pb.querySelector('button').onclick=resume;box.append(pb)}
    pb.hidden=false;if(UI_tb)UI_tb.setAttribute('aria-pressed','true');pb.querySelector('button').focus();
  }
  function resume(){window.PAUSED=false;if(pb)pb.hidden=true;if(UI_tb)UI_tb.setAttribute('aria-pressed','false')}

  // ---------- niveau achter één knop ----------
  let lvlSheet=null,lvlBtn=null;
  if(tabs&&shown(tabs)){
    const lvl=document.querySelector('.lvl');
    lvlSheet=sheet('Niveau kiezen','');
    lvlBtn=document.createElement('button');lvlBtn.className='lvlbtn';lvlBtn.setAttribute('aria-haspopup','dialog');
    tabs.before(lvlBtn);
    const p=document.createElement('p');p.textContent=lvl?lvl.textContent.replace('Niveau (1 = makkelijk, 9 = zwaarst)','1 is makkelijk, 9 is het zwaarst.'):'';
    lvlSheet.body.append(p,tabs);if(lvl)lvl.remove();
    if(page==='lingo'){const q=document.createElement('p');q.textContent='Het niveau geldt voor Vrij spelen. Het woord van vandaag is voor iedereen niveau 2.';lvlSheet.body.append(q)}
    const upd=()=>{const b=tabs.querySelector('[aria-pressed=true]');lvlBtn.innerHTML=`Niveau ${b?b.dataset.d:'–'} <small>${page==='lingo'?'':'· wijzig'}</small>${ICON.down}`};
    new MutationObserver(upd).observe(tabs,{attributes:true,subtree:true,attributeFilter:['aria-pressed']});upd();
    lvlBtn.onclick=()=>{
      open(lvlSheet)};
    tabs.addEventListener('click',()=>setTimeout(()=>lvlSheet.open&&lvlSheet.close(),0));
  }

  // ---------- niet zomaar je puzzel weggooien ----------
  let touched=false,bypass=false;
  ['board','pad','kb','hive','strip','fg'].forEach(id=>{const el=$(id);if(el)el.addEventListener('pointerdown',()=>{touched=true},true)});
  document.addEventListener('keydown',e=>{if(e.target.tagName!=='INPUT'&&!e.ctrlKey&&!e.metaKey&&e.key.length===1)touched=true},true);
  const inProgress=()=>!!over&&over.hidden&&(touched||secsNow()>=20);
  function guard(el,sel,opts){
    if(!el)return;
    el.addEventListener('click',e=>{
      const t=sel?e.target.closest(sel):el;if(!t||bypass||!inProgress())return;
      if(opts.skip&&opts.skip(t))return;
      e.preventDefault();e.stopImmediatePropagation();
      confirm(opts.ask(t)).then(ok=>{if(!ok)return;bypass=true;t.click();bypass=false;if(opts.after)opts.after()});
    },true);
  }
  if(page!=='lingo'&&page!=='bijenkorf'){
    const lose={title:'Puzzel weggooien?',text:'Je bent nog bezig. Als je verdergaat, ben je deze puzzel kwijt.',ok:'Ja, weggooien',cancel:'Verder puzzelen'};
    guard($('bNew'),null,{ask:()=>({...lose,title:'Nieuwe puzzel?'})});
    guard($('bLoad'),null,{ask:()=>({...lose,title:'Andere puzzel laden?'})});
    guard($('bReset'),null,{ask:()=>({title:'Opnieuw beginnen?',text:'Alles wat je hebt ingevuld wordt gewist en de tijd begint bij 0. Met Terug kun je het daarna nog terugzetten.',ok:'Ja, wis het bord',cancel:'Annuleer'}),
      after:()=>{touched=false;resume();const m=$('msg');if(m)m.textContent='Bord gewist. Spijt? Tik op Terug.'}});
  }

  // ---------- hints: laat zien wat ze kosten ----------
  const hb=$('bHint');
  if(hb){hb.insertAdjacentHTML('beforeend','<small>+30 s</small>');
    hb.addEventListener('click',()=>{if(over&&over.hidden&&!window.PAUSED){const h=get('hints')||{},k=page+'|'+codeText();h[k]=(h[k]||0)+1;set('hints',h)}},true)}
  const ck=$('bCheck');if(ck&&!BK)ck.insertAdjacentHTML('beforeend','<small>gratis</small>');

  // ---------- opgelost: feestje, record, statistiek ----------
  let quietUntil=Date.now()+1500,lastCode=codeText();
  function confetti(){
    if(reduced)return;const c=document.createElement('div');c.className='confetti';
    const col=['#2447e8','#d9302c','#f5b700','#2f9e44','#7048e8','#0c8599'];
    for(let i=0;i<46;i++){const p=document.createElement('i');p.style.left=Math.random()*100+'%';p.style.background=col[i%col.length];
      p.style.setProperty('--dx',(Math.random()*160-80)+'px');p.style.setProperty('--r',(Math.random()*720-360)+'deg');p.style.animationDelay=Math.random()*.35+'s';c.append(p)}
    document.body.append(c);setTimeout(()=>c.remove(),2400);
  }
  const lingoCode=()=>codeText()||'L2-'+((get('lingo-day-2')||{}).seed||today());
  // code waarmee de puzzel los te spelen is, ook als hij uit een boekje komt
  const histCode=()=>BK?BK.pg.type+BK.diff+'-'+BK.seed:page==='filippine'?'F-'+(new URLSearchParams(location.search).get('f')||0):codeText();
  function onWin(){
    const inner=$('overin');if(!inner)return;
    const lost=/Helaas/.test(inner.textContent),helped=/Met hulp/.test(inner.textContent);
    // een al uitgespeeld Lingo-woord opnieuw bekijken telt niet nog een keer mee
    if(page==='lingo'){const c=lingoCode();if(hist().some(e=>e.g==='lingo'&&e.c===c))return;
      const t=inner.textContent.match(/Geraden in (\d+)/);addHist({g:page,c,s:0,d:Date.now(),n:t?+t[1]:0})}
    else if(helped)addHist({g:page,c:histCode(),s:0,d:Date.now(),...(BK?{b:BK.b.code}:{}),help:1});
    if(lost||helped)return;
    try{navigator.vibrate&&navigator.vibrate([25,40,70])}catch(e){}
    confetti();resume();
    const tm=inner.textContent.match(/(\d+):(\d\d)/),secs=tm?+tm[1]*60+ +tm[2]:secsNow(),code=codeText();recordWin(page==='lingo'?0:secs);
    const hk=page+'|'+code,h=get('hints')||{},n=h[hk]||0;if(n){delete h[hk];set('hints',h)}
    if(page!=='lingo')addHist({g:page,c:histCode(),s:secs,d:Date.now(),...(n?{h:n}:{}),...(BK?{b:BK.b.code}:{})});
    if(BK)return;
    const p=inner.querySelector('p');if(!p)return;
    let extra='';
    const m=code.match(/^[A-Z]([1-9])-/);
    if(INFO.best&&m){const best=(get(INFO.best)||{})[m[1]];
      if(best===secs&&secs>0)extra+='<p class="rec">Nieuw record voor niveau '+m[1]+'!</p>';
      else if(best)extra+=`<p class="sub2">Je record op niveau ${m[1]}: ${fmt(best)}</p>`}
    if(n)extra+=`<p class="sub2">Met ${n} ${n===1?'hint':'hints'} (+${fmt(n*30)})</p>`;
    // na 3 keer oplossen op een niveau één keer voorstellen om een niveau hoger te proberen
    let up=0;
    if(m&&lvlBtn&&page!=='lingo'){const lv=+m[1],w=get('wins')||{},k=page+lv;w[k]=(w[k]||0)+1;set('wins',w);
      const nd=get('nudged')||{};
      if(lv<9&&w[k]>=3&&!nd[k]&&!w[page+(lv+1)]&&lvlTab(lv+1)){nd[k]=1;set('nudged',nd);up=lv+1;
        extra+=`<p class="sub2 nudge">Al ${w[k]} keer niveau ${lv} opgelost. Zin in iets meer uitdaging?</p><button class="btn ghost" id="uiUp" type="button">Probeer niveau ${up}</button>`}}
    if(extra)p.insertAdjacentHTML('afterend',extra);
    const ub=$('uiUp');if(ub&&up)ub.onclick=e=>{e.stopPropagation();lvlTab(up).click()};
  }
  if(over){
    new MutationObserver(()=>{over.classList.remove('peek');if(!over.hidden){addPeek();if(Date.now()<quietUntil)return;onWin()}}).observe(over,{attributes:true,attributeFilter:['hidden']});
    // na afloop het (opgeloste) bord rustig bekijken; tik ergens om het resultaat terug te halen
    function addPeek(){const inner=$('overin');if(!inner||inner.querySelector('.peekb'))return;
      const b=document.createElement('button');b.type='button';b.className='peekb';b.textContent='Bekijk het bord';
      b.onclick=e=>{e.stopPropagation();over.classList.add('peek')};inner.append(b)}
    over.addEventListener('click',e=>{if(over.classList.contains('peek')){e.stopPropagation();over.classList.remove('peek')}});
  }
  if(codeEl)new MutationObserver(()=>{const t=codeText();if(t!==lastCode){lastCode=t;touched=false;quietUntil=Date.now()+400}}).observe(codeEl,{childList:true,characterData:true,subtree:true});

  // ---------- toetsenbord voor borden zonder eigen bediening ----------
  const board=$('board');
  if(board&&['binair','hanjie','zeeslag','hashi','moord','tent'].includes(page)){
    board.tabIndex=0;board.setAttribute('aria-label','Speelbord. Gebruik de pijltjes om te bewegen en spatie of Enter om een vakje te kiezen.');
    let cur=0;
    const items=()=>page==='hashi'?[...board.querySelectorAll('.isl')]:[...board.querySelectorAll(page==='binair'||page==='moord'?'.cell':page==='hanjie'?'#grid .c':'.z')];
    const centre=el=>{const r=el.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2}};
    const paint=()=>{const it=items();it.forEach((el,i)=>{if((i===cur)!==el.classList.contains('kfocus'))el.classList.toggle('kfocus',i===cur)})};
    let on=false;
    new MutationObserver(()=>{if(on)paint()}).observe(board,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
    board.addEventListener('blur',()=>{on=false;items().forEach(el=>el.classList.remove('kfocus'))});
    board.addEventListener('keydown',e=>{
      const it=items();if(!it.length)return;cur=Math.min(cur,it.length-1);
      const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
      if(dirs[e.key]){e.preventDefault();on=true;const [dx,dy]=dirs[e.key],a=centre(it[cur]);
        // dichtstbijzijnde in die richting
        let best=-1,bd=1e9;it.forEach((el,i)=>{if(i===cur)return;const b=centre(el),vx=b.x-a.x,vy=b.y-a.y;const along=vx*dx+vy*dy;if(along<=2)return;const side=Math.abs(vx*dy)+Math.abs(vy*dx);const d=along+side*3;if(d<bd){bd=d;best=i}});
        if(best>=0)cur=best;paint();it[cur].scrollIntoView&&it[cur].scrollIntoView({block:'nearest',inline:'nearest'});return}
      if(e.key===' '||e.key==='Enter'){e.preventDefault();on=true;const el=it[cur],c=centre(el);
        const init={bubbles:true,cancelable:true,clientX:c.x,clientY:c.y,pointerId:1,pointerType:'mouse',isPrimary:true,button:0};
        el.dispatchEvent(new PointerEvent('pointerdown',init));el.dispatchEvent(new PointerEvent('pointerup',init));window.dispatchEvent(new PointerEvent('pointerup',init));
        touched=true;setTimeout(paint,0)}
      if((e.ctrlKey||e.metaKey)&&e.key==='z'){e.preventDefault();$('bUndo')&&$('bUndo').click()}
    });
    board.addEventListener('focus',()=>{on=true;paint()});
  }

  // ---------- invoer altijd onder in beeld ----------
  // Cijfers/toetsenbord blijven onderaan plakken; op een klein scherm wordt het bord wat kleiner
  // zodat bord en invoer samen passen.
  const DOCK={tectonic:['#pad','.acts'],sudoku:['#pad','.acts'],kakuro:['#pad','.acts'],calcudoku:['#pad','.acts'],codekraker:['#kb'],lingo:['#kb']}[page];
  const dockEls=(DOCK||[]).map(q=>document.querySelector(q)).filter(Boolean);
  if(dockEls.length){
    const dk=document.createElement('div');dk.className='dock';dockEls[0].before(dk);dk.append(...dockEls);
    const board=$('board');let fq=0;
    const fit=()=>{fq=0;if(!board||page==='lingo'||(box&&box.classList.contains('zoom')))return;
      board.style.width='';dk.style.position='static';
      const r=board.getBoundingClientRect(),need=dk.getBoundingClientRect().bottom+scrollY+4-innerHeight;
      dk.style.position='';
      if(need>0&&r.height>0){const h=Math.max(r.height-need,r.height*.72);board.style.width=Math.floor(r.width*h/r.height)+'px'}};
    const later=()=>{if(!fq)fq=requestAnimationFrame(fit)};
    if(board)new MutationObserver(later).observe(board,{childList:true});
    addEventListener('resize',later);later();
    if(box)new MutationObserver(later).observe(box,{attributes:true,attributeFilter:['class']});
  }

  // ---------- eerste keer: ken je dit spel al? ----------
  // Nee → korte uitleg met Puk op een mini-bordje, daarna een makkelijke puzzel (niveau 2).
  const hasIntro=typeof INTRO!=='undefined'&&INTRO.has(page);
  const viaCode=!!new URLSearchParams(location.search).get('code');
  const lvlTab=d=>tabs&&tabs.querySelector(`[data-d="${d}"]`);
  const canEasy=()=>!!lvlBtn&&!BK&&!viaCode&&page!=='lingo'&&!!lvlTab(2);
  function runIntro(first){
    const d=sheet(INFO.name,'');d.addEventListener('close',()=>d.remove());
    const easy=first&&canEasy();
    INTRO.play(d.body,page,{last:easy?'Start makkelijk':'Aan de slag',done:()=>{d.close();
      if(easy){const b=lvlTab(2);if(b&&b.getAttribute('aria-pressed')!=='true')b.click();toast('Je begint op niveau 2. Later kun je hoger.')}}});
    open(d);
  }
  if(rulesSheet&&hasIntro){
    const b=document.createElement('button');b.className='replay';b.innerHTML=INTRO.PUK+'Korte uitleg met Puk';
    b.onclick=()=>{rulesSheet.close();runIntro(false)};rulesSheet.body.prepend(b);
  }
  if(!get('seen-'+page)){set('seen-'+page,1);setTimeout(()=>{if(document.querySelector('dialog[open]'))return;
    if(!hasIntro){if(rulesSheet)open(rulesSheet);return}
    const k=sheet(INFO.name,`<div class="knows">${INTRO.PUK}<p>Ken je dit spel al?</p><div class="confirm-acts"><button class="btn ghost" data-v="1">Ja, ik ken het</button><button class="btn" data-v="0">Nee, leg het uit</button></div><p style="font-size:13px">De uitleg en spelregels staan ook altijd achter ⓘ.</p></div>`);
    let explain=false;k.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>{explain=b.dataset.v==='0';k.close()});
    k.addEventListener('close',()=>{k.remove();if(explain)runIntro(true)});open(k);
  },350)}

  // ---------- link met ?code= ----------
  const qc=new URLSearchParams(location.search).get('code');
  if(qc&&!BK&&$('codeIn')&&$('bLoad')){setTimeout(()=>{$('codeIn').value=qc;bypass=true;$('bLoad').click();bypass=false;history.replaceState(null,'',location.pathname)},50)}

  swUpdates();

  function swUpdates(){
    if(!('serviceWorker' in navigator))return;
    const had=!!navigator.serviceWorker.controller;let shownT=false;
    navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||shownT)return;shownT=true;
      toast('Nieuwe versie beschikbaar','Verversen',()=>location.reload(),0)});
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)navigator.serviceWorker.getRegistration().then(r=>r&&r.update()).catch(()=>{})});
  }
  return {confirm,toast,sheet,open,pause,resume,fmt,logBee};
})();
