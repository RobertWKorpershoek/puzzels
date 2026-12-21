// Korte uitleg per puzzel voor wie het spel nog niet kent: Puk (het poppetje) laat op een mini-bordje
// in een paar stapjes zien hoe het werkt. ui.js vraagt de eerste keer "Ken je dit al?" en toont dit.
//
// Een bordje is een lijst rijen; elke rij is een reeks tekens gescheiden door spaties:
//   .  leeg vakje          #  zwart          x  kruisje (zeker wit)      -  geen vakje (lege ruimte)
//   n:3  getal buiten het bord (rand), met _ voor een spatie en / voor een nieuwe regel
//   g:5  gegeven cijfer of letter (vet)   v:5  zelf ingevuld (blauw)
//   ...@6+  extra klein label linksboven (bv. kooi of codegetal), ook .@1
//   ~  water   s  stukje schip   T  boom   A  tent   g  gras   z  grijs vakje (doet niet mee)
//   i:3  eiland met getal   h1 h2  brug(gen) horizontaal   v1 v2  brug(gen) verticaal   _  open water
//   k:4\3  kakuro-somvakje: omlaag 4, naar rechts 3 (- = geen)
//   R:a  goede letter op goede plek (Lingo)   Y:a  letter zit erin   N:a  letter zit er niet in
//   t:🪑  willekeurige tekst of emoji in een vakje   h:a  rond lettervak (bijenkorf)   c:e  middelste (gele) letter
// r = gebieden (zelfde letter = zelfde gebied, dikke lijn ertussen), hi = vakjes die even oplichten ('r,c').
const INTRO=(()=>{
  const D={
  tectonic:[
    {say:'Elk gebied met een dikke rand krijgt de cijfers 1 tot zijn grootte. Dit grote gebied heeft 4 vakjes, dus 1, 2, 3 en 4.',r:['AAB','AAB','CCC'],
     b:['g:1 . g:2','. g:4 .','. . .'],hi:['0,0','0,1','1,0','1,1']},
    {say:'Het gebied rechts heeft 2 vakjes en de 2 staat er al. Eronder komt dus de 1.',r:['AAB','AAB','CCC'],
     b:['g:1 . g:2','. g:4 v:1','. . .'],hi:['1,2']},
    {say:'Gelijke cijfers raken elkaar nooit, ook niet schuin. Naast de 2 kan geen 2: daar komt de 3, en de 2 gaat links.',r:['AAB','AAB','CCC'],
     b:['g:1 v:3 g:2','v:2 g:4 v:1','. . .'],hi:['0,1','1,0']},
    {say:'De onderste rij gaat net zo. Klaar: elk gebied compleet en nergens twee gelijke buren.',r:['AAB','AAB','CCC'],
     b:['g:1 v:3 g:2','v:2 g:4 v:1','v:1 v:3 v:2'],hi:['2,0','2,1','2,2']}],
  binair:[
    {say:'Vul elk vakje met een 0 of een 1. Nooit drie dezelfde naast of onder elkaar.',b:['g:0 g:1 g:1 .','. g:0 . g:1','g:0 . . g:1','g:1 g:1 . .'],hi:['0,3']},
    {say:'Na twee enen moet er dus een 0 komen.',b:['g:0 g:1 g:1 v:0','. g:0 . g:1','g:0 . . g:1','g:1 g:1 . .'],hi:['0,3']},
    {say:'Elke rij en kolom heeft evenveel nullen als enen. Onderaan staan al twee enen: de rest wordt 0.',b:['g:0 g:1 g:1 v:0','. g:0 . g:1','g:0 . . g:1','g:1 g:1 v:0 v:0'],hi:['3,2','3,3']},
    {say:'Zo los je alles op. Geen twee rijen of kolommen zijn hetzelfde.',b:['g:0 g:1 g:1 v:0','v:1 g:0 v:0 g:1','g:0 v:0 v:1 g:1','g:1 g:1 v:0 v:0']}],
  hashi:[
    {say:'Verbind de eilanden met bruggen, recht en zonder kruisen. Het getal zegt hoeveel bruggen er aan een eiland zitten.',b:['i:3 _ _ i:1','_ _ _ _','i:2 _ _ _']},
    {say:'Het eiland met 1 kan alleen naar links. Daar komt 1 brug.',b:['i:3 h1 h1 i:1','_ _ _ _','i:2 _ _ _'],hi:['0,1','0,2']},
    {say:'De 3 heeft er dan nog 2 nodig, en die gaan naar beneden: twee bruggen. Alles hangt aan elkaar. Klaar!',b:['i:3 h1 h1 i:1','v2 _ _ _','i:2 _ _ _'],hi:['1,0']},
    {say:'Tip: veeg vanaf een eiland in een richting om een brug te leggen. Nog een keer = 2 bruggen.',b:['i:3 h1 h1 i:1','v2 _ _ _','i:2 _ _ _']}],
  hanjie:[
    {say:'De getallen zeggen hoe lang de zwarte blokken in die rij of kolom zijn. Tussen twee blokken zit minstens één wit vakje.',
     b:['- n:4 n:1/1 n:1/1 n:4','n:4 . . . .','n:1_1 . . . .','n:1_1 . . . .','n:4 . . . .']},
    {say:'Een 4 in een rij van 4 vakjes: helemaal zwart!',b:['- n:4 n:1/1 n:1/1 n:4','n:4 # # # #','n:1_1 . . . .','n:1_1 . . . .','n:4 # # # #'],hi:['1,1','1,2','1,3','1,4','4,1','4,2','4,3','4,4']},
    {say:'Hetzelfde voor de kolommen met een 4.',b:['- n:4 n:1/1 n:1/1 n:4','n:4 # # # #','n:1_1 # . . #','n:1_1 # . . #','n:4 # # # #'],hi:['2,1','3,1','2,4','3,4']},
    {say:'De rest is wit: zet er een kruisje. Klaar, een vierkantje!',b:['- n:4 n:1/1 n:1/1 n:4','n:4 # # # #','n:1_1 # x x #','n:1_1 # x x #','n:4 # # # #'],hi:['2,2','2,3','3,2','3,3']}],
  zeeslag:[
    {say:'Er liggen schepen verstopt: hier één van 2 vakjes en één van 1. Het getal zegt hoeveel scheepsvakjes er in die rij of kolom zitten.',
     b:['. . . . n:2','. . . . n:0','. . . . n:1','. . . . n:0','n:1 n:1 n:0 n:1 -']},
    {say:'Bij een 0 is alles water.',b:['. . ~ . n:2','~ ~ ~ ~ n:0','. . ~ . n:1','~ ~ ~ ~ n:0','n:1 n:1 n:0 n:1 -'],hi:['1,0','1,1','1,2','1,3','3,0','3,1','3,2','3,3','0,2','2,2']},
    {say:'Bovenaan 2 vakjes naast elkaar: dat is het lange schip. Schepen raken elkaar nergens, ook niet schuin.',b:['s s ~ ~ n:2','~ ~ ~ ~ n:0','~ ~ ~ . n:1','~ ~ ~ ~ n:0','n:1 n:1 n:0 n:1 -'],hi:['0,0','0,1']},
    {say:'Het bootje van 1 moet dan rechts in de derde rij. Gevonden!',b:['s s ~ ~ n:2','~ ~ ~ ~ n:0','~ ~ ~ s n:1','~ ~ ~ ~ n:0','n:1 n:1 n:0 n:1 -'],hi:['2,3']}],
  codekraker:[
    {say:'Elk getal staat voor een letter. Gelijke getallen zijn gelijke letters.',b:['.@1 .@2 .@3','- - .@2','- - .@4']},
    {say:'Een paar letters krijg je cadeau. Hier is 2 een A, dus overal waar 2 staat komt een A.',b:['.@1 g:A@2 .@3','- - g:A@2','- - .@4'],hi:['0,1','1,2']},
    {say:'Welke woorden passen? KAT en TAS: 3 is een T, die geldt voor allebei.',b:['v:K@1 g:A@2 v:T@3','- - g:A@2','- - v:S@4'],hi:['0,0','0,2','2,2']},
    {say:'Tip: begin bij korte woorden en woorden met veel cadeauletters.',b:['v:K@1 g:A@2 v:T@3','- - g:A@2','- - v:S@4']}],
  sudoku:[
    {say:'In elke rij, elke kolom en elk blok staat elk cijfer één keer. Hier een mini-versie met 1 tot 4; de echte is 9×9.',r:['AABB','AABB','CCDD','CCDD'],
     b:['g:1 g:2 g:3 .','g:3 . g:1 .','. g:1 . g:3','g:4 . g:2 .'],hi:['0,3']},
    {say:'In de bovenste rij mist alleen de 4.',r:['AABB','AABB','CCDD','CCDD'],b:['g:1 g:2 g:3 v:4','g:3 . g:1 .','. g:1 . g:3','g:4 . g:2 .'],hi:['0,3']},
    {say:'In het blok rechtsboven mist dan nog de 2.',r:['AABB','AABB','CCDD','CCDD'],b:['g:1 g:2 g:3 v:4','g:3 . g:1 v:2','. g:1 . g:3','g:4 . g:2 .'],hi:['1,3']},
    {say:'Zo vul je stap voor stap alles in. Klaar!',r:['AABB','AABB','CCDD','CCDD'],b:['g:1 g:2 g:3 v:4','g:3 v:4 g:1 v:2','v:2 g:1 v:4 g:3','g:4 v:3 g:2 v:1']}],
  moord:[
    {say:'Er is een moord gepleegd! Zet iedereen op de plattegrond: in elke rij en kolom precies één persoon. Dikke lijnen zijn muren.',r:['KKS','KKS','SSS'],
     b:['. t:🪑 .','. . t:🛏️','. . .']},
    {say:'"Anna zit op de stoel." Daar zet je Anna.',r:['KKS','KKS','SSS'],b:['. t:👩 .','. . t:🛏️','. . .'],hi:['0,1']},
    {say:'"Het slachtoffer ligt op het bed."',r:['KKS','KKS','SSS'],b:['. t:👩 .','. . t:😵','. . .'],hi:['1,2']},
    {say:'Bram past nu alleen linksonder. Hij is de enige in dezelfde kamer als het slachtoffer: Bram deed het!',r:['KKS','KKS','SSS'],b:['. t:👩 .','. . t:😵','t:👨 . .'],hi:['2,0']}],
  tent:[
    {say:'Naast elke boom staat een tent: links, rechts, boven of onder. Het getal zegt hoeveel tenten er in die rij of kolom staan.',
     b:['T . . n:1','. . . n:0','. . T n:1','n:0 n:2 n:0 -']},
    {say:'Bij een 0 komt geen tent: daar leg je gras.',b:['T . g n:1','g g g n:0','g . T n:1','n:0 n:2 n:0 -'],hi:['1,0','1,1','1,2','0,2','2,0']},
    {say:'Elke boom heeft nog maar één plek voor zijn tent. Tenten raken elkaar nergens, ook niet schuin. Klaar!',b:['T A g n:1','g g g n:0','g A T n:1','n:0 n:2 n:0 -'],hi:['0,1','2,1']}],
  kakuro:[
    {say:'Het getal in een zwart vakje is de som van de witte vakjes rechts ervan of eronder. Binnen één som geen dubbele cijfers.',
     b:['# k:4\\- k:3\\-','k:-\\3 . .','k:-\\4 . .']},
    {say:'3 in twee vakjes is altijd 1+2, en 4 is altijd 1+3. Linksboven zit in allebei: dat moet de 1 zijn.',b:['# k:4\\- k:3\\-','k:-\\3 v:1 .','k:-\\4 . .'],hi:['1,1']},
    {say:'De rest volgt vanzelf: 1+2=3, 1+3=4. Klaar!',b:['# k:4\\- k:3\\-','k:-\\3 v:1 v:2','k:-\\4 v:3 v:1'],hi:['1,2','2,1','2,2']}],
  calcudoku:[
    {say:'Elk cijfer (hier 1 tot 3) staat één keer in elke rij en kolom. De kooien met dikke rand hebben een uitkomst.',r:['ABB','ACD','ECD'],
     b:['.@3+ .@5+ .','. .@3× .@1−','.@3 . .']},
    {say:'Een kooi van één vakje: dat cijfer staat erin.',r:['ABB','ACD','ECD'],b:['.@3+ .@5+ .','. .@3× .@1−','v:3@3 . .'],hi:['2,0']},
    {say:'5+ in twee vakjes is hier 2+3, dus links bovenin komt de 1. Daaronder maakt de 2 de 3+ vol.',r:['ABB','ACD','ECD'],b:['v:1@3+ v:2@5+ v:3','v:2 .@3× .@1−','v:3@3 . .'],hi:['0,0','0,1','0,2','1,0']},
    {say:'Wat overblijft past precies. Klaar!',r:['ABB','ACD','ECD'],b:['v:1@3+ v:2@5+ v:3','v:2 v:3@3× v:1@1−','v:3@3 v:1 v:2']}],
  paardensprong:[
    {say:'Er zit een woord verstopt. Lees het door te springen zoals het paard bij schaken: twee vakjes rechtdoor en één opzij.',
     b:['g:S g:I g:E','g:G z g:P','g:R g:N g:N'],hi:['0,0']},
    {say:'Vanaf de S spring je naar de P, dan naar de R…',b:['v:S@1 g:I g:E','g:G z v:P@2','v:R@3 g:N g:N'],hi:['1,2','2,0']},
    {say:'…en zo verder langs alle letters: SPRINGEN!',b:['v:S@1 v:I@4 v:E@7','v:G@6 z v:P@2','v:R@3 v:N@8 v:N@5']}],
  filippine:[
    {say:'Elke omschrijving geeft een woord. Schrijf de woorden onder elkaar.',b:['g:Z g:E g:B g:R g:A','- g:O g:V g:E g:N','- g:M g:A g:A g:N']},
    {say:'In één kolom lees je van boven naar beneden het oplossingswoord. De app zet de woorden zo dat die kolom recht onder elkaar staat.',b:['g:Z g:E g:B g:R g:A','g:O g:V g:E g:N -','g:M g:A g:A g:N -'],hi:['0,0','1,0','2,0']}],
  lingo:[
    {say:'Raad het woord in 6 beurten. De eerste letter krijg je cadeau.',b:['R:b . . . .']},
    {say:'Rood vierkant: goede letter op de goede plek. Geel rondje: de letter zit erin, maar ergens anders.',b:['R:b N:e Y:r N:e N:n','R:b . . . .'],hi:['0,2']},
    {say:'De R zit er dus in, maar niet op plek 3. Raak!',b:['R:b N:e Y:r N:e N:n','R:b R:r R:o R:o R:d'],hi:['1,1','1,2','1,3','1,4']}],
  bijenkorf:[
    {say:'Maak woorden van minstens 4 letters met deze letters. De gele middelste letter moet er altijd in.',b:['- h:R - h:T -','h:S - c:E - h:A','- h:L - h:K -']},
    {say:'Bijvoorbeeld REST en ALERT. Letters mag je vaker gebruiken. Hoe langer het woord, hoe meer punten.',b:['- h:R - h:T -','h:S - c:E - h:A','- h:L - h:K -'],hi:['0,1','0,3','1,0','1,2']}]
  };

  const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const BR={h1:'<i class="br h"></i>',h2:'<i class="br h"></i><i class="br h b2"></i>',v1:'<i class="br v"></i>',v2:'<i class="br v"></i><i class="br v b2"></i>'};
  function cell(tok){
    let lab='',t=tok;const at=t.indexOf('@');if(at>0){lab=t.slice(at+1);t=t.slice(0,at)}
    const L=lab?`<b class="lb">${esc(lab)}</b>`:'';
    const pre=t.slice(0,2),val=t.slice(2);
    if(t==='-')return ['no',''];
    if(t==='_')return ['sea',''];
    if(t==='.')return ['',L];
    if(t==='#')return ['blk',''];
    if(t==='x')return ['',`${L}<i class="cx"></i>`];
    if(t==='~')return ['sea',''];
    if(t==='s')return ['',`<i class="ship"></i>`];
    if(t==='T')return ['','🌳'];
    if(t==='A')return ['','⛺'];
    if(t==='g')return ['grass',''];
    if(t==='z')return ['gry',''];
    if(BR[t])return ['sea',BR[t]];
    if(pre==='n:')return ['no num',val.split('/').map(x=>`<span>${esc(x.replace(/_/g,' '))}</span>`).join('')];
    if(pre==='g:')return ['',`${L}<span class="gv">${esc(val)}</span>`];
    if(pre==='v:')return ['',`${L}<span class="uv">${esc(val)}</span>`];
    if(pre==='i:')return ['sea',`<span class="isl">${esc(val)}</span>`];
    if(pre==='k:'){const [d,r]=val.split('\\');return ['blk kk',`<span class="kd">${d==='-'?'':d}</span><span class="kr">${r==='-'?'':r}</span>`]}
    if(pre==='R:')return ['lr',esc(val.toUpperCase())];
    if(pre==='Y:')return ['ly',`<span>${esc(val.toUpperCase())}</span>`];
    if(pre==='N:')return ['ln',esc(val.toUpperCase())];
    if(pre==='t:')return ['',`<span class="tx">${esc(val)}</span>`];
    if(pre==='h:')return ['no hx',`<span>${esc(val)}</span>`];
    if(pre==='c:')return ['no hx mid',`<span>${esc(val)}</span>`];
    return ['',esc(t)];
  }
  function board(st,prev){
    const rows=st.b.map(r=>r.split(' ')),H=rows.length,W=Math.max(...rows.map(r=>r.length));
    const pr=prev?prev.b.map(r=>r.split(' ')):null,hi=new Set(st.hi||[]),R=st.r;
    const size=Math.min(40,Math.floor(232/W));
    let h=`<div class="ib" style="grid-template-columns:repeat(${W},${size}px);grid-auto-rows:${size}px;font-size:${Math.round(size*.46)}px">`;
    rows.forEach((row,r)=>row.forEach((tok,c)=>{
      const [cls,inner]=cell(tok);
      let k='ic '+cls;
      if(R&&R[r]&&R[r][c]){const g=R[r][c],at=(rr,cc)=>R[rr]&&R[rr][cc];
        if(at(r,c+1)&&at(r,c+1)!==g)k+=' wr';if(at(r+1,c)&&at(r+1,c)!==g)k+=' wb'}
      if(pr&&pr[r]&&pr[r][c]!==tok)k+=' pop';
      if(hi.has(r+','+c))k+=' hi';
      h+=`<div class="${k}">${inner}</div>`}));
    return h+'</div>';
  }
  const PUK=`<svg class="puk" viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="59" rx="15" ry="3" class="sh"/>
    <path d="M32 6c14 0 24 11 24 26S47 56 32 56 8 47 8 32 18 6 32 6z" class="bd"/>
    <path d="M21 12c-3-5-1-9 3-9" class="an"/><circle cx="24" cy="3.5" r="2.5" class="ad"/>
    <g class="ey"><ellipse cx="24" cy="29" rx="3.2" ry="4.2"/><ellipse cx="40" cy="29" rx="3.2" ry="4.2"/></g>
    <circle cx="18" cy="37" r="3" class="ck"/><circle cx="46" cy="37" r="3" class="ck"/>
    <path d="M26 39q6 6 12 0" class="mo"/></svg>`;

  // Speelt de uitleg af in el. done() als de speler klaar is.
  function play(el,game,{last='Aan de slag',done}){
    const S=D[game];if(!S){done&&done();return false}
    let i=0;
    const show=()=>{const st=S[i];
      el.innerHTML=`<div class="intro"><div class="say">${PUK}<p class="bub">${esc(st.say)}</p></div>
        <div class="stage">${board(st,i?S[i-1]:null)}</div>
        <div class="dots">${S.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>
        <div class="confirm-acts">${i?'<button class="btn ghost" data-a="back">Terug</button>':''}<button class="btn" data-a="next">${i<S.length-1?'Volgende':last}</button></div></div>`;
      const p=el.querySelector('.puk');p.classList.remove('hop');void p.getBoundingClientRect();p.classList.add('hop');
      el.querySelector('[data-a=next]').onclick=()=>{if(i<S.length-1){i++;show()}else done&&done()};
      const b=el.querySelector('[data-a=back]');if(b)b.onclick=()=>{i--;show()};
      el.querySelector('[data-a=next]').focus({preventScroll:true});
    };
    show();return true;
  }
  return {has:g=>!!D[g],play,PUK,D};
})();
