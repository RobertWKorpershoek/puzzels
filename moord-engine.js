// ===== Wie deed het? (moordpuzzel in Murdoku-stijl) =====
// Bord van N×N in kamers verdeeld. Er zijn N personen: N-1 verdachten en het slachtoffer.
// In elke rij en elke kolom staat precies één persoon. Op een plant, tv, boekenkast of piano kan niemand staan;
// op een stoel, bank of bed wel. Met de aanwijzingen zet je iedereen op zijn plek.
// De moordenaar is de enige verdachte die met het slachtoffer in dezelfde kamer was.
function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shuffle(arr,rng){for(let i=arr.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}

const MD={
  OBJ:{
    stoel:{e:'🪑',walk:1,on:'zat op een stoel',naam:'stoel'},
    bank:{e:'🛋️',walk:1,on:'zat op een bank',naam:'bank'},
    bed:{e:'🛏️',walk:1,on:'lag op een bed',naam:'bed'},
    plant:{e:'🪴',walk:0,naam:'plant'},
    tv:{e:'📺',walk:0,naam:'tv'},
    boeken:{e:'📚',walk:0,naam:'boekenkast'},
    piano:{e:'🎹',walk:0,naam:'piano'}
  },
  WALK:['stoel','bank','bed'],BLOCK:['plant','tv','boeken','piano'],
  ROOMS:['Keuken','Woonkamer','Slaapkamer','Badkamer','Hal','Zolder','Kelder','Bibliotheek','Serre','Eetkamer','Werkkamer','Logeerkamer'],
  NAMES:[['Anna','A'],['Bram','B'],['Carla','C'],['Daan','D'],['Eva','E'],['Finn','F'],['Gijs','G'],['Hanna','H']],
  TECH:['','direct plaatsen','wegstrepen via rijen, kolommen en verbanden','groepjes en "alleen in de kamer"','vooruitdenken']
};
MD.in=n=>n==='Zolder'?'op zolder':'in de '+n.toLowerCase();

// tekst van een aanwijzing
function clueText(P,c){
  const nm=i=>P.people[i].name,N=P.N;
  const rowT=r=>r===0?'in de bovenste rij':r===N-1?'in de onderste rij':`in rij ${r+1} (van boven)`;
  const colT=k=>k===0?'in de meest linkse kolom':k===N-1?'in de meest rechtse kolom':`in kolom ${k+1} (van links)`;
  const vic=i=>i===P.victim;
  switch(c.t){
    case 'in':return `${vic(c.p)?'Het slachtoffer lag':nm(c.p)+' was'} ${MD.in(P.roomNames[c.r])}.`;
    case 'notin':return `${vic(c.p)?'Het slachtoffer lag':nm(c.p)+' was'} niet ${MD.in(P.roomNames[c.r])}.`;
    case 'on':return `${vic(c.p)?'Het slachtoffer':nm(c.p)} ${MD.OBJ[c.k].on}.`;
    case 'beside':return `${vic(c.p)?'Het slachtoffer lag':nm(c.p)+' stond'} naast een ${MD.OBJ[c.k].naam}.`;
    case 'row':return `${vic(c.p)?'Het slachtoffer lag':nm(c.p)+' stond'} ${rowT(c.v)}.`;
    case 'col':return `${vic(c.p)?'Het slachtoffer lag':nm(c.p)+' stond'} ${colT(c.v)}.`;
    case 'alone':return `${nm(c.p)} was helemaal alleen in de kamer.`;
    case 'same':return vic(c.q)?`${nm(c.p)} was in dezelfde kamer als het slachtoffer.`:`${nm(c.p)} was in dezelfde kamer als ${nm(c.q)}.`;
    case 'above':return `${nm(c.p)} stond hoger (noordelijker) dan ${vic(c.q)?'het slachtoffer':nm(c.q)}.`;
    case 'left':return `${nm(c.p)} stond links van ${vic(c.q)?'het slachtoffer':nm(c.q)}.`;
  }
  return '';
}

function mdGeom(P){
  const N=P.N,n=N*N,adj=[];
  for(let i=0;i<n;i++){const r=Math.floor(i/N),k=i%N,a=[];if(r>0)a.push(i-N);if(r<N-1)a.push(i+N);if(k>0)a.push(i-1);if(k<N-1)a.push(i+1);adj.push(a)}
  const rooms=[];P.room.forEach((r,i)=>{(rooms[r]=rooms[r]||[]).push(i)});
  return {N,n,adj,rooms};
}
// eenpersoonsaanwijzing: mag persoon in vakje i staan?
function unaryOK(P,G,c,i){
  const N=P.N;
  switch(c.t){
    case 'in':return P.room[i]===c.r;
    case 'notin':return P.room[i]!==c.r;
    case 'on':return P.obj[i]===c.k;
    case 'beside':return G.adj[i].some(j=>P.obj[j]===c.k&&P.room[j]===P.room[i]);
    case 'row':return Math.floor(i/N)===c.v;
    case 'col':return i%N===c.v;
  }
  return true;
}
function binOK(P,c,a,b){ // a = vakje van c.p, b = vakje van c.q
  const N=P.N;
  switch(c.t){
    case 'same':return P.room[a]===P.room[b];
    case 'above':return Math.floor(a/N)<Math.floor(b/N);
    case 'left':return a%N<b%N;
  }
  return true;
}
const BIN={same:1,above:1,left:1};
// volledige controle van een oplossing (sol[p] = vakje)
function mdValid(P,G,sol){
  const N=P.N,rs=new Set(),cs=new Set();
  for(const i of sol){if(i<0||(P.obj[i]&&!MD.OBJ[P.obj[i]].walk))return false;rs.add(Math.floor(i/N));cs.add(i%N)}
  if(rs.size!==N||cs.size!==N)return false;
  for(const c of P.clues){
    if(BIN[c.t]){if(!binOK(P,c,sol[c.p],sol[c.q]))return false}
    else if(c.t==='alone'){if(sol.some((j,q)=>q!==c.p&&P.room[j]===P.room[sol[c.p]]))return false}
    else if(!unaryOK(P,G,c,sol[c.p]))return false}
  const vr=P.room[sol[P.victim]];
  return sol.filter((j,q)=>q!==P.victim&&P.room[j]===vr).length===1;
}

// ===== logische oplosser =====
// Elke persoon heeft een lijst vakjes waar hij nog kan staan. Technieken:
//  1 direct: maar één plek over, of maar één persoon kan nog in deze rij/kolom
//  2 wegstrepen: iemand zit zeker in rij r (dus de rest niet), verbanden tussen twee personen
//  3 groepjes (2 of 3 personen samen in 2 of 3 rijen), "alleen in de kamer", de regel van het slachtoffer
//  4 vooruitdenken: "als Bram hier staat, loopt het vast"
function mdSolve(P,tier,opts){
  const G=opts&&opts.G||mdGeom(P),N=P.N,n=N*N,NP=P.people.length;
  const budget=opts&&opts.budget||{n:1e9};
  let D;
  if(opts&&opts.D)D=opts.D.map(d=>d.slice());
  else{D=[];for(let p=0;p<NP;p++){const d=[];for(let i=0;i<n;i++){let ok=!P.obj[i]||MD.OBJ[P.obj[i]].walk;
      if(ok)for(const c of P.clues)if(c.p===p&&!BIN[c.t]&&c.t!=='alone'&&!unaryOK(P,G,c,i)){ok=false;break}
      d.push(ok?1:0)}D.push(d)}}
  const uses=[0,0,0,0,0];let maxTech=0;
  const R=i=>Math.floor(i/N),C=i=>i%N;
  const cells=p=>{const o=[];for(let i=0;i<n;i++)if(D[p][i])o.push(i);return o};
  const rm=(p,i)=>{if(D[p][i]){D[p][i]=0;return true}return false};
  const bins=P.clues.filter(c=>BIN[c.t]),alones=P.clues.filter(c=>c.t==='alone').map(c=>c.p);
  function dead(){
    for(let p=0;p<NP;p++)if(!D[p].some(x=>x))return true;
    for(let r=0;r<N;r++){let a=false,b=false;for(let p=0;p<NP&&!(a&&b);p++)for(let k=0;k<N;k++){if(D[p][r*N+k])a=true;if(D[p][k*N+r])b=true}if(!a||!b)return true}
    return false;
  }
  const single=p=>{let c=-1;for(let i=0;i<n;i++)if(D[p][i]){if(c>=0)return -1;c=i}return c};
  const fixedAt=()=>{const f=[];for(let p=0;p<NP;p++)f.push(single(p));return f};
  function t1(){
    // vaste plek: rij en kolom vallen weg voor de rest
    for(let p=0;p<NP;p++){const c=single(p);if(c<0)continue;let ch=false;
      for(let q=0;q<NP;q++)if(q!==p)for(let k=0;k<N;k++){ch=rm(q,R(c)*N+k)||ch;ch=rm(q,k*N+C(c))||ch}
      if(ch)return true}
    // maar één persoon kan nog in rij/kolom
    for(const isRow of [true,false])for(let r=0;r<N;r++){let who=-1,cnt=0;
      for(let p=0;p<NP;p++)for(let k=0;k<N;k++)if(D[p][isRow?r*N+k:k*N+r]){if(who!==p){cnt++;who=p}break}
      if(cnt===1){let ch=false;for(let i=0;i<n;i++)if((isRow?R(i):C(i))!==r)ch=rm(who,i)||ch;if(ch)return true}}
    return false;
  }
  function t2(){
    // iemand zit zeker in rij r / kolom k
    for(let p=0;p<NP;p++){const cs=cells(p);
      for(const f of [R,C]){const v=f(cs[0]);if(cs.every(i=>f(i)===v)){let ch=false;for(let q=0;q<NP;q++)if(q!==p)for(let i=0;i<n;i++)if(f(i)===v)ch=rm(q,i)||ch;if(ch)return true}}}
    // verbanden tussen twee personen
    for(const c of bins)for(const [x,y,fw] of [[c.p,c.q,1],[c.q,c.p,0]]){let ch=false;
      const ys=cells(y);
      for(const a of cells(x))if(!ys.some(b=>R(a)!==R(b)&&C(a)!==C(b)&&(fw?binOK(P,c,a,b):binOK(P,c,b,a))))ch=rm(x,a)||ch;
      if(ch)return true}
    // wie vast staat en "alleen" is: niemand anders in die kamer
    for(const p of alones){const c=single(p);if(c<0)continue;let ch=false;for(let q=0;q<NP;q++)if(q!==p)for(const i of G.rooms[P.room[c]])ch=rm(q,i)||ch;if(ch)return true}
    return false;
  }
  function t3(){
    // groepjes: k personen die samen maar k rijen (kolommen) hebben
    for(const f of [R,C]){
      const sets=[];for(let p=0;p<NP;p++){let m=0;for(const i of cells(p))m|=1<<f(i);sets.push(m)}
      const pc=m=>{let c=0;while(m){m&=m-1;c++}return c};
      for(let a=0;a<NP;a++)for(let b=a+1;b<NP;b++){
        const m2=sets[a]|sets[b];
        if(pc(m2)===2&&pc(sets[a])>1){let ch=false;for(let q=0;q<NP;q++)if(q!==a&&q!==b)for(let i=0;i<n;i++)if(m2>>f(i)&1)ch=rm(q,i)||ch;if(ch)return true}
        for(let c=b+1;c<NP;c++){const m3=m2|sets[c];if(pc(m3)!==3)continue;let ch=false;
          for(let q=0;q<NP;q++)if(q!==a&&q!==b&&q!==c)for(let i=0;i<n;i++)if(m3>>f(i)&1)ch=rm(q,i)||ch;if(ch)return true}}
    }
    const inRoom=(q,r)=>cells(q).every(i=>P.room[i]===r),canRoom=(q,r)=>cells(q).some(i=>P.room[i]===r);
    // "alleen": niet in een kamer waar een ander zeker is
    for(const p of alones){let ch=false;for(const a of cells(p)){const r=P.room[a];if(P.people.some((_,q)=>q!==p&&inRoom(q,r)))ch=rm(p,a)||ch}if(ch)return true}
    // slachtoffer: precies één verdachte in zijn kamer
    const V=P.victim;
    {let ch=false;for(const a of cells(V)){const r=P.room[a];let forced=0,can=0;
        for(let q=0;q<NP;q++)if(q!==V){if(inRoom(q,r))forced++;if(canRoom(q,r))can++}
        if(forced>1||can===0)ch=rm(V,a)||ch}
      if(ch)return true}
    {const vr=[...new Set(cells(V).map(i=>P.room[i]))];
      if(vr.length===1){const r=vr[0],forced=[],can=[];for(let q=0;q<NP;q++)if(q!==V){if(inRoom(q,r))forced.push(q);if(canRoom(q,r))can.push(q)}
        let ch=false;
        if(forced.length===1)for(const q of can)if(q!==forced[0])for(const i of G.rooms[r])ch=rm(q,i)||ch;
        if(can.length===1)for(const i of cells(can[0]))if(P.room[i]!==r)ch=rm(can[0],i)||ch;
        if(ch)return true}}
    return false;
  }
  function t4(){
    const order=[...Array(NP).keys()].map(p=>[p,cells(p)]).filter(x=>x[1].length>1).sort((a,b)=>a[1].length-b[1].length);
    for(const [p,cs] of order)for(const a of cs){
      if(--budget.n<0)return false;
      const D2=D.map(d=>d.slice());D2[p]=D2[p].map((_,i)=>i===a?1:0);
      const r=mdSolve(P,3,{D:D2,G,budget});
      if(r.dead){D[p][a]=0;return true}}
    return false;
  }
  const T=[null,t1,t2,t3,t4];
  outer:while(true){
    if(dead())return {solved:false,dead:true,uses,maxTech};
    const f=fixedAt();
    if(f.every(x=>x>=0)){const ok=mdValid(P,G,f);return ok?{solved:true,dead:false,uses,maxTech,sol:f}:{solved:false,dead:true,uses,maxTech}}
    for(let t=1;t<=tier;t++)if(T[t]()){uses[t]++;if(t>maxTech)maxTech=t;continue outer}
    return {solved:false,dead:false,uses,maxTech,D};
  }
}

// ===== puzzel maken =====
function mdLayout(N,rng){
  const n=N*N,K=Math.max(3,Math.round(N*0.85)),room=new Array(n).fill(-1);
  const adj=i=>{const r=Math.floor(i/N),k=i%N,a=[];if(r>0)a.push(i-N);if(r<N-1)a.push(i+N);if(k>0)a.push(i-1);if(k<N-1)a.push(i+1);return a};
  shuffle([...Array(n).keys()],rng).slice(0,K).forEach((s,r)=>room[s]=r);
  let left=n-K;
  while(left){const fr=[];for(let i=0;i<n;i++)if(room[i]<0)for(const j of adj(i))if(room[j]>=0){fr.push([i,room[j]]);break}
    const [i,r]=fr[Math.floor(rng()*fr.length)];room[i]=r;left--}
  const sizes=new Array(K).fill(0);room.forEach(r=>sizes[r]++);
  if(sizes.some(s=>s<2))return null;
  // personen: rij p krijgt kolom perm[p]
  const perm=shuffle([...Array(N).keys()],rng),pos=perm.map((k,r)=>r*N+k);
  const obj=new Array(n).fill('');
  for(const i of pos)if(rng()<0.5)obj[i]=MD.WALK[Math.floor(rng()*3)];
  for(let i=0;i<n;i++)if(!pos.includes(i)){const x=rng();if(x<0.22)obj[i]=MD.BLOCK[Math.floor(rng()*4)];else if(x<0.32)obj[i]=MD.WALK[Math.floor(rng()*3)]}
  // slachtoffer: een persoon met precies één ander in zijn kamer
  const cand=pos.map((c,p)=>p).filter(p=>pos.filter((c,q)=>q!==p&&room[c]===room[pos[p]]).length===1);
  if(!cand.length)return null;
  const vp=cand[Math.floor(rng()*cand.length)];
  // personen in volgorde: verdachten A, B, C ..., slachtoffer achteraan
  const order=shuffle(pos.map((c,p)=>p).filter(p=>p!==vp),rng);order.push(vp);
  const sol=order.map(p=>pos[p]);
  const people=MD.NAMES.slice(0,N-1).map(([name,init])=>({name,init}));people.push({name:'Slachtoffer',init:'✝',victim:true});
  const roomNames=shuffle(MD.ROOMS.slice(),rng).slice(0,K);
  return {N,room,obj,sol,people,victim:N-1,roomNames};
}
function mdCluePool(P,rng){
  const G=mdGeom(P),N=P.N,pool=[],sol=P.sol,K=P.roomNames.length;
  sol.forEach((c,p)=>{
    const r=P.room[c];
    pool.push({t:'in',p,r,s:3});
    const others=shuffle([...Array(K).keys()].filter(x=>x!==r),rng).slice(0,2);for(const x of others)pool.push({t:'notin',p,r:x,s:1});
    if(P.obj[c])pool.push({t:'on',p,k:P.obj[c],s:2});
    const ks=new Set();for(const j of G.adj[c])if(P.obj[j]&&P.room[j]===r)ks.add(P.obj[j]);for(const k of ks)pool.push({t:'beside',p,k,s:2});
    pool.push({t:'row',p,v:Math.floor(c/N),s:4});pool.push({t:'col',p,v:c%N,s:4});
    if(p!==P.victim&&!sol.some((d,q)=>q!==p&&P.room[d]===r))pool.push({t:'alone',p,s:2});
  });
  for(let p=0;p<sol.length;p++)for(let q=0;q<sol.length;q++){if(p===q||p===P.victim)continue;
    const a=sol[p],b=sol[q];
    if(q>p&&P.room[a]===P.room[b]&&q!==P.victim)pool.push({t:'same',p,q,s:2});
    if(Math.floor(a/N)<Math.floor(b/N)&&rng()<0.35)pool.push({t:'above',p,q,s:1});
    if(a%N<b%N&&rng()<0.35)pool.push({t:'left',p,q,s:1});
  }
  return pool;
}

// [niveau, bordgrootte, zwaarste techniek, aandeel extra aanwijzingen, techniek die nodig is, pogingen]
const MLEVELS={};
[
 [1,4,1,0.25,0,30],
 [2,5,1,0.1,0,30],
 [3,5,2,0,2,40],
 [4,6,2,0,2,40],
 [5,6,3,0,3,60],
 [6,7,3,0,3,60],
 [7,7,4,0,4,60],
 [8,8,3,0,3,60],
 [9,8,4,0,4,60]
].forEach(([k,N,tier,extra,need,tries])=>MLEVELS[k]={N,tier,extra,need,tries,label:'Niveau '+k});

function generate(diff,seed){
  const L=MLEVELS[diff],rng=mulberry32(seed);let best=null;
  for(let a=0;a<L.tries;a++){
    const lay=mdLayout(L.N,rng);if(!lay)continue;
    const P=Object.assign({diff,seed},lay);
    let pool=mdCluePool(P,rng);
    // sterke aanwijzingen eerst proberen weg te laten, zodat er vooral interessante overblijven
    pool=shuffle(pool,rng).sort((x,y)=>y.s-x.s);
    P.clues=pool.slice();
    const G=mdGeom(P);
    if(!mdSolve(P,L.tier,{G}).solved)continue;
    for(const c of pool){const keep=P.clues;
      // iedereen houdt minstens één aanwijzing, zoals in het boekje
      if(keep.filter(x=>x.p===c.p).length<=1)continue;
      P.clues=keep.filter(x=>x!==c);
      if(!mdSolve(P,L.tier,{G,budget:{n:300}}).solved)P.clues=keep}
    const r=mdSolve(P,L.tier,{G});if(!r.solved)continue;
    const sc=L.need?r.uses[L.need]:0;
    if(best&&sc<=best.score)continue;
    if(L.extra){const rest=shuffle(pool.filter(c=>!P.clues.includes(c)&&c.s<4),rng);P.clues=P.clues.concat(rest.slice(0,Math.round(rest.length*L.extra)))}
    // aanwijzingen per persoon, in vaste volgorde
    P.clues.sort((x,y)=>x.p-y.p||x.s-y.s);
    P.clues.forEach(c=>delete c.s);
    best=Object.assign({},P,{score:sc,murderer:P.sol.findIndex((c,q)=>q!==P.victim&&P.room[c]===P.room[P.sol[P.victim]])});
    if(sc>=1||!L.need)return best;
  }
  return best;
}
if(typeof module!=='undefined')module.exports={generate,mdSolve,mdValid,mdGeom,MLEVELS,MD,clueText};
